import {useSyncExternalStore} from 'react';
import {AppState} from 'react-native';

// One switch and one annual, device-local schedule for logos and festive effects.
export const CHRISTMAS_ENABLED = true;
export const CHRISTMAS_END_HOUR = 6;

export function isChristmasSeason(date = new Date()) {
  const year = date.getFullYear();
  return CHRISTMAS_ENABLED &&
    date >= new Date(year, 11, 15) &&
    date < new Date(year, 11, 26, CHRISTMAS_END_HOUR);
}

export function nextChristmasBoundary(date = new Date()) {
  const year = date.getFullYear();
  const start = new Date(year, 11, 15);
  const end = new Date(year, 11, 26, CHRISTMAS_END_HOUR);
  if (date < start) { return start; }
  if (date < end) { return end; }
  return new Date(year + 1, 11, 15);
}

const listeners = new Set();
let timer;
let appSubscription;

function refresh() {
  clearTimeout(timer);
  listeners.forEach(listener => listener());
  if (listeners.size === 0 || AppState.currentState === 'background' || AppState.currentState === 'inactive') {
    return;
  }
  const now = new Date();
  // Recheck daily for clock changes; wake exactly at the nearer boundary.
  const delay = Math.min(86400000, Math.max(1, nextChristmasBoundary(now) - now));
  timer = setTimeout(refresh, delay);
}

function subscribe(listener) {
  listeners.add(listener);
  if (listeners.size === 1) {
    appSubscription = AppState.addEventListener('change', refresh);
    refresh();
  }
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) {
      clearTimeout(timer);
      appSubscription?.remove();
      appSubscription = undefined;
    }
  };
}
const noSubscription = () => () => {};
const disabledSnapshot = () => false;

export function useChristmasSeason(observe = true) {
  return useSyncExternalStore(
    observe ? subscribe : noSubscription,
    observe ? isChristmasSeason : disabledSnapshot,
    disabledSnapshot,
  );
}
