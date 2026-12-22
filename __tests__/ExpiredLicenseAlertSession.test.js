import { act, renderHook } from '@testing-library/react-native';
import {
    dismissExpiredLicenseAlert,
    useExpiredLicenseAlertDismissed,
} from '../src/Utils/Helpers/expiredLicenseAlertSession';

it('dismisses all mounted expiry popups and stays dismissed after screen remounts', () => {
    const dashboard = renderHook(useExpiredLicenseAlertDismissed);
    const vault = renderHook(useExpiredLicenseAlertDismissed);
    expect(dashboard.result.current).toBe(false);
    expect(vault.result.current).toBe(false);

    act(() => dismissExpiredLicenseAlert());
    expect(dashboard.result.current).toBe(true);
    expect(vault.result.current).toBe(true);
    dashboard.unmount();
    vault.unmount();

    const revisitedScreen = renderHook(useExpiredLicenseAlertDismissed);
    expect(revisitedScreen.result.current).toBe(true);
    act(() => dismissExpiredLicenseAlert());
    expect(revisitedScreen.result.current).toBe(true);
    revisitedScreen.unmount();
});
