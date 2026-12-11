/**
 * Pure validation and formatting helpers for the Email-Code Auth flow.
 */

import { formatUsPhone, isValidUsPhone, sanitizeUsPhoneDigits } from './UsPhone';

export const GENERIC_AUTH_ERROR = 'Something went wrong. Please try again.';

export const US_COUNTRY_ID = '1';

export const NAME_PATTERN = (() => {
  try {
    return new RegExp("^[\\p{L}][\\p{L} '.\\-]*$", 'u');
  } catch (e) {
    return /^[A-Za-z][A-Za-z '.\-]*$/;
  }
})();

export const normalizeName = value =>
  String(value || '')
    .trim()
    .replace(/\s+/g, ' ');

const STRICT_EMAIL_REGEX =
  /^[^\s@.]+(?:\.[^\s@.]+)*@[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?(?:\.[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?)*\.[A-Za-z]{2,6}$/;

export const isEmailLike = value => {
  const trimmed = String(value || '').trim();
  if (!trimmed || trimmed.length > 254 || trimmed.includes('..')) {
    return false;
  }
  const atIndex = trimmed.indexOf('@');
  if (atIndex <= 0 || atIndex !== trimmed.lastIndexOf('@')) {
    return false;
  }
  const localPart = trimmed.slice(0, atIndex);
  const domainPart = trimmed.slice(atIndex + 1);
  if (localPart.length > 64 || domainPart.length > 253) {
    return false;
  }
  return STRICT_EMAIL_REGEX.test(trimmed);
};

export const validateEmailInput = value => {
  const trimmed = String(value || '').trim();
  if (!trimmed) {
    return 'Please enter your email address.';
  }
  if (!isEmailLike(trimmed)) {
    return 'Please enter a valid email address (e.g., abc@gmail.com)';
  }
  return '';
};

export const validateNameInput = (value, fieldLabel) => {
  const normalized = normalizeName(value);
  if (!normalized) {
    return `Please enter your ${fieldLabel}.`;
  }
  if (normalized.length < 2 || normalized.length > 50 || !NAME_PATTERN.test(normalized)) {
    return "Use 2 to 50 letters; spaces, ' - and . are allowed.";
  }
  return '';
};

export const usDigits = raw => sanitizeUsPhoneDigits(raw);

export const validateSignupPhone = (raw, isUS) => {
  const text = String(raw || '').trim();
  if (isUS) {
    if (!text) return 'Enter your 10-digit US cell number.';
    const digits = usDigits(text);
    if (!isValidUsPhone(text) || /^(\d)\1{9}$/.test(digits)) {
      return 'Please enter a valid 10-digit US cell number.';
    }
    return '';
  }
  if (!text) return '';
  const digits = text.replace(/\D/g, '');
  if (digits.length !== 10 || /^(\d)\1{9}$/.test(digits)) {
    return 'Enter a valid 10-digit phone number, or leave this empty.';
  }
  return '';
};

export const formatSignupPhone = (raw, isUS, callingCode) => {
  if (isUS) {
    return formatUsPhone(usDigits(raw)) || '';
  }
  let value = String(raw || '').trim();
  if (callingCode && callingCode.length > 1 && value.startsWith(callingCode)) {
    value = value.slice(callingCode.length);
  }
  return value.replace(/\D/g, '').slice(0, 10);
};

export const tooManyRequestsMessage = reply => {
  const base = reply?.msg || 'Too many attempts. Please try again later.';
  const seconds = Number(reply?.retry_after);
  if (!seconds || seconds <= 0) return base;
  const minutes = Math.ceil(seconds / 60);
  return `${base} You can try again in about ${minutes} minute${minutes === 1 ? '' : 's'}.`;
};
