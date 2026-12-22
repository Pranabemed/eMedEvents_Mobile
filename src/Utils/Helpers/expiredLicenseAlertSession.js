import { useSyncExternalStore } from 'react';

// Shared by every expiry popup. A full app reload starts a new session;
// navigating or remounting screens must not clear the dismissal.
const dismissedLicenses = new Set();
const listeners = new Set();

const subscribe = listener => {
    listeners.add(listener);
    return () => listeners.delete(listener);
};
// Use stable data shared by the dashboard and vault, never a carousel index.
export const getExpiredLicenseAlertKey = license => {
    const state = String(license?.state_id ?? license?.state_name ?? '').trim().toLowerCase();
    const number = String(license?.license_number ?? '').trim().toUpperCase();
    return state || number ? JSON.stringify([state, number]) : null;
};

export const dismissExpiredLicenseAlert = key => {
    if (!key || dismissedLicenses.has(key)) return;
    dismissedLicenses.add(key);
    listeners.forEach(listener => listener());
};

export const useExpiredLicenseAlertDismissed = key => {
    const getSnapshot = () => Boolean(key && dismissedLicenses.has(key));
    return useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
};
