import React from 'react';
import { render, fireEvent, waitFor } from '@testing-library/react-native';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';
import createSagaMiddleware from 'redux-saga';
import { all, takeLatest } from 'redux-saga/effects';
import { CommonActions } from '@react-navigation/native';

import Login from '../src/Screen/Auth/Login';
import SignUp from '../src/Screen/Auth/SignUp';
import AuthReducer from '../src/Redux/Reducers/AuthReducer';
import DashboardReducer from '../src/Redux/Reducers/DashboardReducer';
import {
  authCodeConfirmSendSaga,
  authCodeConfirmVerifySaga,
  authCodeSendSaga,
  authCodeSignupSaga,
  authCodeVerifySaga,
  countrySaga,
  existEmailSaga,
  ProfessionSaga,
  SpeciallizedSaga,
  stateLicsenseCardSaga,
} from '../src/Redux/Saga/AuthSaga';
import showErrorAlert from '../src/Utils/Helpers/Toast';
import { mainProfileSaga } from '../src/Redux/Saga/Dashboardsaga';
import { AppContext } from '../src/Screen/GlobalSupport/AppContext';
import * as ApiRequest from '../src/Utils/Helpers/ApiRequest';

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
      takeLatest('Auth/authCodeSignupRequest', authCodeSignupSaga),
      takeLatest('Auth/authCodeConfirmSendRequest', authCodeConfirmSendSaga),
      takeLatest('Auth/authCodeConfirmVerifyRequest', authCodeConfirmVerifySaga),
      takeLatest('Auth/countryRequest', countrySaga),
      takeLatest('Auth/professionRequest', ProfessionSaga),
      takeLatest('Auth/specializationRequest', SpeciallizedSaga),
      takeLatest('Auth/emailexistRequest', existEmailSaga),
      takeLatest('Auth/chooseStatecardRequest', stateLicsenseCardSaga),
      takeLatest('Dashboard/mainprofileRequest', mainProfileSaga),
    ]);
  }
  sagaMiddleware.run(rootTestSaga);
  return store;
}

describe('Email-Code Auth (Redux + Saga + UI)', () => {
  let store;
  let mockNavigation;
  let mockSetGtprof;

  beforeEach(() => {
    store = createTestStore();
    mockNavigation = {
      navigate: jest.fn(),
      goBack: jest.fn(),
      canGoBack: jest.fn(() => true),
      setOptions: jest.fn(),
      dispatch: jest.fn(),
    };
    mockSetGtprof = jest.fn();
    jest.clearAllMocks();
  });

  const renderLogin = (props = {}) =>
    render(
      <Provider store={store}>
        <AppContext.Provider value={{ setGtprof: mockSetGtprof }}>
          <Login navigation={mockNavigation} {...props} />
        </AppContext.Provider>
      </Provider>,
    );

  const renderSignUp = (props = {}) =>
    render(
      <Provider store={store}>
        <AppContext.Provider value={{ setGtprof: mockSetGtprof }}>
          <SignUp navigation={mockNavigation} {...props} />
        </AppContext.Provider>
      </Provider>,
    );

  test('renders flat email-first Login without forgot password, cell login, or organizer links', async () => {
    const { getByText, getByLabelText, queryByText } = renderLogin();

    await waitFor(() => {
      expect(getByText('Welcome to eMedEvents')).toBeTruthy();
      expect(getByText(/No password needed/i)).toBeTruthy();
      expect(getByLabelText('eMedEvents logo')).toBeTruthy();
    });

    expect(queryByText(/Forgot Password/i)).toBeNull();
    expect(queryByText(/Cell Number/i)).toBeNull();
    expect(queryByText(/organizer/i)).toBeNull();
  });

  test('renders SignUp with email-first entry', async () => {
    const { getByText, queryByText } = renderSignUp();

    await waitFor(() => {
      expect(getByText('Create your free account')).toBeTruthy();
      expect(getByText('Continue')).toBeTruthy();
    });

    expect(queryByText(/organizer/i)).toBeNull();
  });

  test('validates email format before calling auth-code/send saga', async () => {
    const { UNSAFE_getAllByType, getByText } = renderLogin();

    const inputs = UNSAFE_getAllByType(require('react-native').TextInput);
    fireEvent.changeText(inputs[0], 'invalid-email');
    fireEvent.press(getByText('Continue'));

    await waitFor(() => {
      expect(getByText(/Enter a valid email address/i)).toBeTruthy();
    });
    expect(ApiRequest.postApi).not.toHaveBeenCalled();
  });

  test('dispatches authCodeSendRequest -> postApi("auth-code/send") and shows 6 single-box OTP inputs', async () => {
    ApiRequest.postApi.mockResolvedValueOnce({
      data: { result: 'sent', expires_in: 300 },
    });

    const {
      UNSAFE_getAllByType,
      getByText,
      getByLabelText,
      queryByLabelText,
      queryByText,
    } = renderLogin();

    expect(getByLabelText('eMedEvents logo')).toBeTruthy();

    const inputs = UNSAFE_getAllByType(require('react-native').TextInput);
    fireEvent.changeText(inputs[0], 'doctor@example.com');
    fireEvent.press(getByText('Continue'));

    await waitFor(() => {
      expect(ApiRequest.postApi).toHaveBeenCalledWith(
        'auth-code/send',
        { email: 'doctor@example.com' },
        expect.objectContaining({
          Accept: 'application/json',
          contenttype: 'application/json',
        }),
      );
      expect(getByText('Check your email')).toBeTruthy();
    });

    expect(queryByLabelText('eMedEvents logo')).toBeNull();

    for (let i = 1; i <= 6; i += 1) {
      expect(getByLabelText(`OTP digit ${i}`)).toBeTruthy();
    }
    expect(getByText(/spam or junk folder/i)).toBeTruthy();
    expect(queryByText(/text instead/i)).toBeNull();
  });

  test('verifies 6-digit OTP via postApi("auth-code/verify") and signs in user', async () => {
    ApiRequest.postApi.mockImplementation(endpoint => {
      if (endpoint === 'auth-code/send') {
        return Promise.resolve({ data: { result: 'sent', expires_in: 300 } });
      }
      if (endpoint === 'auth-code/verify') {
        return Promise.resolve({
          data: {
            result: 'signed_in',
            token: 'jwt-token-123',
            refresh_token: 'refresh-123',
            user: {
              id: 99,
              email: 'doctor@example.com',
              profession: 'Nurse',
              usa_user: false,
              is_organizer: false,
            },
          },
        });
      }
      return Promise.resolve({ data: { success: true } });
    });

    const { UNSAFE_getAllByType, getByText, getByLabelText } = renderLogin();
    const inputs = UNSAFE_getAllByType(require('react-native').TextInput);
    fireEvent.changeText(inputs[0], 'doctor@example.com');
    fireEvent.press(getByText('Continue'));

    await waitFor(() => expect(getByLabelText('OTP digit 1')).toBeTruthy());
    fireEvent.changeText(getByLabelText('OTP digit 1'), '123456');

    await waitFor(() => {
      expect(ApiRequest.postApi).toHaveBeenCalledWith(
        'auth-code/verify',
        expect.objectContaining({
          email: 'doctor@example.com',
          code: '123456',
          deviceToken: 'fake-device-token',
        }),
        expect.any(Object),
      );
      expect(mockNavigation.dispatch).toHaveBeenCalledWith(
        CommonActions.reset({
          index: 0,
          routes: [{ name: 'TabNav' }],
        }),
      );
    });
  });

  test('handles 401 contract reply (wrong_code) cleanly and clears 6 OTP boxes', async () => {
    ApiRequest.postApi.mockImplementation(endpoint => {
      if (endpoint === 'auth-code/send') {
        return Promise.resolve({ data: { result: 'sent', expires_in: 300 } });
      }
      if (endpoint === 'auth-code/verify') {
        return Promise.resolve({
          status: 401,
          data: { result: 'wrong_code', msg: 'Invalid verification code.' },
        });
      }
      return Promise.resolve({ data: {} });
    });

    const { UNSAFE_getAllByType, getByText, getByLabelText } = renderLogin();
    const inputs = UNSAFE_getAllByType(require('react-native').TextInput);
    fireEvent.changeText(inputs[0], 'doctor@example.com');
    fireEvent.press(getByText('Continue'));

    await waitFor(() => expect(getByLabelText('OTP digit 1')).toBeTruthy());
    fireEvent.changeText(getByLabelText('OTP digit 1'), '999999');

    await waitFor(() => {
      expect(getByText('Invalid verification code.')).toBeTruthy();
      expect(getByLabelText('OTP digit 1').props.value).toBe('');
    });
  });

  test('blocks organizer sign-in cleanly and returns to Email step', async () => {
    ApiRequest.postApi.mockImplementation(endpoint => {
      if (endpoint === 'auth-code/send') {
        return Promise.resolve({ data: { result: 'sent', expires_in: 300 } });
      }
      if (endpoint === 'auth-code/verify') {
        return Promise.resolve({
          data: {
            result: 'signed_in',
            token: 'org-token',
            user: { id: 1, email: 'org@example.com', is_organizer: true },
          },
        });
      }
      return Promise.resolve({ data: {} });
    });

    const { UNSAFE_getAllByType, getByText, getByLabelText } = renderLogin();
    const inputs = UNSAFE_getAllByType(require('react-native').TextInput);
    fireEvent.changeText(inputs[0], 'org@example.com');
    fireEvent.press(getByText('Continue'));

    await waitFor(() => expect(getByLabelText('OTP digit 1')).toBeTruthy());
    fireEvent.changeText(getByLabelText('OTP digit 1'), '654321');

    await waitFor(() => {
      expect(getByText(/Organizer accounts are managed/i)).toBeTruthy();
    });
    expect(mockNavigation.dispatch).not.toHaveBeenCalled();
  });

  test('transitions to Signup step on signup_required, loads master data via sagas, and submits auth-code/complete-signup', async () => {
    ApiRequest.postApi.mockImplementation(endpoint => {
      if (endpoint === 'auth-code/send') {
        return Promise.resolve({ data: { result: 'sent', expires_in: 300 } });
      }
      if (endpoint === 'auth-code/verify') {
        return Promise.resolve({
          data: {
            result: 'signup_required',
            signup_ticket: 'ticket-abc',
            us_fields: true,
          },
        });
      }
      if (endpoint === 'auth-code/complete-signup') {
        return Promise.resolve({
          data: {
            result: 'signed_in',
            token: 'new-user-token',
            user: {
              id: 101,
              email: 'new@example.com',
              profession: 'Nurse',
              usa_user: true,
            },
          },
        });
      }
      return Promise.resolve({ data: { success: true } });
    });

    ApiRequest.getApi.mockImplementation(endpoint => {
      if (endpoint === 'master/countries') {
        return Promise.resolve({
          status: 200,
          data: {
            success: true,
            countries: [
              {
                id: 1,
                name: 'United States',
                country_code: 'US',
                callingcode: '+1',
              },
            ],
          },
        });
      }
      if (endpoint === 'master/professionCredentials') {
        return Promise.resolve({
          status: 200,
          data: {
            success: true,
            profession_credentials: { 0: 'Physician - MD' },
          },
        });
      }
      if (String(endpoint).startsWith('master/specialities')) {
        return Promise.resolve({
          status: 200,
          data: {
            success: true,
            specialities: [{ id: 42, name: 'Cardiology' }],
          },
        });
      }
      return Promise.resolve({ status: 200, data: {} });
    });

    const {
      UNSAFE_getAllByType,
      getByText,
      getByLabelText,
      getByDisplayValue,
      queryByLabelText,
    } = renderLogin();

    fireEvent.changeText(
      UNSAFE_getAllByType(require('react-native').TextInput)[0],
      'new@example.com',
    );
    fireEvent.press(getByText('Continue'));

    await waitFor(() => expect(getByLabelText('OTP digit 1')).toBeTruthy());
    fireEvent.changeText(getByLabelText('OTP digit 1'), '111222');

    await waitFor(() => {
      expect(getByText('Create your free account')).toBeTruthy();
      expect(getByDisplayValue('United States')).toBeTruthy();
    });
    expect(queryByLabelText('eMedEvents logo')).toBeNull();

    const formInputs = UNSAFE_getAllByType(require('react-native').TextInput);
    fireEvent.changeText(formInputs[0], 'Jane');
    fireEvent.changeText(formInputs[1], 'Doe');
    fireEvent.changeText(formInputs[3], '2125550147');

    await waitFor(() =>
      expect(ApiRequest.getApi).toHaveBeenCalledWith(
        'master/professionCredentials',
        expect.any(Object),
      ),
    );
    fireEvent.press(formInputs[4]);
    await waitFor(() => expect(getByText('Physician - MD')).toBeTruthy());
    fireEvent.press(getByText('Physician - MD'));

    await waitFor(() =>
      expect(ApiRequest.getApi).toHaveBeenCalledWith(
        'master/specialities?profession=Physician',
        expect.any(Object),
      ),
    );
    fireEvent.press(formInputs[5]);
    await waitFor(() => expect(getByText('Cardiology')).toBeTruthy());
    fireEvent.press(getByText('Cardiology'));

    fireEvent.press(getByText('Create account'));

    await waitFor(() => {
      expect(ApiRequest.postApi).toHaveBeenCalledWith(
        'auth-code/complete-signup',
        expect.objectContaining({
          signup_ticket: 'ticket-abc',
          email: 'new@example.com',
          form: 'main',
          first_name: 'Jane',
          last_name: 'Doe',
          profession: 'Physician - MD',
          speciality_ids: [42],
          country_id: 1,
          phone: '(212) 555-0147',
          terms_accepted: true,
          accept_updates: 1,
        }),
        expect.objectContaining({ skipPhoneNormalization: true }),
      );
    });
  });

  test('validates US cell number live while typing and on submit', async () => {
    ApiRequest.postApi.mockImplementation(endpoint => {
      if (endpoint === 'auth-code/send') {
        return Promise.resolve({ data: { result: 'sent', expires_in: 300 } });
      }
      if (endpoint === 'auth-code/verify') {
        return Promise.resolve({
          data: {
            result: 'signup_required',
            signup_ticket: 'ticket-xyz',
            us_fields: true,
          },
        });
      }
      return Promise.resolve({ data: {} });
    });

    ApiRequest.getApi.mockImplementation(endpoint => {
      if (endpoint === 'master/countries') {
        return Promise.resolve({
          status: 200,
          data: {
            success: true,
            countries: [
              {
                id: 1,
                name: 'United States',
                country_code: 'US',
                callingcode: '+1',
              },
            ],
          },
        });
      }
      if (endpoint === 'master/professionCredentials') {
        return Promise.resolve({
          status: 200,
          data: { success: true, profession_credentials: { 0: 'Nurse' } },
        });
      }
      return Promise.resolve({ status: 200, data: {} });
    });

    const { UNSAFE_getAllByType, getByText, getByLabelText, getByDisplayValue, queryByText } =
      renderLogin();

    fireEvent.changeText(
      UNSAFE_getAllByType(require('react-native').TextInput)[0],
      'ususer@example.com',
    );
    fireEvent.press(getByText('Continue'));

    await waitFor(() => expect(getByLabelText('OTP digit 1')).toBeTruthy());
    fireEvent.changeText(getByLabelText('OTP digit 1'), '111222');

    await waitFor(() => expect(getByDisplayValue('United States')).toBeTruthy());

    // Submit without phone -> required error
    fireEvent.press(getByText('Create account'));
    await waitFor(() => {
      expect(getByText('Enter your 10-digit US cell number.')).toBeTruthy();
    });

    // Type partial US cell number -> live inline validation error
    const formInputs = UNSAFE_getAllByType(require('react-native').TextInput);
    fireEvent.changeText(formInputs[3], '21255');
    await waitFor(() => {
      expect(getByText('Please enter a valid 10-digit US cell number.')).toBeTruthy();
    });

    // Complete 10-digit US cell number -> error clears
    fireEvent.changeText(formInputs[3], '2125550147');
    await waitFor(() => {
      expect(queryByText('Please enter a valid 10-digit US cell number.')).toBeNull();
    });
  });

  test('caps non-US phone at 10 digits and flags already-existing phone via User/userPhoneExists', async () => {
    ApiRequest.postApi.mockImplementation(endpoint => {
      if (endpoint === 'auth-code/send') {
        return Promise.resolve({ data: { result: 'sent', expires_in: 300 } });
      }
      if (endpoint === 'auth-code/verify') {
        return Promise.resolve({
          data: {
            result: 'signup_required',
            signup_ticket: 'ticket-in',
            us_fields: false,
          },
        });
      }
      if (endpoint === 'User/userPhoneExists') {
        return Promise.resolve({
          status: 200,
          data: { success: false },
        });
      }
      return Promise.resolve({ data: {} });
    });

    ApiRequest.getApi.mockImplementation(endpoint => {
      if (endpoint === 'master/countries') {
        return Promise.resolve({
          status: 200,
          data: {
            success: true,
            countries: [
              {
                id: 1,
                name: 'United States',
                country_code: 'US',
                callingcode: '+1',
              },
              {
                id: 101,
                name: 'India',
                country_code: 'IN',
                callingcode: '+91',
              },
            ],
          },
        });
      }
      if (String(endpoint).startsWith('master/professionCredentials')) {
        return Promise.resolve({
          status: 200,
          data: { success: true, profession_credentials: { 0: 'Physician' } },
        });
      }
      return Promise.resolve({ status: 200, data: {} });
    });

    const { UNSAFE_getAllByType, getByText, getByLabelText, queryByText } =
      renderLogin();

    fireEvent.changeText(
      UNSAFE_getAllByType(require('react-native').TextInput)[0],
      'inuser@example.com',
    );
    fireEvent.press(getByText('Continue'));

    await waitFor(() => expect(getByLabelText('OTP digit 1')).toBeTruthy());
    fireEvent.changeText(getByLabelText('OTP digit 1'), '111222');

    await waitFor(() => {
      expect(getByText('Create your free account')).toBeTruthy();
    });

    const formInputs = UNSAFE_getAllByType(require('react-native').TextInput);
    fireEvent.press(formInputs[2]);
    await waitFor(() => expect(getByText('India')).toBeTruthy());
    fireEvent.press(getByText('India'));

    const updatedInputs = UNSAFE_getAllByType(require('react-native').TextInput);
    // Clamps 15 digits down to 10 digits
    fireEvent.changeText(updatedInputs[3], '987654321012345');
    expect(updatedInputs[3].props.value).toBe('9876543210');

    // Calls User/userPhoneExists and shows inline already-exists message
    await waitFor(() => {
      expect(ApiRequest.postApi).toHaveBeenCalledWith(
        'User/userPhoneExists',
        { phone: '+919876543210' },
        expect.any(Object),
      );
      expect(
        getByText('This cell number already exists in eMedEvents.'),
      ).toBeTruthy();
    });

    // Incomplete non-US phone shows 10-digit validation error
    fireEvent.changeText(updatedInputs[3], '98765');
    await waitFor(() => {
      expect(
        getByText('Enter a valid 10-digit phone number, or leave this empty.'),
      ).toBeTruthy();
      expect(
        queryByText('This cell number already exists in eMedEvents.'),
      ).toBeNull();
    });
  });

  test('enforces strict existing mail validation live while typing and on submit', async () => {
    const { UNSAFE_getAllByType, getByText, queryByText } = renderLogin();
    const emailInput = UNSAFE_getAllByType(require('react-native').TextInput)[0];

    fireEvent.changeText(emailInput, 'bad..mail@gmail.com');
    await waitFor(() => {
      expect(
        getByText('Please enter a valid email address (e.g., abc@gmail.com)'),
      ).toBeTruthy();
    });

    fireEvent.changeText(emailInput, 'user@test.c');
    expect(
      getByText('Please enter a valid email address (e.g., abc@gmail.com)'),
    ).toBeTruthy();

    fireEvent.changeText(emailInput, 'user@gmail.com.');
    fireEvent.press(getByText('Continue'));
    expect(
      getByText('Please enter a valid email address (e.g., abc@gmail.com)'),
    ).toBeTruthy();
    expect(ApiRequest.postApi).not.toHaveBeenCalled();

    fireEvent.changeText(emailInput, 'doctor@example.com');
    await waitFor(() => {
      expect(
        queryByText('Please enter a valid email address (e.g., abc@gmail.com)'),
      ).toBeNull();
    });
  });

  test('validates first name and last name live while typing and on empty submit in signup step', async () => {
    ApiRequest.postApi.mockImplementation(endpoint => {
      if (endpoint === 'auth-code/send') {
        return Promise.resolve({ data: { result: 'sent', expires_in: 300 } });
      }
      if (endpoint === 'auth-code/verify') {
        return Promise.resolve({
          data: {
            result: 'signup_required',
            signup_ticket: 'ticket-name',
            us_fields: true,
          },
        });
      }
      return Promise.resolve({ data: {} });
    });

    ApiRequest.getApi.mockResolvedValue({ status: 200, data: {} });

    const { UNSAFE_getAllByType, getAllByText, getByText, getByLabelText, queryByText } =
      renderLogin();
    fireEvent.changeText(
      UNSAFE_getAllByType(require('react-native').TextInput)[0],
      'newdoc@example.com',
    );
    fireEvent.press(getByText('Continue'));

    await waitFor(() => expect(getByLabelText('OTP digit 1')).toBeTruthy());
    fireEvent.changeText(getByLabelText('OTP digit 1'), '123456');

    await waitFor(() => {
      expect(getByText('Create your free account')).toBeTruthy();
    });

    const formInputs = UNSAFE_getAllByType(require('react-native').TextInput);
    fireEvent.changeText(formInputs[0], 'A');
    fireEvent.changeText(formInputs[1], '123');

    await waitFor(() => {
      expect(
        getAllByText("Use 2 to 50 letters; spaces, ' - and . are allowed."),
      ).toHaveLength(2);
    });

    fireEvent.changeText(formInputs[0], '');
    fireEvent.changeText(formInputs[1], '');
    fireEvent.press(getByText('Create account'));

    await waitFor(() => {
      expect(getByText('Please enter your first name.')).toBeTruthy();
      expect(getByText('Please enter your last name.')).toBeTruthy();
      expect(queryByText(/already exists/i)).toBeNull();
    });
  });

  test('routes licensed US physician sign-in to TabNav when profile has licensures even if NPI lookup is empty', async () => {
    ApiRequest.postApi.mockImplementation(endpoint => {
      if (endpoint === 'auth-code/send') {
        return Promise.resolve({ data: { result: 'sent', expires_in: 300 } });
      }
      if (endpoint === 'auth-code/verify') {
        return Promise.resolve({
          data: {
            result: 'signed_in',
            token: 'md-token-1',
            refresh_token: 'md-refresh-1',
            user: {
              id: 55,
              email: 'md@example.com',
              profession: 'Physician - MD',
              usa_user: true,
              is_organizer: false,
            },
          },
        });
      }
      if (endpoint === 'NpiLookup/search') {
        return Promise.resolve({
          data: { success: true, state_licensures: [] },
        });
      }
      if (endpoint === 'user/profile') {
        return Promise.resolve({
          data: {
            success: true,
            professional_information: {
              profession: 'Physician',
              profession_type: 'MD',
            },
            licensures: [{ license_number: 'NY-98765' }],
          },
        });
      }
      return Promise.resolve({ data: { success: true } });
    });

    const { UNSAFE_getAllByType, getByText, getByLabelText } = renderLogin();
    fireEvent.changeText(
      UNSAFE_getAllByType(require('react-native').TextInput)[0],
      'md@example.com',
    );
    fireEvent.press(getByText('Continue'));

    await waitFor(() => expect(getByLabelText('OTP digit 1')).toBeTruthy());
    fireEvent.changeText(getByLabelText('OTP digit 1'), '112233');

    await waitFor(() => {
      expect(mockNavigation.dispatch).toHaveBeenCalledWith(
        CommonActions.reset({
          index: 0,
          routes: [{ name: 'TabNav' }],
        }),
      );
    });
    expect(mockSetGtprof).toHaveBeenCalledWith(true);
  });

  test('routes US physician sign-in without any licensures to CreateStateInfor after NPI and profile settle', async () => {
    ApiRequest.postApi.mockImplementation(endpoint => {
      if (endpoint === 'auth-code/send') {
        return Promise.resolve({ data: { result: 'sent', expires_in: 300 } });
      }
      if (endpoint === 'auth-code/verify') {
        return Promise.resolve({
          data: {
            result: 'signed_in',
            token: 'md-token-2',
            user: {
              id: 56,
              email: 'md-new@example.com',
              profession: 'Physician - MD',
              usa_user: true,
              is_organizer: false,
            },
          },
        });
      }
      if (endpoint === 'NpiLookup/search') {
        return Promise.resolve({
          data: { success: false, state_licensures: [] },
        });
      }
      if (endpoint === 'user/profile') {
        return Promise.resolve({
          data: {
            success: true,
            professional_information: {
              profession: 'Physician',
              profession_type: 'MD',
            },
            licensures: [],
          },
        });
      }
      return Promise.resolve({ data: { success: true } });
    });

    const { UNSAFE_getAllByType, getByText, getByLabelText } = renderLogin();
    fireEvent.changeText(
      UNSAFE_getAllByType(require('react-native').TextInput)[0],
      'md-new@example.com',
    );
    fireEvent.press(getByText('Continue'));

    await waitFor(() => expect(getByLabelText('OTP digit 1')).toBeTruthy());
    fireEvent.changeText(getByLabelText('OTP digit 1'), '112233');

    await waitFor(() => {
      expect(mockNavigation.dispatch).toHaveBeenCalledWith(
        CommonActions.reset({
          index: 0,
          routes: [
            {
              name: 'CreateStateInfor',
              params: {
                dataVerify: {
                  dataVerify: 'Nodasta',
                  allDat: expect.objectContaining({
                    id: 56,
                    email: 'md-new@example.com',
                  }),
                },
              },
            },
          ],
        }),
      );
    });
    expect(mockSetGtprof).toHaveBeenCalledWith(true);
  });

  test('US signup with prompt=verify_phone shows Send code & Skip, triggers mobile OTP on Send code, verifies, and moves to next step', async () => {
    ApiRequest.postApi.mockImplementation(endpoint => {
      if (endpoint === 'auth-code/send') {
        return Promise.resolve({ data: { result: 'sent', expires_in: 300 } });
      }
      if (endpoint === 'auth-code/verify') {
        return Promise.resolve({
          data: {
            result: 'signup_required',
            signup_ticket: 'ticket-us-prompt',
            us_fields: true,
          },
        });
      }
      if (endpoint === 'auth-code/complete-signup') {
        return Promise.resolve({
          data: {
            result: 'signed_in',
            token: 'us-md-token',
            refresh_token: 'us-md-refresh',
            prompt: 'verify_phone',
            user: {
              id: 201,
              email: 'usnew@example.com',
              profession: 'Physician - MD',
              usa_user: true,
              is_verified: 1,
              phone_verified: 0,
              phone: '(212) 555-0147',
              is_organizer: false,
            },
          },
        });
      }
      if (endpoint === 'auth-code/confirm/send') {
        return Promise.resolve({
          data: {
            result: 'sent',
            expires_in: 300,
            sent_to: '(•••) •••-0147',
          },
        });
      }
      if (endpoint === 'auth-code/confirm/verify') {
        return Promise.resolve({
          data: {
            result: 'verified',
            msg: 'Thank you. Your phone number is verified.',
            is_verified: '1',
            phone_verified: '1',
          },
        });
      }
      if (endpoint === 'NpiLookup/search') {
        return Promise.resolve({
          data: { success: false, state_licensures: [] },
        });
      }
      if (endpoint === 'user/profile') {
        return Promise.resolve({
          data: {
            success: true,
            professional_information: {
              profession: 'Physician',
              profession_type: 'MD',
            },
            licensures: [],
          },
        });
      }
      return Promise.resolve({ data: { success: true } });
    });

    ApiRequest.getApi.mockImplementation(endpoint => {
      if (endpoint === 'master/countries') {
        return Promise.resolve({
          status: 200,
          data: {
            success: true,
            countries: [
              {
                id: 1,
                name: 'United States',
                country_code: 'US',
                callingcode: '+1',
              },
            ],
          },
        });
      }
      if (endpoint === 'master/professionCredentials') {
        return Promise.resolve({
          status: 200,
          data: {
            success: true,
            profession_credentials: { 0: 'Physician - MD' },
          },
        });
      }
      if (String(endpoint).startsWith('master/specialities')) {
        return Promise.resolve({
          status: 200,
          data: {
            success: true,
            specialities: [{ id: 42, name: 'Cardiology' }],
          },
        });
      }
      return Promise.resolve({ status: 200, data: {} });
    });

    const { UNSAFE_getAllByType, getByText, getByLabelText, getByDisplayValue } =
      renderSignUp();

    fireEvent.changeText(
      UNSAFE_getAllByType(require('react-native').TextInput)[0],
      'usnew@example.com',
    );
    fireEvent.press(getByText('Continue'));

    await waitFor(() => expect(getByLabelText('OTP digit 1')).toBeTruthy());
    fireEvent.changeText(getByLabelText('OTP digit 1'), '111222');

    await waitFor(() => {
      expect(getByDisplayValue('United States')).toBeTruthy();
    });

    const formInputs = UNSAFE_getAllByType(require('react-native').TextInput);
    fireEvent.changeText(formInputs[0], 'Jane');
    fireEvent.changeText(formInputs[1], 'Doe');
    fireEvent.changeText(formInputs[3], '2125550147');

    await waitFor(() =>
      expect(ApiRequest.getApi).toHaveBeenCalledWith(
        'master/professionCredentials',
        expect.any(Object),
      ),
    );
    fireEvent.press(formInputs[4]);
    await waitFor(() => expect(getByText('Physician - MD')).toBeTruthy());
    fireEvent.press(getByText('Physician - MD'));

    await waitFor(() =>
      expect(ApiRequest.getApi).toHaveBeenCalledWith(
        'master/specialities?profession=Physician',
        expect.any(Object),
      ),
    );
    fireEvent.press(formInputs[5]);
    await waitFor(() => expect(getByText('Cardiology')).toBeTruthy());
    fireEvent.press(getByText('Cardiology'));

    fireEvent.press(getByText('Create account'));

    // Prompt step renders Send code & Skip before routing
    await waitFor(() => {
      expect(getByText('Sign in faster next time')).toBeTruthy();
      expect(getByText('Send code')).toBeTruthy();
      expect(getByText('Skip')).toBeTruthy();
    });
    expect(mockNavigation.dispatch).not.toHaveBeenCalled();

    // Clicking Send code triggers mobile OTP via auth-code/confirm/send
    fireEvent.press(getByText('Send code'));

    await waitFor(() => {
      expect(ApiRequest.postApi).toHaveBeenCalledWith(
        'auth-code/confirm/send',
        expect.objectContaining({ purpose: 'verify_phone' }),
        expect.objectContaining({
          authorization: 'us-md-token',
          skipPhoneNormalization: true,
        }),
      );
      expect(getByText(/texted to \(•••\) •••-0147/i)).toBeTruthy();
      expect(getByLabelText('Prompt OTP digit 1')).toBeTruthy();
    });

    // Entering 6 digits verifies mobile OTP and moves to next step
    fireEvent.changeText(getByLabelText('Prompt OTP digit 1'), '654321');

    await waitFor(() => {
      expect(ApiRequest.postApi).toHaveBeenCalledWith(
        'auth-code/confirm/verify',
        expect.objectContaining({
          purpose: 'verify_phone',
          code: '654321',
        }),
        expect.objectContaining({
          authorization: 'us-md-token',
          skipPhoneNormalization: true,
        }),
      );
      expect(mockNavigation.dispatch).toHaveBeenCalledWith(
        CommonActions.reset({
          index: 0,
          routes: [
            {
              name: 'CreateStateInfor',
              params: {
                dataVerify: {
                  dataVerify: 'Nodasta',
                  allDat: expect.objectContaining({
                    id: 201,
                    email: 'usnew@example.com',
                    phone_verified: '1',
                  }),
                },
              },
            },
          ],
        }),
      );
    });
  });

  test('US signup with prompt=verify_phone clicking Skip moves cleanly without showing cell number not verified', async () => {
    ApiRequest.postApi.mockImplementation(endpoint => {
      if (endpoint === 'auth-code/send') {
        return Promise.resolve({ data: { result: 'sent', expires_in: 300 } });
      }
      if (endpoint === 'auth-code/verify') {
        return Promise.resolve({
          data: {
            result: 'signed_in',
            token: 'us-nurse-token',
            prompt: 'verify_phone',
            user: {
              id: 202,
              email: 'usnurse@example.com',
              profession: 'Nurse',
              usa_user: true,
              is_verified: 1,
              phone_verified: 0,
              is_organizer: false,
            },
          },
        });
      }
      return Promise.resolve({ data: { success: true } });
    });

    const { UNSAFE_getAllByType, getByText, getByLabelText, queryByText } =
      renderLogin();
    fireEvent.changeText(
      UNSAFE_getAllByType(require('react-native').TextInput)[0],
      'usnurse@example.com',
    );
    fireEvent.press(getByText('Continue'));

    await waitFor(() => expect(getByLabelText('OTP digit 1')).toBeTruthy());
    fireEvent.changeText(getByLabelText('OTP digit 1'), '112233');

    await waitFor(() => {
      expect(getByText('Send code')).toBeTruthy();
      expect(getByText('Skip')).toBeTruthy();
    });

    fireEvent.press(getByText('Skip'));

    await waitFor(() => {
      expect(mockNavigation.dispatch).toHaveBeenCalledWith(
        CommonActions.reset({
          index: 0,
          routes: [{ name: 'TabNav' }],
        }),
      );
    });

    expect(ApiRequest.postApi).not.toHaveBeenCalledWith(
      'auth-code/confirm/send',
      expect.anything(),
      expect.anything(),
    );
    expect(queryByText(/not verified/i)).toBeNull();
    expect(showErrorAlert).not.toHaveBeenCalled();
  });

  test('verify_phone prompt handles no_phone by asking for US cell number then verifying OTP', async () => {
    let sendCalls = 0;
    ApiRequest.postApi.mockImplementation(endpoint => {
      if (endpoint === 'auth-code/send') {
        return Promise.resolve({ data: { result: 'sent', expires_in: 300 } });
      }
      if (endpoint === 'auth-code/verify') {
        return Promise.resolve({
          data: {
            result: 'signed_in',
            token: 'us-nophone-token',
            prompt: 'verify_phone',
            user: {
              id: 203,
              email: 'nophone@example.com',
              profession: 'Nurse',
              usa_user: true,
              is_verified: 1,
              phone_verified: 0,
              is_organizer: false,
            },
          },
        });
      }
      if (endpoint === 'auth-code/confirm/send') {
        sendCalls += 1;
        if (sendCalls === 1) {
          return Promise.resolve({
            data: {
              result: 'no_phone',
              msg: 'There is no cell number on your account to verify.',
            },
          });
        }
        return Promise.resolve({
          data: {
            result: 'sent',
            expires_in: 300,
            sent_to: '(•••) •••-0199',
          },
        });
      }
      if (endpoint === 'auth-code/confirm/verify') {
        return Promise.resolve({
          data: {
            result: 'verified',
            is_verified: '1',
            phone_verified: '1',
          },
        });
      }
      return Promise.resolve({ data: { success: true } });
    });

    const { UNSAFE_getAllByType, getByText, getByLabelText } = renderLogin();
    fireEvent.changeText(
      UNSAFE_getAllByType(require('react-native').TextInput)[0],
      'nophone@example.com',
    );
    fireEvent.press(getByText('Continue'));

    await waitFor(() => expect(getByLabelText('OTP digit 1')).toBeTruthy());
    fireEvent.changeText(getByLabelText('OTP digit 1'), '112233');

    await waitFor(() => expect(getByText('Send code')).toBeTruthy());
    fireEvent.press(getByText('Send code'));

    await waitFor(() => {
      expect(
        getByText("Enter the US cell number you'd like to verify."),
      ).toBeTruthy();
    });

    const phoneInputs = UNSAFE_getAllByType(require('react-native').TextInput);
    fireEvent.changeText(phoneInputs[0], '2125550199');
    fireEvent.press(getByText('Send code'));

    await waitFor(() => {
      expect(ApiRequest.postApi).toHaveBeenCalledWith(
        'auth-code/confirm/send',
        expect.objectContaining({
          purpose: 'verify_phone',
          phone: '(212) 555-0199',
        }),
        expect.any(Object),
      );
      expect(getByLabelText('Prompt OTP digit 1')).toBeTruthy();
    });

    fireEvent.changeText(getByLabelText('Prompt OTP digit 1'), '998877');

    await waitFor(() => {
      expect(ApiRequest.postApi).toHaveBeenCalledWith(
        'auth-code/confirm/verify',
        expect.objectContaining({
          purpose: 'verify_phone',
          code: '998877',
          phone: '(212) 555-0199',
        }),
        expect.any(Object),
      );
      expect(mockNavigation.dispatch).toHaveBeenCalledWith(
        CommonActions.reset({
          index: 0,
          routes: [{ name: 'TabNav' }],
        }),
      );
    });
  });

  test('autopopulates United States and shows required Cell Number* when connected to USA IP even if us_fields is false and countries use sortname', async () => {
    const IPServer = require('../src/Utils/Helpers/IPServer');
    IPServer.getCountryAndDialCode.mockResolvedValue({
      country: 'US',
      country_name: 'United States',
      dialCode: '+1',
    });

    ApiRequest.postApi.mockImplementation(endpoint => {
      if (endpoint === 'auth-code/send') {
        return Promise.resolve({ data: { result: 'sent', expires_in: 300 } });
      }
      if (endpoint === 'auth-code/verify') {
        return Promise.resolve({
          data: {
            result: 'signup_required',
            signup_ticket: 'ticket-usa-geo',
            us_fields: false,
          },
        });
      }
      return Promise.resolve({ data: {} });
    });

    ApiRequest.getApi.mockImplementation(endpoint => {
      if (endpoint === 'master/countries') {
        return Promise.resolve({
          status: 200,
          data: {
            success: true,
            countries: [
              {
                id: 1,
                name: 'United States',
                sortname: 'US',
                callingcode: '+1',
              },
              {
                id: 101,
                name: 'India',
                sortname: 'IN',
                callingcode: '+91',
              },
            ],
          },
        });
      }
      if (endpoint === 'master/professionCredentials') {
        return Promise.resolve({
          status: 200,
          data: { success: true, profession_credentials: { 0: 'Physician - MD' } },
        });
      }
      return Promise.resolve({ status: 200, data: {} });
    });

    const {
      UNSAFE_getAllByType,
      getByText,
      getByLabelText,
      getByDisplayValue,
      queryByText,
    } = renderLogin();

    fireEvent.changeText(
      UNSAFE_getAllByType(require('react-native').TextInput)[0],
      'usavpn@example.com',
    );
    fireEvent.press(getByText('Continue'));

    await waitFor(() => expect(getByLabelText('OTP digit 1')).toBeTruthy());
    fireEvent.changeText(getByLabelText('OTP digit 1'), '123456');

    await waitFor(() => {
      expect(getByDisplayValue('United States')).toBeTruthy();
      expect(getByText('Cell Number*')).toBeTruthy();
    });
    expect(queryByText('Phone (optional)')).toBeNull();
    expect(IPServer.getCountryAndDialCode).toHaveBeenCalledWith({
      forceRefresh: true,
    });

    fireEvent.press(getByText('Create account'));
    await waitFor(() => {
      expect(getByText('Enter your 10-digit US cell number.')).toBeTruthy();
    });
  });
});
