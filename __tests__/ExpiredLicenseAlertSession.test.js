import { act, renderHook } from '@testing-library/react-native';
import {
    dismissExpiredLicenseAlert,
    getExpiredLicenseAlertKey,
    useExpiredLicenseAlertDismissed,
} from '../src/Utils/Helpers/expiredLicenseAlertSession';

it('shares dismissal for one license across pages without dismissing other licenses', () => {
    const california = getExpiredLicenseAlertKey({ state_id: 5, license_number: ' CA123 ' });
    const californiaVault = getExpiredLicenseAlertKey({ state_id: '5', license_number: 'ca123' });
    const texas = getExpiredLicenseAlertKey({ state_id: 44, license_number: 'TX456' });
    const dashboard = renderHook(useExpiredLicenseAlertDismissed, { initialProps: california });
    const vault = renderHook(useExpiredLicenseAlertDismissed, { initialProps: californiaVault });
    const otherState = renderHook(useExpiredLicenseAlertDismissed, { initialProps: texas });
    expect(dashboard.result.current).toBe(false);
    expect(vault.result.current).toBe(false);
    expect(otherState.result.current).toBe(false);

    act(() => dismissExpiredLicenseAlert(california));
    expect(dashboard.result.current).toBe(true);
    expect(vault.result.current).toBe(true);
    expect(otherState.result.current).toBe(false);

    vault.rerender(texas);
    expect(vault.result.current).toBe(false);
    act(() => dismissExpiredLicenseAlert(texas));
    expect(vault.result.current).toBe(true);
    expect(otherState.result.current).toBe(true);
    vault.rerender(california);
    expect(vault.result.current).toBe(true);
    dashboard.unmount();
    vault.unmount();
    otherState.unmount();

    const revisitedScreen = renderHook(useExpiredLicenseAlertDismissed, { initialProps: california });
    expect(revisitedScreen.result.current).toBe(true);
    revisitedScreen.unmount();
});

it('keeps different licenses and states distinct and ignores unidentified data', () => {
    const key = getExpiredLicenseAlertKey;
    expect(key({ state_id: 5, license_number: 'A' })).not.toBe(key({ state_id: 5, license_number: 'B' }));
    expect(key({ state_id: 5, license_number: 'A' })).not.toBe(key({ state_id: 44, license_number: 'A' }));
    expect(key({ state_id: 5 })).not.toBe(key({ state_id: 44 }));
    const unidentified = renderHook(useExpiredLicenseAlertDismissed, { initialProps: key(null) });
    act(() => dismissExpiredLicenseAlert(key(null)));
    expect(unidentified.result.current).toBe(false);
    unidentified.unmount();
});
