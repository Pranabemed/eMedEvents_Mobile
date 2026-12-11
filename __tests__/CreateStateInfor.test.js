import React from 'react';
import { render, fireEvent, waitFor } from '@testing-library/react-native';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';
import createSagaMiddleware from 'redux-saga';
import { all, takeLatest } from 'redux-saga/effects';

import CreateStateInfor from '../src/Screen/StateSpecification/CreateStateInfor';
import AuthReducer from '../src/Redux/Reducers/AuthReducer';
import DashboardReducer from '../src/Redux/Reducers/DashboardReducer';
import {
  InformationCitySaga,
  ParticingStateSaga,
  stateLicsenseSaveSaga,
} from '../src/Redux/Saga/AuthSaga';
import { AppContext } from '../src/Screen/GlobalSupport/AppContext';
import * as ApiRequest from '../src/Utils/Helpers/ApiRequest';

jest.mock('../src/Utils/Helpers/NetInfo', () => ({
  __esModule: true,
  default: jest.fn(() => Promise.resolve()),
}));
jest.mock('../src/Utils/Helpers/Toast', () => jest.fn());
jest.mock('../src/Utils/Helpers/ApiRequest', () => ({
  getApi: jest.fn(),
  postApi: jest.fn(),
}));
jest.mock('react-native-modal-datetime-picker', () => {
  const React = require('react');
  const { View } = require('react-native');
  return function MockDateTimePickerModal() {
    return React.createElement(View, { testID: 'mock-date-picker' });
  };
});
jest.mock('react-native-safe-area-context', () => {
  const inset = { top: 0, right: 0, bottom: 0, left: 0 };
  return {
    SafeAreaProvider: jest.fn(({ children }) => children),
    SafeAreaConsumer: jest.fn(({ children }) => children(inset)),
    useSafeAreaInsets: jest.fn(() => inset),
    SafeAreaView: jest.fn(({ children }) => children),
  };
});
jest.mock('@react-navigation/native', () => {
  const actual = jest.requireActual('@react-navigation/native');
  return {
    ...actual,
    useIsFocused: jest.fn(() => true),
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
      takeLatest('Auth/stateRequest', ParticingStateSaga),
      takeLatest('Auth/cityWiseRequest', InformationCitySaga),
      takeLatest('Auth/stateInformSaveRequest', stateLicsenseSaveSaga),
    ]);
  }
  sagaMiddleware.run(rootTestSaga);
  return store;
}

describe('CreateStateInfor licensure state dropdown & ID alignment', () => {
  let store;
  let mockNavigation;

  beforeEach(() => {
    store = createTestStore();
    mockNavigation = {
      navigate: jest.fn(),
      goBack: jest.fn(),
      setOptions: jest.fn(),
      dispatch: jest.fn(),
    };
    jest.clearAllMocks();

    ApiRequest.getApi.mockImplementation(endpoint => {
      if (endpoint === 'master/states?country_id=1') {
        return Promise.resolve({
          status: 200,
          data: {
            success: true,
            states: [
              { id: 2, name: 'Alabama' },
              { id: 5, name: 'California' },
            ],
          },
        });
      }
      if (endpoint === 'master/cities?state_id=5') {
        return Promise.resolve({
          status: 200,
          data: {
            success: true,
            cities: [{ id: 501, name: 'Los Angeles' }],
          },
        });
      }
      return Promise.resolve({ status: 200, data: {} });
    });

    ApiRequest.postApi.mockResolvedValue({
      status: 200,
      data: { success: true, msg: 'Saved' },
    });
  });

  test('renders "License Information" without "USA", picks Licensure State dropdown, fetches cities by state_id, and saves with state_id', async () => {
    const route = {
      params: {
        dataVerify: {
          dataVerify: 'Nodasta',
          allDat: {
            id: 56,
            firstname: 'Jane',
            lastname: 'Doe',
            profession: 'Physician - MD',
            user_location: 'USA',
            renewal_date: 'Dec 31',
          },
        },
      },
    };

    const { getByText, queryByText, getByDisplayValue, UNSAFE_getAllByType } = render(
      <Provider store={store}>
        <AppContext.Provider
          value={{ setFulldashbaord: jest.fn(), setGtprof: jest.fn() }}
        >
          <CreateStateInfor navigation={mockNavigation} route={route} />
        </AppContext.Provider>
      </Provider>,
    );

    await waitFor(() => {
      expect(getByText('License Information')).toBeTruthy();
      expect(ApiRequest.getApi).toHaveBeenCalledWith(
        'master/states?country_id=1',
        expect.any(Object),
      );
    });
    expect(queryByText(/USA/)).toBeNull();

    // Open Licensure State dropdown & choose California (id: 5)
    const initialInputs = UNSAFE_getAllByType(require('react-native').TextInput);
    fireEvent.press(initialInputs[0]);

    await waitFor(() => expect(getByText('California')).toBeTruthy());
    fireEvent.press(getByText('California'));

    await waitFor(() => {
      expect(getByDisplayValue('California')).toBeTruthy();
      expect(ApiRequest.getApi).toHaveBeenCalledWith(
        'master/cities?state_id=5',
        expect.any(Object),
      );
    });

    // Pick City* (Los Angeles, id: 501)
    const inputsAfterState = UNSAFE_getAllByType(require('react-native').TextInput);
    fireEvent.press(inputsAfterState[1]);
    await waitFor(() => expect(getByText('Los Angeles')).toBeTruthy());
    fireEvent.press(getByText('Los Angeles'));

    await waitFor(() => expect(getByDisplayValue('Los Angeles')).toBeTruthy());

    // Enter Zipcode*, Licensure Number*, Renewal Year*, then Submit
    const inputsAfterCity = UNSAFE_getAllByType(require('react-native').TextInput);
    fireEvent.changeText(inputsAfterCity[2], '90001');
    fireEvent.changeText(inputsAfterCity[4], 'CA-12345');

    // Open Renewal Year* dropdown (index 6)
    fireEvent.press(inputsAfterCity[6]);
    const currentYear = String(new Date().getFullYear());
    await waitFor(() => expect(getByText(currentYear)).toBeTruthy());
    fireEvent.press(getByText(currentYear));

    fireEvent.press(getByText('Submit'));

    await waitFor(() => {
      expect(ApiRequest.postApi).toHaveBeenCalledWith(
        'NpiLookup/save',
        expect.objectContaining({
          state_id: 5,
          license_state_id: 5,
          city_id: 501,
          zip_code: '90001',
          license_number: 'CA-12345',
        }),
        expect.any(Object),
      );
    });
  });
});
