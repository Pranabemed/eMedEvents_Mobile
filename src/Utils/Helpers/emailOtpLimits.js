import AsyncStorage from '@react-native-async-storage/async-storage';
import { tooManyRequestsMessage } from './AuthCodeHelpers';

export const EMAIL_OTP_LIMIT = 3;
export const EMAIL_OTP_LOCKOUT_SECONDS = 900;

const WINDOW_MS = EMAIL_OTP_LOCKOUT_SECONDS * 1000;
const STORAGE_KEY = '@auth:emailOtpLimits';

export const AUTH_SECURITY_PAUSE_MESSAGE =
  'Too many incorrect verification attempts. Please wait 15 minutes before requesting a new code, or use a different email address.';

export const AUTH_RESEND_PAUSE_MESSAGE =
  'You’ve requested three codes. Wait for the timer or use another email address.';

export const AUTH_ACTIVE_PAUSE_MESSAGE =
  'Verification is paused for this email. Wait for the timer or use another email address.';

// Keep only recent timestamps and deadlines. Never persist a code or an API reply.
let fallback = {};
let writing = Promise.resolve();

async function readHistories() {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch (_) {
    return fallback;
  }
}

function saveHistory(email, history) {
  writing = writing.then(async () => {
    const histories = await readHistories();
    histories[email] = history;
    const now = Date.now();
    Object.entries(histories).forEach(([address, entry]) => {
      if (
        entry.pauseUntil <= now &&
        entry.resendUntil <= now &&
        ![...entry.sends, ...entry.wrong].some(time => time > now - WINDOW_MS)
      ) {
        delete histories[address];
      }
    });
    fallback = histories;
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(histories)).catch(
      () => undefined,
    );
  });
  return writing;
}

function normalizeEmail(email) {
  return String(email || '').trim().toLowerCase();
}

function emptyHistory() {
  return { sends: [], wrong: [], pauseUntil: 0, resendUntil: 0 };
}

export function isCaptchaRequiredReply(data) {
  return Boolean(
    data && (data.result === 'captcha_required' || data.captcha_required === true),
  );
}

export function resolveAuthLockoutSeconds(data) {
  const raw = Number(data?.retry_after);
  if (Number.isFinite(raw) && raw > 0) {
    return Math.ceil(raw);
  }
  if (isCaptchaRequiredReply(data) || /not a robot/i.test(String(data?.msg || ''))) {
    return EMAIL_OTP_LOCKOUT_SECONDS;
  }
  return 0;
}

export function formatLimitCountdown(seconds) {
  const safe = Math.max(0, Math.ceil(Number(seconds) || 0));
  return `${Math.floor(safe / 60)}:${String(safe % 60).padStart(2, '0')}`;
}

/**
 * Checks whether the given email is currently restricted for 'send' or 'verify'.
 * Returns null when allowed, or { paused: true, mode, retryAfter, msg }.
 */
export async function checkEmailOtpLimit(email, action) {
  const address = normalizeEmail(email);
  if (!address) return null;
  await writing;
  const histories = await readHistories();
  const history = histories[address] || emptyHistory();
  const now = Date.now();
  const until = Math.max(
    history.pauseUntil || 0,
    action === 'send' ? history.resendUntil || 0 : 0,
  );
  const remaining = Math.ceil((until - now) / 1000);
  if (remaining <= 0) return null;

  const isFullPause = (history.pauseUntil || 0) >= until;
  return {
    paused: true,
    mode: isFullPause ? 'pause' : 'resend',
    retryAfter: remaining,
    msg: isFullPause ? AUTH_ACTIVE_PAUSE_MESSAGE : AUTH_RESEND_PAUSE_MESSAGE,
  };
}

/**
 * Updates per-email send/wrong-attempt counters after an API reply.
 * Three sends pause resends for 15 min (3rd code stays usable).
 * Three wrong codes pause both send and verify for 15 min.
 */
export async function recordEmailOtpResult(email, action, data) {
  const address = normalizeEmail(email);
  if (!address) return null;
  await writing;

  const histories = await readHistories();
  const history = histories[address] ? { ...histories[address] } : emptyHistory();
  const now = Date.now();
  const recent = time => time > now - WINDOW_MS;
  history.sends = (history.sends || []).filter(recent);
  history.wrong = (history.wrong || []).filter(recent);

  const retry = resolveAuthLockoutSeconds(data);
  let outcome = null;

  if (isCaptchaRequiredReply(data)) {
    const pauseSeconds = Math.max(retry, EMAIL_OTP_LOCKOUT_SECONDS);
    history.pauseUntil = Math.max(history.pauseUntil || 0, now + pauseSeconds * 1000);
    outcome = {
      paused: true,
      mode: 'pause',
      retryAfter: pauseSeconds,
      msg: AUTH_SECURITY_PAUSE_MESSAGE,
    };
  } else if (action === 'send' && (data?.result === 'sent' || data?.success === true)) {
    history.sends.push(now);
    if (history.sends.length >= EMAIL_OTP_LIMIT) {
      history.resendUntil = now + WINDOW_MS;
      outcome = {
        paused: false,
        mode: 'resend',
        retryAfter: EMAIL_OTP_LOCKOUT_SECONDS,
        msg: AUTH_RESEND_PAUSE_MESSAGE,
      };
    }
  } else if (action === 'verify' && data?.result === 'wrong_code') {
    history.wrong.push(now);
    const left = EMAIL_OTP_LIMIT - history.wrong.length;
    if (left <= 0) {
      const pauseSeconds = Math.max(retry, EMAIL_OTP_LOCKOUT_SECONDS);
      history.pauseUntil = Math.max(history.pauseUntil || 0, now + pauseSeconds * 1000);
      outcome = {
        paused: true,
        mode: 'pause',
        retryAfter: pauseSeconds,
        msg: AUTH_SECURITY_PAUSE_MESSAGE,
      };
    } else if (data?.attempts_left != null && Number(data.attempts_left) > left) {
      outcome = {
        paused: false,
        msg: `That code is not right. You have ${left} ${left === 1 ? 'try' : 'tries'} left.`,
      };
    }
  } else if (
    action === 'verify' &&
    (data?.result === 'signed_in' || data?.result === 'signup_required')
  ) {
    history.wrong = [];
  } else if (retry > 0) {
    history.pauseUntil = Math.max(history.pauseUntil || 0, now + retry * 1000);
    outcome = {
      paused: true,
      mode: 'pause',
      retryAfter: retry,
      msg:
        data?.result === 'too_many_requests'
          ? tooManyRequestsMessage(data)
          : data?.msg || AUTH_ACTIVE_PAUSE_MESSAGE,
    };
  } else {
    return null;
  }

  await saveHistory(address, history);
  return outcome;
}
