import React from 'react';
import { render, fireEvent, waitFor, act } from '@testing-library/react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';
import createSagaMiddleware from 'redux-saga';
import { all, takeLatest } from 'redux-saga/effects';

import Login from '../src/Screen/Auth/Login';
import AuthReducer from '../src/Redux/Reducers/AuthReducer';
import DashboardReducer from '../src/Redux/Reducers/DashboardReducer';
import {
  authCodeSendSaga,
  authCodeVerifySaga,
} from '../src/Redux/Saga/AuthSaga';
import { AppContext } from '../src/Screen/GlobalSupport/AppContext';
import * as ApiRequest from '../src/Utils/Helpers/ApiRequest';
import {
  checkEmailOtpLimit,
  recordEmailOtpResult,
} from '../src/Utils/Helpers/emailOtpLimits';

jest.mock('../src/Utils/Helpers/NetInfo', () => ({
  __esModule: true,
  default: jest.fn(() => Promise.resolve()),
}));
jest.mock('../src/Utils/Helpers/Toast', () => jest.fn());
jest.mock('../src/Utils/Helpers/FirebaseToken', () => ({
  generateDeviceToken: jest.fn(() => Promise.resolve('fake-device-token')),
}));
jest.mock('../src/Utils/Helpers/IPServer', () => ({
  getPublicIP: jest.fn(() => '1.2.3.4'),
  getCountryAndDialCode: jest.fn(() =>
    Promise.resolve({
      country: 'US',
      countryName: 'United States',
      dialCode: '+1',
    }),
  ),
}));
jest.mock('../src/Utils/Helpers/GuestSignupDraft', () => ({
  loadGuestSignupDraft: jest.fn(() => Promise.resolve(null)),
  clearGuestSignupDraft: jest.fn(() => Promise.resolve()),
}));
jest.mock('../src/Utils/Helpers/ApiRequest', () => ({
  getApi: jest.fn(),
  postApi: jest.fn(),
}));
jest.mock('react-native-safe-area-context', () => {
  const inset = { top: 0, right: 0, bottom: 0, left: 0 };
  return {
    SafeAreaProvider: jest.fn(({ children }) => children),
    SafeAreaConsumer: jest.fn(({ children }) => children(inset)),
    useSafeAreaInsets: jest.fn(() => inset),
    SafeAreaView: jest.fn(({ children }) => children),
  };
});

function createTestStore() {
  const sagaMiddleware = createSagaMiddleware();
  const store = configureStore({
    reducer: {
      AuthReducer,
      DashboardReducer,
    },
    middleware: getDefaultMiddleware =>
      getDefaultMiddleware({ thunk: false, serializableCheck: false }).concat(
        sagaMiddleware,
      ),
  });
  function* rootTestSaga() {
    yield all([
      takeLatest('Auth/authCodeSendRequest', authCodeSendSaga),
      takeLatest('Auth/authCodeVerifyRequest', authCodeVerifySaga),
    ]);
  }
  sagaMiddleware.run(rootTestSaga);
  return store;
}

const renderLogin = () => {
  const store = createTestStore();
  const navigation = {
    navigate: jest.fn(),
    goBack: jest.fn(),
    canGoBack: jest.fn(() => true),
    setOptions: jest.fn(),
    dispatch: jest.fn(),
  };
  return render(
    <Provider store={store}>
      <AppContext.Provider value={{ setGtprof: jest.fn() }}>
        <Login navigation={navigation} />
      </AppContext.Provider>
    </Provider>,
  );
};

describe('emailOtpLimits helper', () => {
  beforeEach(async () => {
    jest.useFakeTimers();
    await AsyncStorage.clear();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  test('3 sends block resends for 15 min on that email only; different email allowed; original still blocked until 15 min pass', async () => {
    const emailA = 'First@Example.com';
    const emailB = 'second@example.com';

    expect(await recordEmailOtpResult(emailA, 'send', { result: 'sent' })).toBeNull();
    expect(await recordEmailOtpResult(emailA, 'send', { result: 'sent' })).toBeNull();
    const third = await recordEmailOtpResult(emailA, 'send', { result: 'sent' });
    expect(third).toMatchObject({ paused: false, mode: 'resend', retryAfter: 900 });

    // Send on original email is blocked; verify remains usable.
    const sendBlocked = await checkEmailOtpLimit(` ${emailA.toLowerCase()} `, 'send');
    expect(sendBlocked).toMatchObject({ paused: true, mode: 'resend' });
    expect(await checkEmailOtpLimit(emailA, 'verify')).toBeNull();

    // Different email is allowed immediately.
    expect(await checkEmailOtpLimit(emailB, 'send')).toBeNull();
    expect(await recordEmailOtpResult(emailB, 'send', { result: 'sent' })).toBeNull();

    // Switch back to original email just before 15 min: still restricted.
    jest.advanceTimersByTime(899 * 1000);
    const stillBlocked = await checkEmailOtpLimit(emailA, 'send');
    expect(stillBlocked).toMatchObject({ paused: true, mode: 'resend', retryAfter: 1 });

    // After 15 min: allowed again.
    jest.advanceTimersByTime(1000);
    expect(await checkEmailOtpLimit(emailA, 'send')).toBeNull();
  });

  test('3 wrong OTPs block both send and verify for 15 min on that email only', async () => {
    const emailA = 'wrong@example.com';
    const emailB = 'other@example.com';

    const r1 = await recordEmailOtpResult(emailA, 'verify', {
      result: 'wrong_code',
      attempts_left: 4,
    });
    expect(r1).toMatchObject({ paused: false, msg: 'That code is not right. You have 2 tries left.' });

    const r2 = await recordEmailOtpResult(emailA, 'verify', {
      result: 'wrong_code',
      attempts_left: 3,
    });
    expect(r2).toMatchObject({ paused: false, msg: 'That code is not right. You have 1 try left.' });

    const r3 = await recordEmailOtpResult(emailA, 'verify', {
      result: 'wrong_code',
      attempts_left: 2,
    });
    expect(r3).toMatchObject({ paused: true, mode: 'pause', retryAfter: 900 });

    expect(await checkEmailOtpLimit(emailA, 'send')).toMatchObject({ paused: true, mode: 'pause' });
    expect(await checkEmailOtpLimit(emailA, 'verify')).toMatchObject({ paused: true, mode: 'pause' });
    expect(await checkEmailOtpLimit(emailB, 'send')).toBeNull();
  });

  test('captcha_required pauses only that email for 15 minutes', async () => {
    const res = await recordEmailOtpResult('cap@example.com', 'send', {
      result: 'captcha_required',
      captcha_required: true,
      msg: 'Please confirm you are not a robot.',
    });
    expect(res).toMatchObject({ paused: true, mode: 'pause', retryAfter: 900 });
    expect(await checkEmailOtpLimit('cap@example.com', 'send')).toMatchObject({ paused: true });
    expect(await checkEmailOtpLimit('fresh@example.com', 'send')).toBeNull();
  });
});

describe('EmailCodeAuthScreen per-email OTP limits', () => {
  beforeEach(async () => {
    jest.useFakeTimers();
    jest.clearAllMocks();
    await AsyncStorage.clear();
  });

  afterEach(() => {
    jest.clearAllTimers();
    jest.useRealTimers();
  });

  test('3 wrong OTPs pause only that email for 15 min, allow a different email, and keep original email blocked on switch-back', async () => {
    ApiRequest.postApi.mockImplementation(endpoint => {
      if (endpoint === 'auth-code/send') {
        return Promise.resolve({ data: { result: 'sent', expires_in: 300 } });
      }
      if (endpoint === 'auth-code/verify') {
        return Promise.resolve({
          status: 401,
          data: { result: 'wrong_code', attempts_left: 4, msg: 'Wrong code' },
        });
      }
      return Promise.resolve({ data: {} });
    });

    const { UNSAFE_getAllByType, getByText, getByLabelText } = renderLogin();
    const emailInput = UNSAFE_getAllByType(require('react-native').TextInput)[0];

    fireEvent.changeText(emailInput, 'blocked@example.com');
    fireEvent.press(getByText('Continue'));
    await waitFor(() => expect(getByLabelText('OTP digit 1')).toBeTruthy());

    // 3 wrong OTPs
    fireEvent.changeText(getByLabelText('OTP digit 1'), '111111');
    await waitFor(() => expect(getByText(/2 tries left/i)).toBeTruthy());

    fireEvent.changeText(getByLabelText('OTP digit 1'), '222222');
    await waitFor(() => expect(getByText(/1 try left/i)).toBeTruthy());

    fireEvent.changeText(getByLabelText('OTP digit 1'), '333333');
    await waitFor(() => {
      expect(getByText(/15 minutes/i)).toBeTruthy();
      expect(getByText(/Try again in 15:00/i)).toBeTruthy();
      expect(getByLabelText('OTP digit 1').props.editable).toBe(false);
    });
    expect(ApiRequest.postApi).toHaveBeenCalledTimes(4);

    // Switch to a different email within 15 min -> accepted
    fireEvent.press(getByText('Use a different email'));
    const nextEmailInput = UNSAFE_getAllByType(require('react-native').TextInput)[0];
    fireEvent.changeText(nextEmailInput, 'allowed@example.com');
    fireEvent.press(getByText('Continue'));
    await waitFor(() => {
      expect(ApiRequest.postApi).toHaveBeenNthCalledWith(
        5,
        'auth-code/send',
        { email: 'allowed@example.com' },
        expect.any(Object),
      );
      expect(getByText('Check your email')).toBeTruthy();
    });

    // Switch back to original email within 15 min -> still restricted (no API call)
    fireEvent.press(getByText('Use a different email'));
    const backEmailInput = UNSAFE_getAllByType(require('react-native').TextInput)[0];
    fireEvent.changeText(backEmailInput, 'BLOCKED@example.com');
    fireEvent.press(getByText('Continue'));
    await waitFor(() => {
      expect(getByText(/Verification is paused for this email/i)).toBeTruthy();
      expect(getByText(/Try again in 15:00/i)).toBeTruthy();
    });
    expect(ApiRequest.postApi).toHaveBeenCalledTimes(5);
  });

  test('3 sends pause resends for 15 min, keep the 3rd code usable, and allow a different email', async () => {
    ApiRequest.postApi.mockImplementation(endpoint => {
      if (endpoint === 'auth-code/send') {
        return Promise.resolve({ data: { result: 'sent', expires_in: 300 } });
      }
      if (endpoint === 'auth-code/verify') {
        return Promise.resolve({
          status: 401,
          data: { result: 'wrong_code', attempts_left: 4, msg: 'Wrong code' },
        });
      }
      return Promise.resolve({ data: {} });
    });

    const { UNSAFE_getAllByType, getByText, getByLabelText } = renderLogin();
    const emailInput = UNSAFE_getAllByType(require('react-native').TextInput)[0];

    fireEvent.changeText(emailInput, 'threesends@example.com');
    fireEvent.press(getByText('Continue'));
    await waitFor(() => expect(getByText('Check your email')).toBeTruthy());

    const advanceSeconds = async count => {
      for (let i = 0; i < count; i += 1) {
        await act(async () => {
          jest.advanceTimersByTime(1000);
        });
      }
    };

    // 2nd send
    await advanceSeconds(30);
    fireEvent.press(getByText('Send a new code'));
    await waitFor(() => expect(ApiRequest.postApi).toHaveBeenCalledTimes(2));

    // 3rd send
    await advanceSeconds(30);
    fireEvent.press(getByText('Send a new code'));
    await waitFor(() => {
      expect(ApiRequest.postApi).toHaveBeenCalledTimes(3);
      expect(getByText(/Send a new code \(15:00\)/i)).toBeTruthy();
    });

    // 3rd code stays usable!
    expect(getByLabelText('OTP digit 1').props.editable).toBe(true);
    fireEvent.changeText(getByLabelText('OTP digit 1'), '123456');
    await waitFor(() => expect(ApiRequest.postApi).toHaveBeenCalledTimes(4));
    expect(ApiRequest.postApi).toHaveBeenNthCalledWith(
      4,
      'auth-code/verify',
      expect.objectContaining({ email: 'threesends@example.com', code: '123456' }),
      expect.any(Object),
    );

    // Different email within 15 min is accepted
    fireEvent.press(getByText('Use a different email'));
    const nextEmailInput = UNSAFE_getAllByType(require('react-native').TextInput)[0];
    fireEvent.changeText(nextEmailInput, 'newmail@example.com');
    fireEvent.press(getByText('Continue'));
    await waitFor(() => {
      expect(ApiRequest.postApi).toHaveBeenNthCalledWith(
        5,
        'auth-code/send',
        { email: 'newmail@example.com' },
        expect.any(Object),
      );
      expect(getByText('Check your email')).toBeTruthy();
    });

    // Switch back to original email within 15 min -> still restricted (no API call)
    fireEvent.press(getByText('Use a different email'));
    const backEmailInput = UNSAFE_getAllByType(require('react-native').TextInput)[0];
    fireEvent.changeText(backEmailInput, 'threesends@example.com');
    fireEvent.press(getByText('Continue'));
    await waitFor(() => {
      expect(getByText(/requested three codes/i)).toBeTruthy();
    });
    expect(ApiRequest.postApi).toHaveBeenCalledTimes(5);
  });
});
