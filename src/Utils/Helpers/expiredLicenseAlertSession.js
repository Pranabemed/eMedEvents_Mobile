import { useSyncExternalStore } from 'react';

// Shared by every expiry popup. A full app reload starts a new session;
// navigating or remounting screens must not clear the dismissal.
let dismissed = false;
const listeners = new Set();

const subscribe = listener => {
    listeners.add(listener);
    return () => listeners.delete(listener);
};
const getSnapshot = () => dismissed;

export const dismissExpiredLicenseAlert = () => {
    if (dismissed) return;
    dismissed = true;
    listeners.forEach(listener => listener());
};

export const useExpiredLicenseAlertDismissed = () =>
    useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
