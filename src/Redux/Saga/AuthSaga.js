import TokenManager from '../../Utils/Helpers/TokenManager';
import { getCountryDialCode } from '../../Utils/Helpers/PhoneCountry';
/**
 * Auth saga Redux-Saga module.
 *
 * Coordinates auth-related side effects, API calls, token persistence,
 * non-USA flow state, and saga watcher registration.
 */

import { takeLatest, select, put, call } from 'redux-saga/effects';
import {
  signupSuccess,
  signupFailure,
  loginSuccess,
  loginFailure,
  tokenSuccess,
  tokenFailure,
  headerSuccess,
  headerFailure,
  professionSuccess,
  professionFailure,
  specializationSuccess,
  specializationFailure,
  stateSuccess,
  stateFailure,
  emailexistSuccess,
  emailexistFailure,
  verifyemailSuccess,
  verifyemailFailure,
  resendemailotpSuccess,
  resendemailotpFailure,
  verifymobileSuccess,
  verifymobileFailure,
  resendmobileotpSuccess,
  resendmobileotpFailure,
  changeemailSuccess,
  changeemailFailure,
  changephoneSuccess,
  changephoneFailure,
  forgotSuccess,
  forgotFailure,
  resetSuccess,
  resetFailure,
  loginsiginSuccess,
  loginsiginFailure,
  againloginsiginSuccess,
  againloginsiginFailure,
  chooseStatecardSuccess,
  chooseStatecardFailure,
  cityWiseSuccess,
  cityWiseFailure,
  stateInformSaveFailure,
  stateInformSaveSuccess,
  logoutSuccess,
  logoutFailure,
  verifySuccess,
  verifyFailure,
  phoneotpTokenSuccess,
  phoneotpTokenFailure,
  countrySuccess,
  countryFailure,
  citySuccess,
  cityFailure,
  staticdataSuccess,
  staticdataFailure,
  licesensSuccess,
  licesensFailure,
  urldataSuccess,
  urldataFailure,
  checkstateSuccess,
  checkstateFailure,
  allreducerFailure,
  allreducerSuccess,
  primeTrailSuccess,
  primeTrailFailure,
  refreshTokenFailure,
  directloginSuccess,
  directloginFailure,
  dircetloginSuccess,
  dircetloginFailure,
  authCodeSendSuccess,
  authCodeSendFailure,
  authCodeVerifySuccess,
  authCodeVerifyFailure,
  authCodeSignupSuccess,
  authCodeSignupFailure,
  authCodeConfirmSendSuccess,
  authCodeConfirmSendFailure,
  authCodeConfirmVerifySuccess,
  authCodeConfirmVerifyFailure,
} from '../Reducers/AuthReducer';
import { postApi, getApi } from '../../Utils/Helpers/ApiRequest';
import axios from 'axios';
import { getBasicAuthorizationHeader } from '../../Utils/Helpers/BasicAuth';
import getUserAgentJSON from '../../Utils/Helpers/UserAgent';
import { getCountryAndDialCode, getPublicIP } from '../../Utils/Helpers/IPServer';
import { resolveSignupLocation } from '../../Utils/Helpers/SignupLocation';
import { clearGuestSignupDraft } from '../../Utils/Helpers/GuestSignupDraft';
/**
 * Selects the auth slice from the root Redux state.
 *
 * @param {{ AuthReducer: Object }} state - Root Redux state.
 * @returns {Object} Auth slice state.
 */
let getItem = state => state.AuthReducer;
import showErrorAlert from '../../Utils/Helpers/Toast';
import AsyncStorage from '@react-native-async-storage/async-storage';
import constants from '../../Utils/Helpers/constants';
import { doRefreshToken } from '../../Utils/Helpers/TokenRefresh';
import { fetchAndStoreBasicAuthToken } from '../../Utils/Helpers/BasicAuth';
import { dashboardSuccess, dashMbSuccess, dashPerSuccess, mainprofileSuccess, mainprofileRequest, dashboardRequest, dashPerRequest, stateDashboardSuccess } from '../Reducers/DashboardReducer';
import { PrimeCheckSuccess, PrimeCheckRequest } from '../Reducers/WebcastReducer';
import { DeviceEventEmitter } from 'react-native';
import {
  isNonUsaAccount,
  writeNonUsaFlowState,
  clearNonUsaFlowState,
  NON_USA_PROFESSION_UPDATE_REQUIRED_KEY,
  NON_USA_STATE_LICENSE_FLOW_COMPLETED_KEY,
} from '../../Utils/Helpers/nonUsaFlow';


///token

/**
 * Refreshes the cached basic-auth token and stores it in Redux.
 *
 * @returns {Generator}
 */
/**
 * Executes the fetchBasicAuthTokenSaga helper.
 *
 * @function fetchBasicAuthTokenSaga
 * @returns {Generator}
 */
function* fetchBasicAuthTokenSaga() {
  try {
    const basicAuthToken = yield call(fetchAndStoreBasicAuthToken);

    if (basicAuthToken) {
      yield put(headerSuccess(basicAuthToken));
      return basicAuthToken;
    }

    yield call(AsyncStorage.removeItem, constants.BASIC_AUTH_TOKEN);
    yield put(headerFailure('Unable to fetch basic auth token'));
    return null;
  } catch (error) {
    yield call(AsyncStorage.removeItem, constants.BASIC_AUTH_TOKEN);
    yield put(headerFailure(error));
    return null;
  }
}

/**
 * Executes the gettokenSaga saga.
 *
 * @function gettokenSaga
 * @param {Object} action - Saga action payload.
 * @returns {Generator}
 */
export function* gettokenSaga(action) {
  try {
    const response = yield call(AsyncStorage.getItem, constants.TOKEN);
    if (action?.payload?.token) {
      yield put(tokenSuccess(action?.payload?.token));
    } else if (response != null) {
      yield put(tokenSuccess(response));
    } else {
      yield put(tokenSuccess(null));
    }
  } catch (error) {
    yield put(tokenFailure(error));
    showErrorAlert("!Oops something went wrong ");
  }
}
/**
 * Executes the allreducerFalse saga.
 *
 * @function allreducerFalse
 * @param {Object} action - Saga action payload.
 * @returns {Generator}
 */
export function* allreducerFalse(action) {
  try {
    if (action) {
      yield put(allreducerSuccess(null));
      yield put(tokenSuccess(null));
      yield put(signupSuccess(null));
      yield put(loginSuccess(null));
      yield put(loginsiginSuccess(null));
      yield put(dircetloginSuccess(null));
      yield put(directloginSuccess(null));
      yield put(mainprofileSuccess(null));
      yield put(PrimeCheckSuccess(null));
      yield put(againloginsiginSuccess(null));
    }
  } catch (error) {
    yield put(allreducerFailure(error));
    showErrorAlert("!Oops something went wrong ");
  }
}
////////signup

/**
 * Executes the signupSaga saga.
 *
 * @function signupSaga
 * @param {Object} action - Saga action payload.
 * @returns {Generator}
 */
export function* signupSaga(action) {
  const signupPayload = yield call(resolveSignupLocation, action.payload);
  const ipAddress = signupPayload.ip;
  // let items = yield select(getItem);
  let header = {
    Accept: 'application/json',
    contenttype: 'application/json',
    IPADDRESS: ipAddress ? ipAddress : ""
    // authorization: items.token,
  };
  try {
    let response = yield call(postApi, 'user/signup', signupPayload, header);
    if (response?.data?.success == true) {
      // Retain signup country metadata when the response omits it.
      const signupUser = response.data.user || response.data;
      const callingCode = getCountryDialCode(signupUser, signupPayload);
      const userWithCountry = { ...signupUser,
        country_id: signupUser.country_id || signupPayload.country_id,
        ...(callingCode ? { callingCode } : {}),
      };
      response = { ...response, data: response.data.user
        ? { ...response.data, user: userWithCountry } : userWithCountry };
      yield put(tokenSuccess(response?.data?.token));
      yield put(signupSuccess(response?.data));
      yield call(AsyncStorage.setItem, constants.TOKEN, response?.data?.token);
      if (response?.data?.refresh_token) {
        yield call(AsyncStorage.setItem, constants.REFRESH_TOKEN, response?.data?.refresh_token);
      }
      const userData = response?.data?.user || response?.data || {};
      yield call(AsyncStorage.setItem, constants.PROFESSION, JSON.stringify(userData));
      yield call(AsyncStorage.setItem, constants.AUTH_USER_DATA, JSON.stringify(response?.data));
      const isNonUsa = isNonUsaAccount({
        ...action?.payload,
        ...userData,
        countryCode: action?.payload?.countryCode || action?.payload?.country_code,
        callingCode: action?.payload?.countryCode || action?.payload?.country_code,
        usa_user: action?.payload?.signup_usa === false ? false : userData?.usa_user,
      });
      if (isNonUsa) {
        yield call(writeNonUsaFlowState, {
          userType: 'non_usa',
          isNonUsa: true,
          signupCompleted: true,
          professionCompleted: true,
          emailVerified: Boolean(userData?.is_verified === 1 || userData?.is_verified === '1' || userData?.email_verified === 1 || userData?.email_verified === '1'),
          email: userData?.email || action?.payload?.email || '',
          profession: action?.payload?.profession || userData?.profession || '',
          profession_type: action?.payload?.profession_type || userData?.profession_type || '',
          countryCode: action?.payload?.countryCode || action?.payload?.country_code || '',
        });
      }
      showErrorAlert(response?.data?.msg);
    } else {
      yield put(signupFailure(response.data));
      showErrorAlert(response?.data?.msg);
    }
  } catch (error) {
    yield put(signupFailure(error));
    showErrorAlert(error?.response?.data?.message);
    showErrorAlert("!Oops something went wrong ");
  }
}

/**
 * Executes the forgotSaga saga.
 *
 * @function forgotSaga
 * @param {Object} action - Saga action payload.
 * @returns {Generator}
 */
export function* forgotSaga(action) {
  // let items = yield select(getItem);
  let header = {
    Accept: 'application/json',
    contenttype: 'application/json',
    // authorization: items.token,
  };
  try {
    let response = yield call(postApi, 'user/forgotPasswordPhone', action.payload, header);
    if (response?.data?.success == true) {
      yield put(forgotSuccess(response?.data));
      // showErrorAlert(response?.data?.msg);
    } else {
      yield put(forgotFailure(response.data));
      // showErrorAlert(response?.data?.msg);
    }
  } catch (error) {
    yield put(forgotFailure(error));
    showErrorAlert("!Oops something went wrong ");
    // showErrorAlert(error?.response?.data?.message);
  }
}
/**
 * Executes the resetPassSaga saga.
 *
 * @function resetPassSaga
 * @param {Object} action - Saga action payload.
 * @returns {Generator}
 */
export function* resetPassSaga(action) {
  // let items = yield select(getItem);
  let header = {
    Accept: 'application/json',
    contenttype: 'application/json',
    // authorization: items.token,
  };
  try {
    let response = yield call(postApi, 'user/resetPassword', action.payload, header);
    if (response?.data?.success == true) {
      yield put(resetSuccess(response?.data));
      // showErrorAlert(response?.data?.msg);
    } else {
      yield put(resetFailure(response.data));
      // showErrorAlert(response?.data?.msg);
    }
  } catch (error) {
    yield put(resetFailure(error));
    showErrorAlert("!Oops something went wrong ");
    // showErrorAlert(error?.response?.data?.message);
  }
}
/**
 * Executes the existEmailSaga saga.
 *
 * @function existEmailSaga
 * @param {Object} action - Saga action payload.
 * @returns {Generator}
 */
export function* existEmailSaga(action) {
  let header = {
    Accept: 'application/json',
    contenttype: 'application/json',
  };
  try {
    let response = yield call(postApi, action?.payload?.phone ? 'User/userPhoneExists' : 'user/userExists', action.payload, header);
    if (response?.status == 200) {
      yield put(emailexistSuccess(response?.data));
      // showErrorAlert(response.data.message);
    } else {
      yield put(emailexistFailure(response.data));
      // showErrorAlert(response.data);
    }
  } catch (error) {
    yield put(emailexistFailure(error));
    showErrorAlert("!Oops something went wrong ");
  }
}
/**
 * Executes the verifyEmalOTPSaga saga.
 *
 * @function verifyEmalOTPSaga
 * @param {Object} action - Saga action payload.
 * @returns {Generator}
 */
export function* verifyEmalOTPSaga(action) {
  let items = yield select(getItem);
  let header = {
    Accept: 'application/json',
    contenttype: 'application/json',
    authorization: items?.token,
  };
  try {
    let response = yield call(postApi, 'user/verifyOTP', action.payload, header);
    if (response?.status == 200) {
      yield put(verifyemailSuccess(response?.data));
      const userData = response?.data?.user || response?.data || {};
      const isNonUsa = isNonUsaAccount(userData);
      if (isNonUsa) {
        yield call(writeNonUsaFlowState, {
          userType: 'non_usa',
          isNonUsa: true,
          emailVerified: true,
          professionCompleted: true,
          signupCompleted: true,
          email: userData?.email || action?.payload?.email || '',
          profession: userData?.profession || '',
          profession_type: userData?.profession_type || '',
        });
      }
      // showErrorAlert(response.data.message);
    } else {
      yield put(verifyemailFailure(response.data));
      // showErrorAlert(response.data);
    }
  } catch (error) {
    yield put(verifyemailFailure(error));
    showErrorAlert("!Oops something went wrong ");
    // showErrorAlert(error?.response?.data?.message);
  }
}
/**
 * Executes the resendEmalOTPSaga saga.
 *
 * @function resendEmalOTPSaga
 * @param {Object} action - Saga action payload.
 * @returns {Generator}
 */
export function* resendEmalOTPSaga(action) {
  let items = yield select(getItem);
  // items.token may be null right after login (Redux hasn't propagated yet)
  // → fall back to reading the latest token directly from AsyncStorage
  const token = items?.token || (yield call(AsyncStorage.getItem, constants.TOKEN));
  let header = {
    Accept: 'application/json',
    contenttype: 'application/json',
    authorization: token,
  };
  try {
    let response = yield call(postApi, 'user/resendOTP', action.payload, header);
    if (response?.status == 200) {
      yield put(resendemailotpSuccess(response?.data));
      showErrorAlert(response.data.msg);
    } else {
      yield put(resendemailotpFailure(response.data));
    }
  } catch (error) {
    yield put(resendemailotpFailure(error));
    showErrorAlert(error?.response?.data?.msg);
  }
}
/**
 * Persists the latest state-verification payload in AsyncStorage.
 *
 * @async
 * @param {Record<string, unknown> | string | null | undefined} data - State verification payload.
 * @returns {Promise<void>}
 */
/**
 * Executes the storeVerifyStateData helper.
 *
 * @function storeVerifyStateData
 * @returns {Promise<void>}
 */
const storeVerifyStateData = async (data) => {
  try {
    if (data == undefined || data == null) {
      console.warn('Cannot store undefined/null in AsyncStorage');
      return;
    }
    const existing = await AsyncStorage.getItem(constants.VERIFYSTATEDATA);
    let finalUpdate = data;
    if (existing) {
      try {
        const oldData = JSON.parse(existing);
        if (typeof oldData === 'object' && typeof data === 'object') {
          finalUpdate = { ...oldData, ...data };
        }
      } catch (e) {
        console.error("Error parsing existing VERIFYSTATEDATA", e);
      }
    }
    const jsonData = JSON.stringify(finalUpdate);
    await AsyncStorage.setItem(constants.VERIFYSTATEDATA, jsonData);
    const phoneToStore = data?.phone || data?.mobile || data?.phone_number || data?.cellno || finalUpdate?.phone || finalUpdate?.mobile;
    if (phoneToStore) {
      await AsyncStorage.setItem(constants.PHONE, phoneToStore);
    }
    console.log('VERIFYSTATEDATA successfully saved.');
  } catch (error) {
    console.error('Error saving data:', error);
  }
};
/**
 * Executes the verifyMobileOTPSaga saga.
 *
 * @function verifyMobileOTPSaga
 * @param {Object} action - Saga action payload.
 * @returns {Generator}
 */
export function* verifyMobileOTPSaga(action) {
  let items = yield select(getItem);
  let header = {
    Accept: 'application/json',
    contenttype: 'application/json',
    authorization: items?.token,
  };
  try {
    let response = yield call(postApi, 'user/verifyOTP', action.payload, header);
    if (response?.data?.success == true) {
      storeVerifyStateData(response?.data?.user)
      yield put(verifymobileSuccess(response?.data));
      // showErrorAlert(response.data.message);
    } else {
      yield put(verifymobileFailure(response.data));
      // showErrorAlert(response.data);
    }
  } catch (error) {
    yield put(verifymobileFailure(error));
    showErrorAlert("!Oops something went wrong ");
    // showErrorAlert(error?.response?.data?.message);
  }
}
/**
 * Executes the resendMobileOTPSaga saga.
 *
 * @function resendMobileOTPSaga
 * @param {Object} action - Saga action payload.
 * @returns {Generator}
 */
export function* resendMobileOTPSaga(action) {
  let items = yield select(getItem);
  let header = {
    Accept: 'application/json',
    contenttype: 'application/json',
    authorization: items?.token,
  };
  try {
    let response = yield call(postApi, 'user/resendOTP', action.payload, header);
    if (response?.status == 200) {
      yield put(resendmobileotpSuccess(response?.data));
      // yield call(AsyncStorage.setItem, constants.PHONEOTP, response?.data?.phone_otp);
      showErrorAlert(response.data.msg);
    } else {
      yield put(resendmobileotpFailure(response.data));
      // showErrorAlert(response.data);
    }
  } catch (error) {
    yield put(resendmobileotpFailure(error));
    showErrorAlert(error?.response?.data?.msg);
  }
}

/**
 * Executes the changeEmailSaga saga.
 *
 * @function changeEmailSaga
 * @param {Object} action - Saga action payload.
 * @returns {Generator}
 */
export function* changeEmailSaga(action) {
  let items = yield select(getItem);
  let header = {
    Accept: 'application/json',
    contenttype: 'application/json',
    authorization: items?.token,
  };
  try {
    let response = yield call(postApi, 'user/modifyEmailorPhone', action.payload, header);
    if (response?.data?.success == true) {
      yield put(changeemailSuccess(response?.data));
      // yield call(AsyncStorage.setItem, constants.EMAILOTP, response?.data?.email_otp);
      showErrorAlert(response.data.msg);
    } else {
      yield put(changeemailFailure(response.data));
      showErrorAlert(response.data.msg);
    }
  } catch (error) {
    yield put(changeemailFailure(error));
    showErrorAlert(error?.response?.data?.msg);
  }
}

/**
 * Executes the chnageMobilenoSaga saga.
 *
 * @function chnageMobilenoSaga
 * @param {Object} action - Saga action payload.
 * @returns {Generator}
 */
export function* chnageMobilenoSaga(action) {
  let items = yield select(getItem);
  let header = {
    Accept: 'application/json',
    contenttype: 'application/json',
    authorization: items?.token,
  };
  try {
    let response = yield call(postApi, 'user/modifyEmailorPhone', action.payload, header);
    if (response?.data?.success == true) {
      const newPhone = action.payload?.phone || response?.data?.phone || response?.data?.user?.phone;
      if (newPhone) {
        yield call(AsyncStorage.setItem, constants.PHONE, newPhone);
        yield call(storeVerifyStateData, { phone: newPhone });
      }
      yield put(changephoneSuccess(response?.data));
      // yield call(AsyncStorage.setItem, constants.PHONEOTP, response?.data?.phone_otp);
      showErrorAlert(response.data.msg);
    } else {
      yield put(changephoneFailure(response.data));
      showErrorAlert(response.data.msg);
    }
  } catch (error) {
    yield put(changephoneFailure(error));
    showErrorAlert(error?.response?.data?.msg);
  }
}
/////////login

/**
 * Executes the login_Saga saga.
 *
 * @function login_Saga
 * @param {Object} action - Saga action payload.
 * @returns {Generator}
 */
export function* login_Saga(action) {
  const ipAddress = getPublicIP();
  // let items = yield select(getItem);
  let header = {
    Accept: 'application/json',
    contenttype: 'application/json',
    IPADDRESS: ipAddress ? ipAddress : ""
    // authorization: items.token,
  };
  try {
    let response = yield call(postApi, 'user/signin', action.payload, header);
    if (response?.data?.success == true) {
      const existingProfessionRaw = yield call(AsyncStorage.getItem, constants.PROFESSION);
      let updatedUser = response?.data?.user;
      if (existingProfessionRaw && updatedUser) {
        try {
          const existingProfession = JSON.parse(existingProfessionRaw);
          if (existingProfession?.subscriptions && !updatedUser.subscriptions) {
            updatedUser = {
              ...updatedUser,
              subscriptions: existingProfession.subscriptions
            };
          }
        } catch (e) {
          console.log('Error parsing existing profession data:', e);
        }
      }
      const userData = JSON.stringify(updatedUser);
      yield call(AsyncStorage.setItem, constants.PROFESSION, userData);
      yield call(AsyncStorage.setItem, constants.AUTH_USER_DATA, JSON.stringify(response?.data));
      yield put(loginSuccess(response?.data));
      yield call(AsyncStorage.setItem, constants.TOKEN, response?.data?.token);
      yield put(tokenSuccess(response?.data?.token));
      if (response?.data?.refresh_token) {
        yield call(AsyncStorage.setItem, constants.REFRESH_TOKEN, response?.data?.refresh_token);
      }
    } else if (response?.data?.success == false) {
      yield put(loginSuccess(response?.data));
      yield call(AsyncStorage.setItem, constants.TOKEN, response?.data?.token);
      yield call(AsyncStorage.setItem, constants.EMAIL, response?.data?.email);
      yield call(AsyncStorage.setItem, constants.PHONE, response?.data?.phone);
      yield put(tokenSuccess(response?.data?.token));
      if (response?.data?.refresh_token) {
        yield call(AsyncStorage.setItem, constants.REFRESH_TOKEN, response?.data?.refresh_token);
      }
    } else {
      yield put(loginFailure(response?.data));
      showErrorAlert("Your email or password is incorrect.");
    }
  } catch (error) {
    yield put(loginFailure(error));
    // showErrorAlert("!Oops something went wrong ");
    // showErrorAlert(error?.response?.data?.message);
  }
}

function* directlogin_Saga(action) {
  let ipAddress = yield call(getPublicIP);
  let header = {
    Accept: 'application/json',
    contenttype: 'application/json',
    IPADDRESS: ipAddress ? ipAddress : ""
  };
  try {
    let response = yield call(postApi, 'user/directLogin', action.payload, header);
    console.log('[AuthSaga] user/directLogin response:', response?.data);
    if (response?.data?.success == true || response?.data?.status == true || response?.data?.token) {
      const updatedUser = response?.data?.user;
      if (updatedUser) {
        const userData = JSON.stringify(updatedUser);
        yield call(AsyncStorage.setItem, constants.PROFESSION, userData);
        yield call(AsyncStorage.setItem, constants.AUTH_USER_DATA, JSON.stringify(response?.data));
        yield call(AsyncStorage.setItem, constants.VERIFYSTATEDATA, userData);
      }
      yield call(AsyncStorage.removeItem, 'activeProfile');
      yield call(AsyncStorage.removeItem, 'PrimeCardFlowComplete');
      yield call(AsyncStorage.removeItem, 'PRIME_MEMBERSHIP_SKIPPED');
      yield call(AsyncStorage.removeItem, 'PRIME_MEMBERSHIP_PROMPT_PENDING');
      yield call(AsyncStorage.removeItem, 'SessionPrimeSkipped');
      DeviceEventEmitter.emit('ACTIVE_PROFILE_CHANGED', null);

      if (response?.data?.token) {
        yield call(AsyncStorage.setItem, constants.TOKEN, response?.data?.token);
        yield put(tokenSuccess(response?.data?.token));
      }
      if (response?.data?.refresh_token) {
        yield call(AsyncStorage.setItem, constants.REFRESH_TOKEN, response?.data?.refresh_token);
      }
      if (response?.data?.accreditation_user === true || response?.data?.accreditation_user === 'true') {
        yield call(AsyncStorage.setItem, 'ACCREDITATION_USER', 'true');
        yield call(AsyncStorage.setItem, 'BYPASS_LICENSE_EXPIRY', 'true');
      }
      if (response?.data?.redirect_url || response?.data?.user?.redirect_url) {
        yield call(AsyncStorage.setItem, 'PENDING_DIRECT_LOGIN_REDIRECT', response?.data?.redirect_url || response?.data?.user?.redirect_url);
      }
      yield put(loginSuccess(response?.data));
      yield put(mainprofileRequest({}));
      yield put(dashboardRequest({}));
      yield put(dashPerRequest({}));
      yield put(PrimeCheckRequest({}));
      yield put(directloginSuccess(response?.data));
      yield put(dircetloginSuccess(response?.data));
    } else {
      yield put(directloginSuccess(response?.data));
      yield put(dircetloginSuccess(response?.data));
    }
  } catch (error) {
    yield put(directloginFailure(error));
    yield put(dircetloginFailure(error));
  }
}
//Profession 
/**
 * Executes the ProfessionSaga saga.
 *
 * @function ProfessionSaga
 * @param {Object} action - Saga action payload.
 * @returns {Generator}
 */
export function* ProfessionSaga(action) {
  let header = {
    Accept: 'application/json',
    contenttype: 'application/json',
  };
  try {
    const isOtherCountry = action?.payload?.other_country == 1 || action?.payload?.other_country === 1;
    if (isOtherCountry) {
      let data = null;
      let success = false;
      const basicAuthToken = yield call(getBasicAuthorizationHeader);
      const userAgentHeader = getUserAgentJSON();
      const reqHeaders = {
        Accept: 'application/json',
        'Content-type': 'application/json',
        ...(basicAuthToken ? { Authorization: basicAuthToken } : {}),
        ...(userAgentHeader ? { userAgent: userAgentHeader } : {}),
      };
      try {
        console.log('Fetching professions from Primary API...');
        let response = yield call(axios.get, 'https://newdev.emedevents.com/master/professionCredentials?other_country=1', { headers: reqHeaders });
        if (response?.status == 200) {
          data = response.data;
          success = true;
        }
      } catch (err) {
        console.log('Primary API failed, trying Fallback API...', err);
      }

      if (!success) {
        let response = yield call(axios.get, 'https://v2api.emedevents.com/master/professionCredentials?other_country=1', { headers: reqHeaders });
        if (response?.status == 200) {
          data = response.data;
          success = true;
        }
      }

      if (success) {
        yield put(professionSuccess(data));
      } else {
        yield put(professionFailure({ message: 'Failed to fetch professions' }));
      }
    } else {
      const endpoint = 'master/professionCredentials';
      let response = yield call(getApi, endpoint, header);
      if (response?.status == 200) {
        yield put(professionSuccess(response?.data));
      } else {
        yield put(professionFailure(response?.data));
      }
    }
  } catch (error) {
    yield put(professionFailure(error));
    showErrorAlert("!Oops something went wrong ");
  }
}
/**
 * Executes the SpeciallizedSaga saga.
 *
 * @function SpeciallizedSaga
 * @param {Object} action - Saga action payload.
 * @returns {Generator}
 */
export function* SpeciallizedSaga(action) {
  const profession = action?.payload
  let header = {
    Accept: 'application/json',
    contenttype: 'application/json',
  };
  try {
    let response = yield call(getApi, action?.payload?.master == "" ? 'master/specialities' : `master/specialities?profession=${profession}`, header);
    if (response?.status == 200) {
      yield put(specializationSuccess(response?.data));
    } else {
      yield put(specializationFailure(response?.data));
    }
  } catch (error) {
    yield put(specializationFailure(error));
    showErrorAlert("!Oops something went wrong ");
  }
}

/**
 * Executes the ParticingStateSaga saga.
 *
 * @function ParticingStateSaga
 * @param {Object} action - Saga action payload.
 * @returns {Generator}
 */
export function* ParticingStateSaga(action) {
  let header = {
    Accept: 'application/json',
    contenttype: 'application/json',
  };
  try {
    let response = yield call(getApi, `master/states?country_id=${action.payload}`, header);
    if (response?.status == 200) {
      yield put(stateSuccess(response?.data));
    } else {
      yield put(stateFailure(response?.data));
    }
  } catch (error) {
    yield put(stateFailure(error));
    showErrorAlert("!Oops something went wrong ");
  }
}
/**
 * Executes the CheckLicStateSaga saga.
 *
 * @function CheckLicStateSaga
 * @param {Object} action - Saga action payload.
 * @returns {Generator}
 */
export function* CheckLicStateSaga(action) {
  let header = {
    Accept: 'application/json',
    contenttype: 'application/json',
  };
  try {
    let response = yield call(getApi, `master/states?country_id=${action.payload}`, header);
    if (response?.status == 200) {
      yield put(checkstateSuccess(response?.data));
    } else {
      yield put(checkstateFailure(response?.data));
    }
  } catch (error) {
    yield put(checkstateFailure(error));
    showErrorAlert("!Oops something went wrong ");
  }
}
/**
 * Executes the countrySaga saga.
 *
 * @function countrySaga
 * @param {Object} action - Saga action payload.
 * @returns {Generator}
 */
export function* countrySaga(action) {
  let header = {
    Accept: 'application/json',
    contenttype: 'application/json',
  };
  try {
    let response = yield call(getApi, 'master/countries', header);
    if (response?.data?.success == true) {
      yield put(countrySuccess(response?.data));
    } else {
      yield put(countryFailure(response?.data));
    }
  } catch (error) {
    yield put(countryFailure(error));
    showErrorAlert("!Oops something went wrong ");
  }
}
/**
 * Executes the citySaga saga.
 *
 * @function citySaga
 * @param {Object} action - Saga action payload.
 * @returns {Generator}
 */
export function* citySaga(action) {
  let header = {
    Accept: 'application/json',
    contenttype: 'application/json',
  };
  try {
    let response = yield call(getApi, `master/cities?state_id=${action.payload}`, header);
    if (response?.data?.success == true) {
      yield put(citySuccess(response?.data));
    } else {
      yield put(cityFailure(response?.data));
    }
  } catch (error) {
    yield put(cityFailure(error));
    showErrorAlert("!Oops something went wrong ");
  }
}
/**
 * Executes the mobileLoginSaga saga.
 *
 * @function mobileLoginSaga
 * @param {Object} action - Saga action payload.
 * @returns {Generator}
 */
export function* mobileLoginSaga(action) {
  let header = {
    Accept: 'application/json',
    contenttype: 'application/json',
  };
  try {
    let response = yield call(postApi, 'user/signinOTP', action.payload, header);
    const apiData = response?.data || {};
    const nestedData = apiData?.data && typeof apiData.data === 'object' ? apiData.data : {};
    const normalizedData = { ...apiData, ...nestedData };
    const token = normalizedData?.token;
    const refreshToken = normalizedData?.refresh_token;
    if (normalizedData?.success == true) {
      const existingProfessionRaw = yield call(AsyncStorage.getItem, constants.PROFESSION);
      let updatedUser = normalizedData?.user;
      if (existingProfessionRaw && updatedUser) {
        try {
          const existingProfession = JSON.parse(existingProfessionRaw);
          if (existingProfession?.subscriptions && !updatedUser.subscriptions) {
            updatedUser = {
              ...updatedUser,
              subscriptions: existingProfession.subscriptions
            };
          }
        } catch (e) {
          console.log('Error parsing existing profession data:', e);
        }
      }
      yield call(AsyncStorage.setItem, constants.PROFESSION, JSON.stringify(updatedUser || normalizedData || {}));
      yield call(AsyncStorage.setItem, constants.AUTH_USER_DATA, JSON.stringify(normalizedData));
      yield put(loginsiginSuccess(normalizedData));
      yield put(tokenSuccess(token || null));
      if (token) {
        yield call(AsyncStorage.setItem, constants.TOKEN, token);
      } else {
        yield call(AsyncStorage.removeItem, constants.TOKEN);
      }
      if (refreshToken) {
        yield call(AsyncStorage.setItem, constants.REFRESH_TOKEN, refreshToken);
      } else {
        yield call(AsyncStorage.removeItem, constants.REFRESH_TOKEN);
      }
    } else if (normalizedData?.success == false) {
      yield put(loginsiginSuccess(normalizedData));
      yield put(tokenSuccess(token || null));
      if (token) {
        yield call(AsyncStorage.setItem, constants.TOKEN, token);
      } else {
        yield call(AsyncStorage.removeItem, constants.TOKEN);
      }
      if (refreshToken) {
        yield call(AsyncStorage.setItem, constants.REFRESH_TOKEN, refreshToken);
      } else {
        yield call(AsyncStorage.removeItem, constants.REFRESH_TOKEN);
      }
    } else {
      yield put(loginsiginFailure(normalizedData));
      showErrorAlert(normalizedData?.msg)
    }
  } catch (error) {
    yield put(loginsiginFailure(error));
    showErrorAlert("!Oops something went wrong ");
  }
}
/**
 * Executes the againmobileLoginSaga saga.
 *
 * @function againmobileLoginSaga
 * @param {Object} action - Saga action payload.
 * @returns {Generator}
 */
export function* againmobileLoginSaga(action) {
  let header = {
    Accept: 'application/json',
    contenttype: 'application/json',
  };
  try {
    let response = yield call(postApi, action.payload?.phone_otp ? 'user/signinOTP' : 'user/signinOTP', action.payload, header);
    const apiData = response?.data || {};
    const nestedData = apiData?.data && typeof apiData.data === 'object' ? apiData.data : {};
    const normalizedData = { ...apiData, ...nestedData };
    const token = normalizedData?.token;
    const refreshToken = normalizedData?.refresh_token;
    if (normalizedData?.success == true) {
      const existingProfessionRaw = yield call(AsyncStorage.getItem, constants.PROFESSION);
      let updatedUser = normalizedData?.user;
      if (existingProfessionRaw && updatedUser) {
        try {
          const existingProfession = JSON.parse(existingProfessionRaw);
          if (existingProfession?.subscriptions && !updatedUser.subscriptions) {
            updatedUser = {
              ...updatedUser,
              subscriptions: existingProfession.subscriptions
            };
          }
        } catch (e) {
          console.log('Error parsing existing profession data:', e);
        }
      }
      const userData = JSON.stringify(updatedUser || normalizedData || {});
      yield call(AsyncStorage.setItem, constants.PROFESSION, userData);
      yield call(AsyncStorage.setItem, constants.AUTH_USER_DATA, JSON.stringify(normalizedData));
      yield put(againloginsiginSuccess(normalizedData));
      yield put(tokenSuccess(token || null));
      if (token) {
        yield call(AsyncStorage.setItem, constants.TOKEN, token);
      } else {
        yield call(AsyncStorage.removeItem, constants.TOKEN);
      }
      if (refreshToken) {
        yield call(AsyncStorage.setItem, constants.REFRESH_TOKEN, refreshToken);
      } else {
        yield call(AsyncStorage.removeItem, constants.REFRESH_TOKEN);
      }
    } else if (normalizedData?.success == false) {
      yield put(againloginsiginSuccess(normalizedData));
      yield put(tokenSuccess(null));
      yield call(AsyncStorage.removeItem, constants.TOKEN);
      yield call(AsyncStorage.removeItem, constants.REFRESH_TOKEN);
    } else {
      yield put(againloginsiginFailure(normalizedData));
      showErrorAlert(normalizedData?.msg)
    }
  } catch (error) {
    yield put(againloginsiginFailure(error));
    showErrorAlert("!Oops something went wrong ");
  }
}
/**
 * Executes the stateLicsenseCardSaga saga.
 *
 * @function stateLicsenseCardSaga
 * @param {Object} action - Saga action payload.
 * @returns {Generator}
 */
export function* stateLicsenseCardSaga(action) {
  let items = yield select(getItem);
  let header = {
    Accept: 'application/json',
    contenttype: 'application/json',
    authorization: items.token || action?.payload?.token
  };
  try {
    let response = yield call(postApi, 'NpiLookup/search', action?.payload?.key ? action?.payload?.key : action?.payload, header);
    if (response?.data?.success == true) {
      yield put(chooseStatecardSuccess(response?.data));
      // showErrorAlert(response?.data?.msg);
    } else {
      yield put(chooseStatecardFailure(response?.data));
      // showErrorAlert("Your email or password is incorrect.");
    }
  } catch (error) {
    yield put(chooseStatecardFailure(error));
    showErrorAlert("!Oops something went wrong ");
    // showErrorAlert(error?.response?.data?.message);
  }
}
/**
 * Executes the InformationCitySaga saga.
 *
 * @function InformationCitySaga
 * @param {Object} action - Saga action payload.
 * @returns {Generator}
 */
export function* InformationCitySaga(action) {
  let header = {
    Accept: 'application/json',
    contenttype: 'application/json',
  };
  try {
    let response = yield call(getApi, `master/cities?state_id=${action.payload}`, header);
    if (response?.status == 200) {
      yield put(cityWiseSuccess(response?.data));
    } else {
      yield put(cityWiseFailure(response?.data));
    }
  } catch (error) {
    yield put(cityWiseFailure(error));
    showErrorAlert("!Oops something went wrong ");
  }
}
/**
 * Executes the LicesensureSaga saga.
 *
 * @function LicesensureSaga
 * @param {Object} action - Saga action payload.
 * @returns {Generator}
 */
export function* LicesensureSaga(action) {
  let header = {
    Accept: 'application/json',
    contenttype: 'application/json',
  };
  try {
    let response = yield call(getApi, `master/licensureStates?profession=${encodeURIComponent(action.payload)}`, header);
    if (response?.status == 200) {
      yield put(licesensSuccess(response?.data));
    } else {
      yield put(licesensFailure(response?.data));
    }
  } catch (error) {
    yield put(licesensFailure(error));
    showErrorAlert("!Oops something went wrong ");
  }
}
/**
 * Executes the stateLicsenseSaveSaga saga.
 *
 * @function stateLicsenseSaveSaga
 * @param {Object} action - Saga action payload.
 * @returns {Generator}
 */
export function* stateLicsenseSaveSaga(action) {
  let items = yield select(getItem);
  let header = {
    Accept: 'application/json',
    contenttype: 'application/json',
    authorization: items.token,
  };
  try {
    let response = yield call(postApi, 'NpiLookup/save', action.payload, header);
    if (response?.data?.success == true) {
      yield put(stateInformSaveSuccess(response?.data));
      // showErrorAlert(response?.data?.msg);
    } else {
      yield put(stateInformSaveFailure(response?.data));
      // showErrorAlert("Your email or password is incorrect.");
    }
  } catch (error) {
    yield put(stateInformSaveFailure(error));
    showErrorAlert("!Oops something went wrong ");
    // showErrorAlert(error?.response?.data?.message);
  }
}
/**
 * Executes the logoutSaga saga.
 *
 * @function logoutSaga
 * @param {Object} action - Saga action payload.
 * @returns {Generator}
 */
export function* logoutSaga() {
  try {
    yield call([TokenManager, TokenManager.endSession]);
    // yield call(AsyncStorage.removeItem, constants.CRED);
    yield call(AsyncStorage.removeItem, constants.VERIFYSTATEDATA);
    yield call(AsyncStorage.removeItem, constants.PROFESSION);
    yield call(AsyncStorage.removeItem, constants.EMAVER);
    yield call(AsyncStorage.removeItem, constants.MOBVER);
    yield call(AsyncStorage.removeItem, constants.WHOLEDATA);
    yield call(AsyncStorage.removeItem, constants.DASHBOARD_CACHE);
    yield call(AsyncStorage.removeItem, constants.PRODATA);
    yield call(AsyncStorage.removeItem, constants.EMAIL);
    yield call(AsyncStorage.removeItem, constants.PHONE);
    yield call(AsyncStorage.removeItem, constants.TOKEN);
    yield call(AsyncStorage.removeItem, constants.REFRESH_TOKEN);
    yield call(AsyncStorage.removeItem, 'PLAYERSESSION');
    yield call(AsyncStorage.removeItem, 'PrimeMembershipSkipped');
    yield call(AsyncStorage.removeItem, 'PrimeMembershipPromptPending');
    yield call(AsyncStorage.removeItem, 'SessionPrimeSkipped');
    yield call(AsyncStorage.removeItem, 'PrimeCardFlowComplete');
    yield call(AsyncStorage.removeItem, 'ExploreTrialClicked');
    yield call(AsyncStorage.removeItem, 'GUEST_VERIFICATION_COMPLETED');
    yield call(AsyncStorage.removeItem, 'GuestPrimeVerifyPending');
    yield call(AsyncStorage.removeItem, 'CheckMembershipForceNewProfession');
    yield call(AsyncStorage.removeItem, 'activeProfile');
    yield call(clearNonUsaFlowState);
    yield call(AsyncStorage.removeItem, NON_USA_PROFESSION_UPDATE_REQUIRED_KEY);
    yield call(AsyncStorage.removeItem, NON_USA_STATE_LICENSE_FLOW_COMPLETED_KEY);
    yield put(tokenSuccess(null));
    yield put(dashboardSuccess(null));
    yield put(dashMbSuccess(null));
    yield put(dashPerSuccess(null));
    yield put(mainprofileSuccess(null));
    yield put(stateDashboardSuccess(null));
    yield put(directloginSuccess(null));
    yield put(dircetloginSuccess(null));
    yield put(loginSuccess(null));
    yield put(logoutSuccess('logout'));
    showErrorAlert('Logged out Successfully');
  } catch (error) {
    yield put(logoutFailure(error));
    showErrorAlert('Error to logout');
  }
}
/**
 * Persists the email verification payload in AsyncStorage.
 *
 * @async
 * @param {Record<string, unknown> | string | null | undefined} data - Email verification payload.
 * @returns {Promise<void>}
 */
/**
 * Executes the emailVerf helper.
 *
 * @function emailVerf
 * @returns {Promise<unknown>}
 */
const emailVerf= async (data) => {
  try {
    if (data == undefined || data == null) {
      console.warn('Cannot store undefined/null in AsyncStorage');
      return; // Exit early
    }
    const jsonData = JSON.stringify(data);
    await AsyncStorage.setItem('EMAVER', jsonData);
    console.log('Data successfully saved.');
  } catch (error) {
    console.error('Error saving data:', error);
  }
};
/**
 * Persists the mobile verification payload in AsyncStorage.
 *
 * @async
 * @param {Record<string, unknown> | string | null | undefined} data - Mobile verification payload.
 * @returns {Promise<void>}
 */
/**
 * Executes the mobileVer helper.
 *
 * @function mobileVer
 * @returns {Promise<unknown>}
 */
const mobileVer= async (data) => {
  try {
    if (data == undefined || data == null) {
      console.warn('Cannot store undefined/null in AsyncStorage');
      return; // Exit early
    }
    const jsonData = JSON.stringify(data);
    await AsyncStorage.setItem('MOBVER', jsonData);
    console.log('Data successfully saved.');
  } catch (error) {
    console.error('Error saving data:', error);
  }
};
/**
 * Executes the verifyTokenSaga saga.
 *
 * @function verifyTokenSaga
 * @param {Object} action - Saga action payload.
 * @returns {Generator}
 */
export function* verifyTokenSaga(action) {
  let items = yield select(getItem);
  let header = {
    Accept: 'application/json',
    contenttype: 'application/json',
    authorization: items?.token || action?.payload?.token,
  };
  try {
    let response = yield call(postApi, 'user/verifyToken', action?.payload?.key ? action?.payload?.key : action?.payload, header);
    const resData = response?.data;
    const isSuccess = response?.status == 200 || resData?.success == true || resData?.success == 1 || resData?.success == "true";
    console.log('verifyTokenSaga response:====', response, isSuccess);

    if (isSuccess) {
      const user = resData?.user || resData?.data || resData;
      const verified = user?.is_verified ?? user?.email_verified;
      const phoneVerified = user?.phone_verified;

      emailVerf(verified ?? "0");
      mobileVer(phoneVerified ?? "0");
      storeVerifyStateData(user); // Ensure VERIFYSTATEDATA is also updated!

      yield put(verifySuccess(resData));
    } else {
      yield put(verifyFailure(resData));
    }
  } catch (error) {
    yield put(verifyFailure(error));
    showErrorAlert("!Oops something went wrong ");
    // showErrorAlert(error?.response?.data?.message);
  }
}
/**
 * Executes the PhoneOTPTokenSaga saga.
 *
 * @function PhoneOTPTokenSaga
 * @param {Object} action - Saga action payload.
 * @returns {Generator}
 */
export function* PhoneOTPTokenSaga(action) {
  let items = yield select(getItem);
  let header = {
    Accept: 'application/json',
    contenttype: 'application/json',
    authorization: items?.token,
  };
  try {
    let response = yield call(postApi, 'user/verifyToken', action.payload, header);
    if (response?.data?.success == true) {
      yield put(phoneotpTokenSuccess(response?.data));
      // showErrorAlert(response.data.message);
    } else {
      yield put(phoneotpTokenFailure(response.data));
      // showErrorAlert(response.data);
    }
  } catch (error) {
    yield put(phoneotpTokenFailure(error));
    showErrorAlert("!Oops something went wrong ");
    // showErrorAlert(error?.response?.data?.message);
  }
}

/**
 * Executes the userPrimeCheck saga.
 *
 * @function userPrimeCheck
 * @param {Object} action - Saga action payload.
 * @returns {Generator}
 */
export function* userPrimeCheck(action) {
  let items = yield select(getItem);
  let token = items?.token || (yield call(AsyncStorage.getItem, constants.TOKEN));
  let header = {
    Accept: 'application/json',
    contenttype: 'application/json',
    authorization: token,
  };
  try {
    let response = yield call(postApi, 'User/saveUserPrimeTrial', action.payload, header);
    if (response?.data?.success == true) {
      yield put(primeTrailSuccess(response?.data));
      try {
        yield put(mainprofileRequest({}));
        yield put(PrimeCheckRequest({}));
      } catch (e) {
        console.log('Error dispatching profile/prime check after trial activation', e);
      }
      try {
        const now = new Date();
        const end = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
        const storedProfession = yield call(AsyncStorage.getItem, constants.PROFESSION);
        if (storedProfession) {
          const parsed = JSON.parse(storedProfession);
          parsed.subscription_user = 'free';
          parsed.subscriptions = [{
            status: 'active',
            type: 'trial',
            start_date: now.toISOString().split('T')[0],
            end_date: end.toISOString().split('T')[0],
          }];
          yield call(AsyncStorage.setItem, constants.PROFESSION, JSON.stringify(parsed));
        }
        yield call(AsyncStorage.setItem, constants.GUEST_PRIME_USER, 'false');
      } catch (e) {
        console.log('Error updating PROFESSION storage on primeTrailSuccess', e);
      }
    } else {
      yield put(primeTrailFailure(response.data));
      // showErrorAlert(response.data);
    }
  } catch (error) {
    yield put(primeTrailFailure(error));
    showErrorAlert("!Oops something went wrong ");
    // showErrorAlert(error?.response?.data?.message);
  }
}

/**
 * Executes the staticSaga saga.
 *
 * @function staticSaga
 * @param {Object} action - Saga action payload.
 * @returns {Generator}
 */
export function* staticSaga(action) {
  let header = {
    Accept: 'application/json',
    contenttype: 'application/json',
  };
  try {
    if (action?.payload) {
      yield put(staticdataSuccess(action?.payload));
    } else {
      yield put(staticdataFailure(action?.payload));
    }
  } catch (error) {
    yield put(staticdataFailure(error));
    showErrorAlert("!Oops something went wrong ");
  }
}
/**
 * Executes the urlneedSaga saga.
 *
 * @function urlneedSaga
 * @param {Object} action - Saga action payload.
 * @returns {Generator}
 */
export function* urlneedSaga(action) {
  let header = {
    Accept: 'application/json',
    contenttype: 'application/json',
  };
  try {
    if (action?.payload) {
      yield put(urldataSuccess(action?.payload));
    } else {
      yield put(urldataFailure(action?.payload));
    }
  } catch (error) {
    yield put(urldataFailure(error));
    showErrorAlert("!Oops something went wrong ");
  }
}

// ─── Refresh Token Saga ────────────────────────────────────────────────────

/**
 * Executes the refreshTokenSaga saga.
 *
 * @function refreshTokenSaga
 * @param {Object} action - Saga action payload.
 * @returns {Generator}
 */
export function* refreshTokenSaga(action) {
  /**
   * ⚠️  Uses plain axios.post (NOT postApi / axiosInstance) so this call is
   *     completely outside the interceptor chain.
   *     If we used postApi here and verifyRefreshToken returned
   *     "Missing or Invalid Token", Interceptor B would try to refresh again,
   *     creating an infinite loop.
   */
  try {
    const newToken = yield call(doRefreshToken);
    if (newToken) {
      console.log('[refreshTokenSaga] ✅ Token refreshed successfully through shared TokenManager lock.');
    } else {
      yield put(refreshTokenFailure({ message: 'Refresh failed' }));
    }
  } catch (error) {
    console.error('[refreshTokenSaga] Network error:', error?.message || error);
    yield put(refreshTokenFailure({ message: error?.message || 'Refresh network error' }));
  }
}

function* persistAuthCodeSessionSaga(reply) {
  const user = reply?.user;
  const token = reply?.token;
  if (reply?.result !== 'signed_in' || !token || !user) return;
  if (user?.is_organizer === true || user?.is_organizer === 1 || user?.is_organizer === '1') {
    return;
  }

  const subscriptionUser = String(user?.subscription_user || '').trim().toLowerCase();
  const subscriptions = Array.isArray(user?.subscriptions) ? user.subscriptions : [];
  const isGuestPrimeUser = subscriptionUser === 'non-subscribed' && subscriptions.length === 0;

  yield call(AsyncStorage.setItem, constants.TOKEN, token);
  if (reply?.refresh_token) {
    yield call(AsyncStorage.setItem, constants.REFRESH_TOKEN, reply.refresh_token);
  }
  yield call(AsyncStorage.setItem, constants.PROFESSION, JSON.stringify(user));
  if (user?.email) {
    yield call(AsyncStorage.setItem, constants.EMAIL, String(user.email));
  }
  yield call(AsyncStorage.setItem, constants.AUTH_USER_DATA, JSON.stringify(reply));
  yield call(AsyncStorage.setItem, constants.VERIFYSTATEDATA, JSON.stringify(user));
  yield call(AsyncStorage.setItem, constants.GUEST_PRIME_USER, JSON.stringify(isGuestPrimeUser));
  yield call(AsyncStorage.setItem, constants.EMAVER, JSON.stringify(1));
  yield call(AsyncStorage.removeItem, 'GUEST_REGISTRATION_FLOW');
  yield call(AsyncStorage.removeItem, 'GUEST_PRIME_VERIFICATION_PENDING');
  yield call(AsyncStorage.removeItem, 'IS_GUEST_CONVERTED_USER');
  yield call(clearGuestSignupDraft);

  if (isNonUsaAccount(user)) {
    yield call(writeNonUsaFlowState, {
      userType: 'non_usa',
      isNonUsa: true,
      emailVerified: true,
      professionCompleted: true,
      signupCompleted: true,
      email: user?.email || '',
      profession: user?.profession || '',
      profession_type: user?.profession_type || '',
    });
  } else {
    try {
      yield call(clearNonUsaFlowState);
    } catch (_) {}
  }

  yield put(tokenSuccess(token));
  yield put(loginSuccess(reply));
  yield put(signupSuccess(reply));
}

function* resolveAuthCodeIpSaga() {
  let ipAddress = getPublicIP();
  if (!ipAddress) {
    try {
      yield call(getCountryAndDialCode, { forceRefresh: true });
      ipAddress = getPublicIP();
    } catch (_) {
      // Non-fatal fallback
    }
  }
  return ipAddress || '';
}

export function* authCodeSendSaga(action) {
  const ipAddress = yield call(resolveAuthCodeIpSaga);
  const header = {
    Accept: 'application/json',
    contenttype: 'application/json',
    IPADDRESS: ipAddress,
  };
  try {
    const response = yield call(postApi, 'auth-code/send', action.payload, header);
    const data = response?.data;
    if (typeof data?.result === 'string') {
      yield put(authCodeSendSuccess(data));
    } else {
      yield put(authCodeSendFailure(data || { msg: 'Something went wrong. Please try again.' }));
    }
  } catch (error) {
    const data = error?.response?.data;
    if (typeof data?.result === 'string') {
      yield put(authCodeSendSuccess(data));
    } else {
      yield put(authCodeSendFailure(data || { msg: error?.message || 'Something went wrong. Please try again.' }));
    }
  }
}

export function* authCodeVerifySaga(action) {
  const ipAddress = yield call(resolveAuthCodeIpSaga);
  const header = {
    Accept: 'application/json',
    contenttype: 'application/json',
    IPADDRESS: ipAddress,
  };
  try {
    const response = yield call(postApi, 'auth-code/verify', action.payload, header);
    const data = response?.data;
    if (typeof data?.result === 'string') {
      if (data.result === 'signed_in') {
        yield call(persistAuthCodeSessionSaga, data);
      }
      yield put(authCodeVerifySuccess(data));
    } else {
      yield put(authCodeVerifyFailure(data || { msg: 'Something went wrong. Please try again.' }));
    }
  } catch (error) {
    const data = error?.response?.data;
    if (typeof data?.result === 'string') {
      if (data.result === 'signed_in') {
        yield call(persistAuthCodeSessionSaga, data);
      }
      yield put(authCodeVerifySuccess(data));
    } else {
      yield put(authCodeVerifyFailure(data || { msg: error?.message || 'Something went wrong. Please try again.' }));
    }
  }
}

export function* authCodeSignupSaga(action) {
  const ipAddress = yield call(resolveAuthCodeIpSaga);
  const header = {
    Accept: 'application/json',
    contenttype: 'application/json',
    IPADDRESS: ipAddress,
    skipPhoneNormalization: true,
  };
  try {
    const response = yield call(postApi, 'auth-code/complete-signup', action.payload, header);
    const data = response?.data;
    if (typeof data?.result === 'string') {
      if (data.result === 'signed_in') {
        yield call(persistAuthCodeSessionSaga, data);
      }
      yield put(authCodeSignupSuccess(data));
    } else {
      yield put(authCodeSignupFailure(data || { msg: 'Something went wrong. Please try again.' }));
    }
  } catch (error) {
    const data = error?.response?.data;
    if (typeof data?.result === 'string') {
      if (data.result === 'signed_in') {
        yield call(persistAuthCodeSessionSaga, data);
      }
      yield put(authCodeSignupSuccess(data));
    } else {
      yield put(authCodeSignupFailure(data || { msg: error?.message || 'Something went wrong. Please try again.' }));
    }
  }
}

function* syncConfirmVerifiedStorageSaga(reply, verifiedPhone) {
  try {
    const patch = {
      ...(reply?.is_verified !== undefined ? { is_verified: reply.is_verified } : {}),
      ...(reply?.phone_verified !== undefined ? { phone_verified: reply.phone_verified } : {}),
      ...(verifiedPhone ? { phone: verifiedPhone } : {}),
    };

    const mergeStoredUser = (raw) => {
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object') return null;
      return JSON.stringify({ ...parsed, ...patch });
    };

    const [verifyRaw, profRaw, authRaw] = yield call(
      Promise.all.bind(Promise),
      [
        AsyncStorage.getItem(constants.VERIFYSTATEDATA),
        AsyncStorage.getItem(constants.PROFESSION),
        AsyncStorage.getItem(constants.AUTH_USER_DATA),
      ],
    );

    const nextVerify = mergeStoredUser(verifyRaw);
    if (nextVerify) yield call(AsyncStorage.setItem, constants.VERIFYSTATEDATA, nextVerify);

    const nextProf = mergeStoredUser(profRaw);
    if (nextProf) yield call(AsyncStorage.setItem, constants.PROFESSION, nextProf);

    if (authRaw) {
      const parsedAuth = JSON.parse(authRaw);
      if (parsedAuth && typeof parsedAuth === 'object' && parsedAuth.user) {
        parsedAuth.user = { ...parsedAuth.user, ...patch };
        yield call(AsyncStorage.setItem, constants.AUTH_USER_DATA, JSON.stringify(parsedAuth));
      }
    }

    if (reply?.phone_verified !== undefined) {
      yield call(mobileVer, reply.phone_verified);
    }
    if (reply?.is_verified !== undefined) {
      yield call(emailVerf, reply.is_verified);
    }
  } catch (_) {}
}

export function* authCodeConfirmSendSaga(action) {
  const items = yield select(getItem);
  const ipAddress = getPublicIP();
  const { token, ...body } = action?.payload || {};
  const authToken = token || items?.token || (yield call(AsyncStorage.getItem, constants.TOKEN));
  const header = {
    Accept: 'application/json',
    contenttype: 'application/json',
    IPADDRESS: ipAddress || '',
    skipPhoneNormalization: true,
    ...(authToken ? { authorization: authToken } : {}),
  };
  try {
    const response = yield call(postApi, 'auth-code/confirm/send', body, header);
    const data = response?.data;
    if (typeof data?.result === 'string') {
      yield put(authCodeConfirmSendSuccess(data));
    } else {
      yield put(authCodeConfirmSendFailure(data || { msg: 'Something went wrong. Please try again.' }));
    }
  } catch (error) {
    const data = error?.response?.data;
    if (typeof data?.result === 'string') {
      yield put(authCodeConfirmSendSuccess(data));
    } else {
      yield put(authCodeConfirmSendFailure(data || { msg: error?.message || 'Something went wrong. Please try again.' }));
    }
  }
}

export function* authCodeConfirmVerifySaga(action) {
  const items = yield select(getItem);
  const ipAddress = getPublicIP();
  const { token, ...body } = action?.payload || {};
  const authToken = token || items?.token || (yield call(AsyncStorage.getItem, constants.TOKEN));
  const header = {
    Accept: 'application/json',
    contenttype: 'application/json',
    IPADDRESS: ipAddress || '',
    skipPhoneNormalization: true,
    ...(authToken ? { authorization: authToken } : {}),
  };
  try {
    const response = yield call(postApi, 'auth-code/confirm/verify', body, header);
    const data = response?.data;
    if (typeof data?.result === 'string') {
      if (data.result === 'verified') {
        yield call(syncConfirmVerifiedStorageSaga, data, body?.phone);
      }
      yield put(
        authCodeConfirmVerifySuccess(
          data.result === 'verified' && body?.phone
            ? { ...data, verifiedPhone: body.phone }
            : data,
        ),
      );
    } else {
      yield put(authCodeConfirmVerifyFailure(data || { msg: 'Something went wrong. Please try again.' }));
    }
  } catch (error) {
    const data = error?.response?.data;
    if (typeof data?.result === 'string') {
      if (data.result === 'verified') {
        yield call(syncConfirmVerifiedStorageSaga, data, body?.phone);
      }
      yield put(
        authCodeConfirmVerifySuccess(
          data.result === 'verified' && body?.phone
            ? { ...data, verifiedPhone: body.phone }
            : data,
        ),
      );
    } else {
      yield put(authCodeConfirmVerifyFailure(data || { msg: error?.message || 'Something went wrong. Please try again.' }));
    }
  }
}

/**
 * Watch function array.
 * @returns {Array}
 */
const watchFunction = [
  (function* () {
    yield takeLatest('Auth/signupRequest', signupSaga);
  })(),
  (function* () {
    yield takeLatest('Auth/forgotRequest', forgotSaga);
  })(),
  (function* () {
    yield takeLatest('Auth/resetRequest', resetPassSaga);
  })(),
  (function* () {
    yield takeLatest('Auth/emailexistRequest', existEmailSaga);
  })(),
  (function* () {
    yield takeLatest('Auth/verifyemailRequest', verifyEmalOTPSaga);
  })(),
  (function* () {
    yield takeLatest('Auth/resendemailotpRequest', resendEmalOTPSaga);
  })(),
  (function* () {
    yield takeLatest('Auth/verifymobileRequest', verifyMobileOTPSaga);
  })(),
  (function* () {
    yield takeLatest('Auth/resendmobileotpRequest', resendMobileOTPSaga);
  })(),
  (function* () {
    yield takeLatest('Auth/loginRequest', login_Saga);
  })(),
  (function* () {
    yield takeLatest('Auth/tokenRequest', gettokenSaga);
  })(),
  (function* () {
    yield takeLatest('Auth/headerRequest', fetchBasicAuthTokenSaga);
  })(),
  (function* () {
    yield takeLatest('Auth/professionRequest', ProfessionSaga);
  })(),
  (function* () {
    yield takeLatest('Auth/specializationRequest', SpeciallizedSaga);
  })(),
  (function* () {
    yield takeLatest('Auth/stateRequest', ParticingStateSaga);
  })(),
  (function* () {
    yield takeLatest('Auth/checkstateRequest', CheckLicStateSaga);
  })(),
  (function* () {
    yield takeLatest('Auth/countryRequest', countrySaga);
  })(),
  (function* () {
    yield takeLatest('Auth/cityRequest', citySaga);
  })(),
  (function* () {
    yield takeLatest('Auth/changeemailRequest', changeEmailSaga);
  })(),
  (function* () {
    yield takeLatest('Auth/changephoneRequest', chnageMobilenoSaga);
  })(),
  (function* () {
    yield takeLatest('Auth/loginsiginRequest', mobileLoginSaga);
  })(),
  (function* () {
    yield takeLatest('Auth/againloginsiginRequest', againmobileLoginSaga);
  })(),
  (function* () {
    yield takeLatest('Auth/chooseStatecardRequest', stateLicsenseCardSaga);
  })(),
  (function* () {
    yield takeLatest('Auth/cityWiseRequest', InformationCitySaga);
  })(),
  (function* () {
    yield takeLatest('Auth/licesensRequest', LicesensureSaga);
  })(),
  (function* () {
    yield takeLatest('Auth/stateInformSaveRequest', stateLicsenseSaveSaga);
  })(),
  (function* () {
    yield takeLatest('Auth/logoutRequest', logoutSaga);
  })(),
  (function* () {
    yield takeLatest('Auth/verifyRequest', verifyTokenSaga);
  })(),
  (function* () {
    yield takeLatest('Auth/phoneotpTokenRequest', PhoneOTPTokenSaga);
  })(),
  (function* () {
    yield takeLatest('Auth/staticdataRequest', staticSaga);
  })(),
  (function* () {
    yield takeLatest('Auth/urldataRequest', urlneedSaga);
  })(),
  (function* () {
    yield takeLatest('Auth/allreducerRequest', allreducerFalse);
  })(),
  (function* () {
    yield takeLatest('Auth/primeTrailRequest', userPrimeCheck);
  })(),
  (function* () {
    yield takeLatest('Auth/refreshTokenRequest', refreshTokenSaga);
  })(),
  (function* () {
    yield takeLatest('Auth/directloginRequest', directlogin_Saga);
  })(),
  (function* () {
    yield takeLatest('Auth/dircetloginRequest', directlogin_Saga);
  })(),
  (function* () {
    yield takeLatest('Auth/authCodeSendRequest', authCodeSendSaga);
  })(),
  (function* () {
    yield takeLatest('Auth/authCodeVerifyRequest', authCodeVerifySaga);
  })(),
  (function* () {
    yield takeLatest('Auth/authCodeSignupRequest', authCodeSignupSaga);
  })(),
  (function* () {
    yield takeLatest('Auth/authCodeConfirmSendRequest', authCodeConfirmSendSaga);
  })(),
  (function* () {
    yield takeLatest('Auth/authCodeConfirmVerifyRequest', authCodeConfirmVerifySaga);
  })()
];

/**
 * Auth saga default export.
 *
 * @returns {Array<Function>} Saga watcher effects.
 */
export default watchFunction;
