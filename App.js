/**
 * Application root module. Sets up the app shell, providers, and navigation container. Exported members: App.
 */

import React, { useEffect, useRef } from 'react'
import StackNav from './src/Navigator/StackNav'
import { tokenRequest } from './src/Redux/Reducers/AuthReducer'
import { useDispatch } from 'react-redux'
import showErrorAlert from './src/Utils/Helpers/Toast'
import connectionrequest from './src/Utils/Helpers/NetInfo'
import { boardcountRequest, countRequest } from './src/Redux/Reducers/DashboardReducer'
import Orientation from 'react-native-orientation-locker';
import { AppState, Platform } from 'react-native'
import { initPublicIP } from './src/Utils/Helpers/IPServer'
import AppUpdateHandler from './src/Utils/Helpers/AppUpdate';
import TokenManager from './src/Utils/Helpers/TokenManager';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { registerPushNotificationListeners } from './src/Utils/Helpers/PushNotifications';

/**
 * App component.
 * @returns {JSX.Element}
 */
const App = () => {
  const dispatch = useDispatch()

  // ─── Proactive token refresh: cold-start + app foreground ──────────────────
  // Refresh the token BEFORE any API call fires. Covers:
  //   • App killed and reopened (cold start)
  //   • App returns from background after 8+ minutes idle
  useEffect(() => {
    const cleanup = TokenManager.init();
    return cleanup;
  }, []);

  // ─── Standard app bootstrap ─────────────────────────────────────────────────
  useEffect(() => {
    connectionrequest()
      .then(() => {
        dispatch(tokenRequest());
        dispatch(countRequest());
        dispatch(boardcountRequest());
      })
      .catch(err => {
        showErrorAlert('Please connect to Internet', err);
      });
  }, [dispatch])

  const appStateRef = useRef(AppState.currentState);

  useEffect(() => {
    initPublicIP();
    const sub = AppState.addEventListener('change', nextState => {
      const prevState = appStateRef.current;
      appStateRef.current = nextState;
      if (nextState === 'active' && prevState && prevState !== 'active') {
        initPublicIP();
      }
    });
    return () => {
      sub?.remove?.();
    };
  }, []);

  useEffect(() => {
    const cleanupPushListeners = registerPushNotificationListeners();
    return cleanupPushListeners;
  }, []);

  useEffect(() => {
    if (Platform.OS === 'ios') {
      Orientation.lockToPortrait();
    }
  }, []);

  return (
    <SafeAreaProvider>
      <StackNav />
      <AppUpdateHandler />
    </SafeAreaProvider>
  )
}

/**
 * App default export.
 *
 * @returns {*}
 */
export default App
