/**
 * Main screen module. Renders a React Native screen or a screen-scoped support component. Exported members: GUEST_REGISTRATION_FLOW_KEY, GUEST_PRIME_VERIFICATION_PENDING_KEY, PRIME_MEMBERSHIP_SKIPPED_KEY, CHECK_MEMBERSHIP_FORCE_NEW_PROFESSION_KEY, SUPPRESS_GUEST_HOME_PROMPTS_ONCE_KEY, PRIME_CARD_TEST_COUNTRY_CODE, normalizeProfessionHandle, findMatchedProfessionHandle, buildProfessionLabel, getCountryFromIP, isUsaBasedUser, parseStoredJson, requiresVerification, Main, loadExploreTrialClicked, resetState, onBackPress, renderMainAddLicenseCard, token_handle_vault, loadProfile, fetchCountry, loadForcedProfessionView, openGuestVerificationAlert, requestGuestVerificationCheck, setGuestPrimeVerificationPending, handleGuestPrimeSkip, handleGuestPrimeExploreTrial, handleGuestPrimeMembership, loadGuestVerifyModal, setFreeTrail, setDaysleft, closeGuestVerifyModal, proceedGuestVerification, handleGuestVerifyAccount.
 */

import { View, Text, TouchableOpacity, ScrollView, Platform, KeyboardAvoidingView, Image, BackHandler, ActivityIndicator, Pressable } from 'react-native'
import React, { useContext, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import Colorpath from '../../Themes/Colorpath'
import Fonts from '../../Themes/Fonts'
import normalize from '../../Utils/Helpers/Dimen';
import MyStatusBar from '../../Utils/MyStatusBar';
import StateLicense from '../../Components/StateLicense';
import { useDispatch, useSelector } from 'react-redux';
import { CommonActions, useIsFocused } from '@react-navigation/native';
import showErrorAlert from '../../Utils/Helpers/Toast';
import connectionrequest from '../../Utils/Helpers/NetInfo';
import Imagepath from '../../Themes/Imagepath';
import { AppContext } from '../GlobalSupport/AppContext';
import HandleTextInput from './HandleTextInput';
import PrimeCard from '../../Components/PrimeCard';
import { PrimeCheckRequest } from '../../Redux/Reducers/WebcastReducer';
import { mainprofileRequest, dashPerRequest, dashMbRequest, dashboardRequest, stateMandatoryRequest } from '../../Redux/Reducers/DashboardReducer';
import { stateLicenseListRequest } from '../../Redux/Reducers/ProfileReducer';
import { chooseStatecardRequest, licesensRequest, verifyRequest, primeTrailRequest } from '../../Redux/Reducers/AuthReducer';
import AsyncStorage from '@react-native-async-storage/async-storage';
import constants from '../../Utils/Helpers/constants';
import Snackbar from 'react-native-snackbar';
import NewProfession from '../../Components/NewProfession';
import NonPhysicianCat from '../../Components/NonPhysicianCat';
import NetInfo from '@react-native-community/netinfo';
import { Freeze } from "react-freeze";
import { enableFreeze } from "react-native-screens";
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context'
import DashboardMainShimmer from '../../Components/DashboardMainShimmer';
import Modal from 'react-native-modal';
import { getPublicIP, getCountryAndDialCode } from '../../Utils/Helpers/IPServer';
import { isNonUsaAccount, readNonUsaFlowState, readNonUsaPermanentFlags, writeNonUsaFlowState, clearNonUsaFlowState, isUsaCountryCode } from '../../Utils/Helpers/nonUsaFlow';
import { isPrimeSubscriptionActive, isPrimeSubscriptionMissing, filterValidLicensures, hasUsaPrimeProfile } from '../../Utils/Helpers/primeSubscription';

/**
 * Reusable normalizeProfessionHandle component.
 * 
 * @component
 * @param {Object} props - The component props.
 * @returns {JSX.Element}
 */

const GUEST_REGISTRATION_FLOW_KEY = 'GUEST_REGISTRATION_FLOW';
/**
 * Guest prime verification pending key constant.
 * @returns {string}
 */
const GUEST_PRIME_VERIFICATION_PENDING_KEY = 'GUEST_PRIME_VERIFICATION_PENDING';
/**
 * Prime membership skipped key constant.
 * @returns {string}
 */
const PRIME_MEMBERSHIP_SKIPPED_KEY = 'PrimeMembershipSkipped';
/**
 * Prime membership modal shown key constant.
 * @returns {string}
 */
const PRIME_MEMBERSHIP_MODAL_SHOWN_KEY = 'PrimeMembershipModalShown';
/**
 * Prime membership prompt pending key constant.
 * @returns {string}
 */
const PRIME_MEMBERSHIP_PROMPT_PENDING_KEY = 'PrimeMembershipPromptPending';
/**
 * Check membership force new profession key constant.
 * @returns {string}
 */
const CHECK_MEMBERSHIP_FORCE_NEW_PROFESSION_KEY = 'CHECK_MEMBERSHIP_FORCE_NEW_PROFESSION';
/**
 * Suppress guest home prompts once key constant.
 * @returns {string}
 */
const SUPPRESS_GUEST_HOME_PROMPTS_ONCE_KEY = 'SUPPRESS_GUEST_HOME_PROMPTS_ONCE';
/**
 * Prime card test country code constant.
 * @returns {string}
 */
const PRIME_CARD_TEST_COUNTRY_CODE = '';
/**
 * Guest verification completed key constant.
 * @returns {string}
 */
const GUEST_VERIFICATION_COMPLETED_KEY = 'GUEST_VERIFICATION_COMPLETED';
const HOME_HYDRATION_TIMEOUT_MS = 8000;

/**
 * Normalizes profession handle.
 * @param {*} professionHandle - Input value.
 * @returns {*}
 */
const normalizeProfessionHandle = (professionHandle) =>
  String(professionHandle || '')
    .toLowerCase()
    .replace(/\s+/g, '')
    .trim();

/**
 * Find matched profession handle utility.
 * @param {*} candidates - Input value.
 * @param {*} supportedHandles - Input value.
 * @returns {string}
 */
const findMatchedProfessionHandle = (candidates, supportedHandles) => {
  for (const candidate of candidates) {
    const normalizedCandidate = normalizeProfessionHandle(candidate);
    if (!normalizedCandidate) continue;

    for (const handle of supportedHandles) {
      if (normalizedCandidate === handle || normalizedCandidate.includes(handle)) {
        return handle;
      }
    }
  }

  return '';
};

/**
 * Build profession label utility.
 * @param {*} profession - Input value.
 * @param {*} professionType - Input value.
 * @returns {string}
 */
const buildProfessionLabel = (profession, professionType) => {
  const cleanProfession = String(profession || '').trim();
  const cleanProfessionType = String(professionType || '').trim();

  if (!cleanProfession || !cleanProfessionType) {
    return '';
  }

  return `${cleanProfession} - ${cleanProfessionType}`;
};

/**
 * Returns country from ip.
 *
 * @async
 * @param {*} ip - Input value.
 * @returns {Promise<*>}
 */
const getCountryFromIP = async (ip) => {
  try {
    const geo = await getCountryAndDialCode();
    if (geo && geo.country) {
      return String(geo.country).trim().toUpperCase();
    }
  } catch (e) {
    console.log('Main guest geo lookup failed:', e);
  }
  try {
    const url = ip ? `https://ipinfo.io/${ip}/json` : 'https://ipinfo.io/json';
    const res = await fetch(url);
    const text = await res.text();
    if (!text.startsWith('<')) {
      const data = JSON.parse(text);
      if (data?.country) return String(data.country).trim().toUpperCase();
    }
  } catch (e) {
    console.log('Main guest geo lookup fallback failed:', e);
  }
  try {
    const res = await fetch('https://freeipapi.com/api/json');
    const data = await res.json();
    if (data?.countryCode) return String(data.countryCode).trim().toUpperCase();
  } catch (e) { }
  return 'unknown';
};

/**
 * Determines whether usa based user is true.
 * @param {*} user - Input value.
 * @param {string} ipCountryCode - Input value.
 * @returns {*}
 */
const isUsaBasedUser = (user, ipCountryCode = '') => {
  const countryId = String(
    user?.country_id ||
    user?.billing_address?.country_id ||
    user?.user_billing_address?.country_id ||
    user?.user_address?.country_id ||
    ''
  ).trim();
  const countryName = String(
    user?.country_name ||
    user?.billing_address?.country_name ||
    user?.user_billing_address?.country_name ||
    user?.user_address?.country_name ||
    ''
  ).trim().toLowerCase();
  const usaUser = String(user?.usa_user || '').trim().toLowerCase();
  const ipCountry = String(user?.ip_country || user?.country_code || '').trim().toLowerCase();
  const callingCode = String(user?.callingCode || user?.countryCode || '').trim();
  const normalizedResolvedIpCountry = String(ipCountryCode || '').trim().toLowerCase();

  if (countryId && countryId !== '1' && countryId !== '233' && countryId !== '0') {
    return false;
  }
  if (countryName && !countryName.includes('usa') && !countryName.includes('united states') && !countryName.includes('us')) {
    return false;
  }

  return (
    usaUser === '1' ||
    usaUser === 'true' ||
    countryId === '1' ||
    countryName.includes('usa') ||
    countryName.includes('united states') ||
    callingCode === '+1' ||
    normalizedResolvedIpCountry === 'us' ||
    normalizedResolvedIpCountry === 'usa' ||
    ipCountry === 'us' ||
    ipCountry === 'usa'
  );
};

/**
 * Parses stored json.
 * @param {*} value - Input value.
 * @returns {void}
 */
const parseStoredJson = (value) => {
  if (!value) return null;
  try {
    return JSON.parse(value);
  } catch (error) {
    return null;
  }
};

/**
 * Checks whether user email is verified across available user sources.
 * @param {*} user
 * @param {*} verifyResponse
 * @param {*} verifyData
 * @returns {boolean}
 */
const checkUserEmailVerified = (user, verifyResponse = null, verifyData = null) => {
  const primarySource = verifyResponse || {};
  const secondarySource = user || {};
  const tertiarySource = verifyData || {};

  return [
    primarySource?.is_verified,
    primarySource?.email_verified,
    primarySource?.user?.is_verified,
    primarySource?.user?.email_verified,
    secondarySource?.is_verified,
    secondarySource?.email_verified,
    secondarySource?.user?.is_verified,
    secondarySource?.user?.email_verified,
    tertiarySource?.is_verified,
    tertiarySource?.email_verified,
    tertiarySource?.user?.is_verified,
    tertiarySource?.user?.email_verified,
  ].some(val => String(val) === '1' || val === true || val === 1);
};

/**
 * Checks whether user phone is verified across available user sources.
 * @param {*} user
 * @param {*} verifyResponse
 * @param {*} verifyData
 * @returns {boolean}
 */
const checkUserPhoneVerified = (user, verifyResponse = null, verifyData = null) => {
  const primarySource = verifyResponse || {};
  const secondarySource = user || {};
  const tertiarySource = verifyData || {};

  return [
    primarySource?.phone_verified,
    primarySource?.user?.phone_verified,
    secondarySource?.phone_verified,
    secondarySource?.user?.phone_verified,
    tertiarySource?.phone_verified,
    tertiarySource?.user?.phone_verified,
  ].some(val => String(val) === '1' || val === true || val === 1);
};

/**
 * Extracts phone value from user sources.
 * @param {*} user
 * @param {*} verifyResponse
 * @param {*} verifyData
 * @returns {string}
 */
const extractUserPhoneValue = (user, verifyResponse = null, verifyData = null) => {
  const sources = [
    verifyResponse?.user,
    verifyResponse,
    user?.user,
    user,
    verifyData?.user,
    verifyData,
  ];
  for (const src of sources) {
    const val = src?.phone || src?.mobile || src?.phone_number;
    if (val && String(val).trim() !== '' && String(val).trim() !== 'null' && String(val).trim() !== 'undefined') {
      return String(val).trim();
    }
  }
  return '';
};

/**
 * Requires verification utility.
 * @param {*} user - Input value.
 * @param {boolean} isNonUsa - Input value.
 * @param {*} verifyResponse - Input value.
 * @param {*} verifyData - Input value.
 * @returns {*}
 */
const requiresVerification = (user, isNonUsa = false, verifyResponse = null, verifyData = null) => {
  if (!user) return false;
  const primarySource = verifyResponse || {};
  const secondarySource = user || {};
  const tertiarySource = verifyData || {};

  const isEmailVerified = [
    primarySource?.is_verified,
    primarySource?.email_verified,
    primarySource?.user?.is_verified,
    primarySource?.user?.email_verified,
    secondarySource?.is_verified,
    secondarySource?.email_verified,
    secondarySource?.user?.is_verified,
    secondarySource?.user?.email_verified,
    tertiarySource?.is_verified,
    tertiarySource?.email_verified,
    tertiarySource?.user?.is_verified,
    tertiarySource?.user?.email_verified,
  ].some(val => String(val) === '1' || val === true || val === 1);

  const isPhoneVerified = [
    primarySource?.phone_verified,
    primarySource?.user?.phone_verified,
    secondarySource?.phone_verified,
    secondarySource?.user?.phone_verified,
    tertiarySource?.phone_verified,
    tertiarySource?.user?.phone_verified,
  ].some(val => String(val) === '1' || val === true || val === 1);

  return isNonUsa ? !isEmailVerified : (!isEmailVerified || !isPhoneVerified);
};
/**
 * Main component.
 * @param {*} props - Input value.
 * @returns {JSX.Element}
 */
const Main = (props) => {
  const insets = useSafeAreaInsets();
  const {
    takestate,
    addit,
    setTakestate,
    setAddit,
    fulldashbaord,
    setFulldashbaord,
    stateCount,
    setStateCount,
    gtprof,
    totalcard,
    setTotalCred,
    stateid,
    setStateid,
    renewal,
    setRenewal,
    setPushnew,
    pushnew,
    pendingCount,
    completedCount,
    setGtprof,
    primeCardSessionSkipped,
    setPrimeCardSessionSkipped
  } = useContext(AppContext);
  const isFocus = useIsFocused();
  const dashboardScrollRef = useRef(null);
  const [focusedInput, setFocusedInput] = useState(null);
  const [linearText, setLinearText] = useState(true);
  const [showLine, setShowLine] = useState(false);
  const DashboardReducer = useSelector(state => state.DashboardReducer);
  const WebcastReducer = useSelector(state => state.WebcastReducer);
  const AuthReducer = useSelector(state => state.AuthReducer);
  const ProfileReducer = useSelector(state => state.ProfileReducer);
  const [cmecourse, setCmecourse] = useState(false);
  const [finalShow, setFinalShow] = useState(null);
  const [visible, setVisible] = useState(false);
  const [fetcheddt, setFetchdt] = useState(null);
  const [linedty, setLinedty] = useState();
  const [enables, setEnables] = useState(false);
  const [primeadd, setPrimeadd] = useState(false);
  const [primeCardReady, setPrimeCardReady] = useState(false);
  const [finalverifyvaultmain, setFinalverifyvaultmain] = useState(null);
  const [finalProfessionmain, setFinalProfessionmain] = useState(null);
  const [isAsyncStorageLoaded, setIsAsyncStorageLoaded] = useState(false);
  const [homeHydrationTimedOut, setHomeHydrationTimedOut] = useState(false);
  const [hasRenderedDashboard, setHasRenderedDashboard] = useState(false);
  // freeTrail and daysleft state variables are replaced with synchronous memoized values below
  const [guestVerifyModalVisible, setGuestVerifyModalVisible] = useState(false);
  const [isSkippedFlow, setIsSkippedFlow] = useState(false);
  const [guestVerifyData, setGuestVerifyData] = useState(null);
  const [guestVerifyLoading, setGuestVerifyLoading] = useState(false);
  const [pendingGuestVerifyPayload, setPendingGuestVerifyPayload] = useState(null);
  const [forceNewProfession, setForceNewProfession] = useState(false);
  const [nonUsaFlowState, setNonUsaFlowState] = useState(null);
  const [nonUsaPermanentFlags, setNonUsaPermanentFlags] = useState({
    professionUpdateRequired: false,
    stateLicenseFlowCompleted: false,
  });
  const [currentProfile, setCurrentProfile] = useState(null);
  const [isGuestPrimeUser, setIsGuestPrimeUser] = useState(false);
  const [isGuestPrimeReady, setIsGuestPrimeReady] = useState(false);
  const [hasAllProfTake, setHasAllProfTake] = useState(false);
  const [hasEnables, setHasEnables] = useState(false);
  const [exploreTrialClicked, setExploreTrialClicked] = useState(false);
  useEffect(() => {
    /**
* Load explore trial clicked utility.
*
* @async
* @returns {Promise<*>}
*/
    const loadExploreTrialClicked = async () => {
      try {
        const val = await AsyncStorage.getItem('ExploreTrialClicked');
        setExploreTrialClicked(val === 'true');
      } catch (error) {
        console.log('loadExploreTrialClicked error', error);
      }
    };
    if (isFocus) {
      loadExploreTrialClicked();
    }
  }, [isFocus]);

  // Bound the initial skeleton wait even if storage or the profile request stalls.
  useEffect(() => {
    if (!isFocus) {
      return undefined;
    }

    const timeout = setTimeout(() => {
      setHomeHydrationTimedOut(true);
    }, HOME_HYDRATION_TIMEOUT_MS);

    return () => clearTimeout(timeout);
  }, [isFocus]);
  const endDateStringMain =
    WebcastReducer?.PrimePaymentResponse?.auto_renew_date ||
    WebcastReducer?.PrimeCheckResponse?.subscription?.end_date ||
    DashboardReducer?.mainprofileResponse?.subscriptions?.[0]?.end_date ||
    AuthReducer?.primeTrailResponse?.subscription?.end_date ||
    AuthReducer?.primeTrailResponse?.data?.subscription?.end_date ||
    AuthReducer?.primeTrailResponse?.end_date ||
    AuthReducer?.loginResponse?.user?.subscriptions?.[0]?.end_date || AuthReducer?.againloginsiginResponse?.user?.subscriptions?.[0]?.end_date || AuthReducer?.loginsiginResponse?.user?.subscriptions?.[0]?.end_date ||
    finalProfessionmain?.subscriptions?.[0]?.end_date;
  const startDateStringMain =
    WebcastReducer?.PrimePaymentResponse?.prime_start_date ||
    WebcastReducer?.PrimeCheckResponse?.subscription?.start_date ||
    DashboardReducer?.mainprofileResponse?.subscriptions?.[0]?.start_date ||
    AuthReducer?.loginResponse?.user?.subscriptions?.[0]?.start_date || AuthReducer?.againloginsiginResponse?.user?.subscriptions?.[0]?.start_date || AuthReducer?.loginsiginResponse?.user?.subscriptions?.[0]?.start_date ||
    finalProfessionmain?.subscriptions?.[0]?.start_date;
  const isSubscriptionExpiredSync = useMemo(() => {
    if (!endDateStringMain) return false;
    try {
      const endDate = new Date(endDateStringMain);
      const startDate = startDateStringMain ? new Date(startDateStringMain) : null;
      const currentDate = new Date();
      const normalizedEndDate = new Date(endDate.setHours(0, 0, 0, 0));
      const normalizedStartDate = startDate ? new Date(startDate.setHours(0, 0, 0, 0)) : null;
      const normalizedCurrentDate = new Date(currentDate.setHours(0, 0, 0, 0));
      return normalizedCurrentDate >= normalizedEndDate && (!normalizedStartDate || normalizedCurrentDate >= normalizedStartDate);
    } catch (e) {
      return false;
    }
  }, [endDateStringMain, startDateStringMain]);
  const subscription = WebcastReducer?.PrimeCheckResponse?.subscription;
  const isPrimePaymentSuccess =
    WebcastReducer?.PrimePaymentResponse?.msg === 'You are now enrolled for subscription successfully.';
  const subscriptionSources = [
    DashboardReducer?.mainprofileResponse,
    AuthReducer?.dircetloginResponse?.user || AuthReducer?.dircetloginResponse,
    AuthReducer?.directloginResponse?.user || AuthReducer?.directloginResponse,
    AuthReducer?.loginResponse?.user,
    AuthReducer?.againloginsiginResponse?.user,
    AuthReducer?.loginsiginResponse?.user,
    finalProfessionmain,
    finalverifyvaultmain,
  ];
  const hasSubscriptionRecord = Boolean(
    subscription && typeof subscription === 'object'
  ) || subscriptionSources.some(source =>
    Array.isArray(source?.subscriptions) && source.subscriptions.length > 0
  );
  const hasSubscribedStatus = subscriptionSources.some(source => {
    const subUser = String(source?.subscription_user || '').trim().toLowerCase();
    return ['subscribed', 'premium'].includes(subUser) ||
      [true, 1, '1'].includes(source?.is_prime) ||
      [true, 1, '1'].includes(source?.is_prime_user);
  });
  const hasTrialOrNonSubscribedStatus = subscriptionSources.some(source =>
    ['free', 'non-subscribed'].includes(
      String(source?.subscription_user || '').trim().toLowerCase()
    )
  );
  const hasActiveTrialStatus =
    AuthReducer?.status === 'Auth/primeTrailSuccess' ||
    subscriptionSources.some(source =>
      String(source?.subscription_user || '').trim().toLowerCase() === 'free'
    );
  const hasActivePrimeMembership = Boolean(
    isPrimePaymentSuccess ||
    (!isSubscriptionExpiredSync && (
      isPrimeSubscriptionActive(WebcastReducer?.PrimeCheckResponse) ||
      hasActiveTrialStatus ||
      hasSubscribedStatus ||
      (hasSubscriptionRecord && !hasTrialOrNonSubscribedStatus)
    ))
  );
  const isPrimeMembershipResolved = Object.keys(WebcastReducer?.PrimeCheckResponse || {}).length > 0;
  useEffect(() => {
    let mounted = true;
    if (isFocus) {
      readNonUsaFlowState().then(state => {
        if (mounted) {
          setNonUsaFlowState(state);
        }
      });
      readNonUsaPermanentFlags().then(flags => {
        if (mounted) {
          setNonUsaPermanentFlags(flags);
        }
      });
    }
    return () => {
      mounted = false;
    };
  }, [isFocus]);

  const [showGuestPrimePrompt, setShowGuestPrimePrompt] = useState(false);
  const [resolvedIpCountryCode, setResolvedIpCountryCode] = useState(PRIME_CARD_TEST_COUNTRY_CODE);
  const [guestVerifyCheckRequested, setGuestVerifyCheckRequested] = useState(false);
  const guestVerifyNavigationRef = useRef(false);
  const guestVerifyRequestStartedRef = useRef(false);
  const guestVerificationRefreshRef = useRef(false);
  const guestVerificationResponseRef = useRef(AuthReducer?.verifyResponse);
  const dispatch = useDispatch();
  const [nettruedr, setNettruedr] = useState("");
  const [isDrawerVisible, setIsDrawerVisible] = useState(false);
  const primePromptVisibleRef = useRef(false);
  const primeCardDelayRef = useRef(null);
  const primeStripAutoLaunchRef = useRef(false);
  const lastProfileUpdatedRef = useRef(0);
  const lastCheckoutEventTimeRef = useRef(0);

  useEffect(() => {
    const emitter = require('react-native').DeviceEventEmitter;
    const sub = emitter.addListener('ACTIVE_PROFILE_CHANGED', (payload) => {
      lastProfileUpdatedRef.current = Date.now();
      lastLicenseProfRef.current = null;

      readNonUsaPermanentFlags().then(flags => {
        setNonUsaPermanentFlags(flags);
      });

      if (payload && typeof payload === 'object') {
        if (payload.isNowUSA === false) {
          setNonUsaFlowState({ userType: 'non_usa', isNonUsa: true });
          setFulldashbaord([]);
          setPrimeadd(false);
          setHasEnables(false);
          setShowGuestPrimePrompt(false);
        } else if (payload.isNowUSA === true) {
          setNonUsaFlowState(null);
        }
        if (payload.professionChanged) {
          setFinalProfessionmain(prev => ({
            ...(prev || {}),
            profession: payload.profession,
            profession_type: payload.profession_type,
            designation: payload.profession_type,
            specialities: payload.specialities,
          }));
        }
        if (payload.source === 'PROFILE_UPDATED') {
          return;
        }
      }

      readNonUsaFlowState().then(state => {
        setNonUsaFlowState(state);
        if (state?.isNonUsa) {
          setFulldashbaord([]);
          setPrimeadd(false);
          setHasEnables(false);
          setShowGuestPrimePrompt(false);
        }
      });
      connectionrequest()
        .then(() => {
          dispatch(PrimeCheckRequest({}));
          dispatch(mainprofileRequest({}));
          dispatch(dashPerRequest({}));
          dispatch(dashMbRequest({}));
          dispatch(dashboardRequest({}));
          dispatch(stateMandatoryRequest({}));
          dispatch(stateLicenseListRequest({}));
          dispatch(chooseStatecardRequest({}));
        })
        .catch(() => {});
    });
    return () => sub.remove();
  }, [dispatch, setFulldashbaord]);

  useEffect(() => {
    if (!isFocus) {
      guestVerificationRefreshRef.current = false;
    }
  }, [isFocus]);

  const isAccreditationUser =
    AuthReducer?.dircetloginResponse?.accreditation_user === true ||
    AuthReducer?.directloginResponse?.accreditation_user === true ||
    AuthReducer?.dircetloginResponse?.accreditation_user === 'true' ||
    AuthReducer?.directloginResponse?.accreditation_user === 'true' ||
    AuthReducer?.dircetloginResponse?.user?.accreditation_user === true ||
    AuthReducer?.directloginResponse?.user?.accreditation_user === true ||
    AuthReducer?.dircetloginResponse?.user?.accreditation_user === 'true' ||
    AuthReducer?.directloginResponse?.user?.accreditation_user === 'true';

  const mainProfileUserAddr = DashboardReducer?.mainprofileResponse?.user_address;
  const directUserAddr = AuthReducer?.dircetloginResponse?.user?.user_address || AuthReducer?.dircetloginResponse?.user_address || AuthReducer?.directloginResponse?.user?.user_address || AuthReducer?.directloginResponse?.user_address;

  const hasMainProfileAddrCountry = Boolean(
    mainProfileUserAddr?.country_code ||
    mainProfileUserAddr?.country_name ||
    mainProfileUserAddr?.country ||
    mainProfileUserAddr?.country_id
  );
  const resolvedAddrForUsa = hasMainProfileAddrCountry ? mainProfileUserAddr : directUserAddr;
  const resolvedAddrCountryName = String(resolvedAddrForUsa?.country_name || resolvedAddrForUsa?.country || '').trim().toUpperCase();
  const resolvedAddrCountryCode = String(resolvedAddrForUsa?.country_code || '').trim().toUpperCase();
  const resolvedAddrCountryId = String(resolvedAddrForUsa?.country_id || '').trim();

  const isAddressUsa = Boolean(
    resolvedAddrForUsa && (
      isUsaCountryCode(resolvedAddrCountryCode) ||
      isUsaCountryCode(resolvedAddrCountryName) ||
      resolvedAddrCountryId === '1' ||
      resolvedAddrCountryId === '233'
    )
  );
  // Once live mainprofile has an explicit non-USA country, stale login/storage snapshots must not pin USA state.
  const isExplicitNonUsaProfileAddr = hasMainProfileAddrCountry && !isAddressUsa;
  const hasEmptyDashboardLicensures =
    Array.isArray(DashboardReducer?.dashboardResponse?.data?.licensures) &&
    DashboardReducer.dashboardResponse.data.licensures.length === 0;
  const useLiveNonUsaLicensuresOnly = isExplicitNonUsaProfileAddr;

  const dashboardLicenses =
    (useLiveNonUsaLicensuresOnly && Array.isArray(DashboardReducer?.dashboardResponse?.data?.licensures))
      ? DashboardReducer.dashboardResponse.data.licensures
      : (DashboardReducer?.dashMbResponse?.data?.licensures || DashboardReducer?.dashboardResponse?.data?.licensures || DashboardReducer?.dashPerResponse?.data?.licensures || []);
  const profileLicensures = ProfileReducer?.stateLicenseListResponse?.licensures;
  const activeFulldashbaord = useMemo(
    () => ((useLiveNonUsaLicensuresOnly && hasEmptyDashboardLicensures) ? [] : fulldashbaord),
    [useLiveNonUsaLicensuresOnly, hasEmptyDashboardLicensures, fulldashbaord]
  );

  const isNonEmptyLicenseVal = (val) =>
    Boolean(val && String(val).trim() !== '' && String(val).trim().toLowerCase() !== 'null');

  const hasAnyLicenseNumber = Boolean(
    (!useLiveNonUsaLicensuresOnly && (
      isNonEmptyLicenseVal(DashboardReducer?.mainprofileResponse?.license_number) ||
      isNonEmptyLicenseVal(finalverifyvaultmain?.license_number) ||
      isNonEmptyLicenseVal(finalProfessionmain?.license_number) ||
      isNonEmptyLicenseVal(AuthReducer?.loginResponse?.user?.license_number) ||
      isNonEmptyLicenseVal(AuthReducer?.againloginsiginResponse?.user?.license_number) ||
      isNonEmptyLicenseVal(AuthReducer?.loginsiginResponse?.user?.license_number) ||
      isNonEmptyLicenseVal(AuthReducer?.dircetloginResponse?.user?.license_number) ||
      isNonEmptyLicenseVal(AuthReducer?.directloginResponse?.user?.license_number) ||
      isNonEmptyLicenseVal(AuthReducer?.verifymobileResponse?.user?.license_number) ||
      (Array.isArray(AuthReducer?.chooseStatecardResponse?.state_licensures) && AuthReducer.chooseStatecardResponse.state_licensures.some(lic => isNonEmptyLicenseVal(lic?.license_number)))
    )) ||
    (!useLiveNonUsaLicensuresOnly && DashboardReducer?.mainprofileResponse?.licensures?.some(lic => isNonEmptyLicenseVal(lic?.license_number))) ||
    dashboardLicenses.some(lic => isNonEmptyLicenseVal(lic?.license_number)) ||
    (Array.isArray(activeFulldashbaord) && activeFulldashbaord.some(lic => isNonEmptyLicenseVal(lic?.license_number))) ||
    (!useLiveNonUsaLicensuresOnly && Array.isArray(profileLicensures) && profileLicensures.some(lic => isNonEmptyLicenseVal(lic?.license_number)))
  );

  const hasAnyStateData = Boolean(
    (Array.isArray(activeFulldashbaord) && activeFulldashbaord.length > 0) ||
    dashboardLicenses.length > 0 ||
    (!useLiveNonUsaLicensuresOnly && (
      (Array.isArray(profileLicensures) && profileLicensures.length > 0) ||
      (Array.isArray(DashboardReducer?.mainprofileResponse?.licensures) && DashboardReducer.mainprofileResponse.licensures.length > 0) ||
      DashboardReducer?.mainprofileResponse?.state_id ||
      DashboardReducer?.mainprofileResponse?.state ||
      DashboardReducer?.mainprofileResponse?.license_state_id ||
      (Array.isArray(AuthReducer?.chooseStatecardResponse?.state_licensures) && AuthReducer.chooseStatecardResponse.state_licensures.length > 0) ||
      finalverifyvaultmain?.state ||
      finalverifyvaultmain?.state_id ||
      finalverifyvaultmain?.state_code ||
      finalProfessionmain?.state ||
      finalProfessionmain?.state_id ||
      finalProfessionmain?.state_code ||
      AuthReducer?.loginResponse?.user?.state_id ||
      AuthReducer?.loginResponse?.user?.state ||
      AuthReducer?.againloginsiginResponse?.user?.state_id ||
      AuthReducer?.againloginsiginResponse?.user?.state ||
      AuthReducer?.dircetloginResponse?.user?.state_id ||
      AuthReducer?.directloginResponse?.user?.state_id ||
      AuthReducer?.verifymobileResponse?.user?.state_id
    ))
  );

  const hasAnyLicenseData = Boolean(
    dashboardLicenses.length > 0 ||
    (Array.isArray(activeFulldashbaord) && activeFulldashbaord.length > 0) ||
    (!useLiveNonUsaLicensuresOnly && Array.isArray(profileLicensures) && profileLicensures.length > 0) ||
    (!useLiveNonUsaLicensuresOnly && Array.isArray(DashboardReducer?.mainprofileResponse?.licensures) && DashboardReducer.mainprofileResponse.licensures.length > 0) ||
    (!useLiveNonUsaLicensuresOnly && Array.isArray(AuthReducer?.chooseStatecardResponse?.state_licensures) && AuthReducer.chooseStatecardResponse.state_licensures.length > 0) ||
    hasAnyLicenseNumber
  );

  const hasLicenseNumberAndState = Boolean(
    (Array.isArray(activeFulldashbaord) && activeFulldashbaord.length > 0) ||
    dashboardLicenses.length > 0 ||
    (!useLiveNonUsaLicensuresOnly && Array.isArray(profileLicensures) && profileLicensures.length > 0) ||
    (!useLiveNonUsaLicensuresOnly && Array.isArray(DashboardReducer?.mainprofileResponse?.licensures) && DashboardReducer.mainprofileResponse.licensures.length > 0) ||
    (!useLiveNonUsaLicensuresOnly && Array.isArray(AuthReducer?.chooseStatecardResponse?.state_licensures) && AuthReducer.chooseStatecardResponse.state_licensures.length > 0) ||
    (hasAnyLicenseNumber && hasAnyStateData)
  );

  const isNonUsaUser = useMemo(() => {
    // 1. If user has active US state licenses or confirmed license number + state (and not an explicit non-USA address without live licensures), treat as US licensed flow.
    if (hasLicenseNumberAndState || hasAnyLicenseData || (Array.isArray(activeFulldashbaord) && activeFulldashbaord.length > 0)) {
      return false;
    }

    const primeSources = isExplicitNonUsaProfileAddr
      ? [DashboardReducer?.mainprofileResponse]
      : [
        DashboardReducer?.mainprofileResponse,
        AuthReducer?.dircetloginResponse?.user || AuthReducer?.dircetloginResponse,
        AuthReducer?.directloginResponse?.user || AuthReducer?.directloginResponse,
        AuthReducer?.loginResponse?.user,
        AuthReducer?.againloginsiginResponse?.user,
        AuthReducer?.loginsiginResponse?.user,
        AuthReducer?.verifymobileResponse?.user,
        finalProfessionmain,
        finalverifyvaultmain,
      ];

    // 2. If user profile has confirmed USA address or USA prime profile, they are a USA user regardless of transient travel/IP
    if (hasUsaPrimeProfile(...primeSources) || isAddressUsa) {
      return false;
    }

    const userObj =
      DashboardReducer?.mainprofileResponse ||
      AuthReducer?.dircetloginResponse?.user ||
      AuthReducer?.dircetloginResponse ||
      AuthReducer?.directloginResponse?.user ||
      AuthReducer?.directloginResponse ||
      AuthReducer?.loginResponse?.user ||
      AuthReducer?.againloginsiginResponse?.user ||
      AuthReducer?.loginsiginResponse?.user ||
      AuthReducer?.verifymobileResponse?.user;

    const userCountryName = String(
      userObj?.user_address?.country_name ||
      userObj?.user_address?.country ||
      userObj?.country_name ||
      userObj?.country ||
      ''
    ).trim().toUpperCase();

    const userCountryCode = String(
      userObj?.user_address?.country_code ||
      userObj?.country_code ||
      ''
    ).trim().toUpperCase();

    const userCountryId = String(
      userObj?.user_address?.country_id ||
      userObj?.country_id ||
      ''
    ).trim();

    const hasExplicitUserCountry = Boolean(
      userCountryName ||
      userCountryCode ||
      (userCountryId && userCountryId !== '0')
    );

    // 3. Check if USA location is positively confirmed in profile
    if (isUsaCountryCode(userCountryName) || isUsaCountryCode(userCountryCode) || userCountryId === '1' || userCountryId === '233') {
      return false;
    }

    // 4. If profile explicitly has a non-USA country (e.g. changed address USA -> India), honor it over stale login flags/USA IP
    if (hasExplicitUserCountry) {
      return true;
    }

    // 5. Check explicit usa_user / non-USA flags when profile country is absent
    if (userObj?.usa_user === true || userObj?.usa_user === 1 || userObj?.usa_user === '1') {
      return false;
    }

    // 6. Check explicit non-USA user flags
    if (userObj?.is_non_usa === true || userObj?.is_non_usa === 1 || userObj?.is_non_usa === '1' || nonUsaFlowState?.isNonUsa === true) {
      return true;
    }

    const ipCountry = String(resolvedIpCountryCode || nonUsaFlowState?.ipCountryCode || '').trim().toUpperCase();

    // 7. For unprofiled/guest users without confirmed USA data, check IP Country
    if (ipCountry === 'IN' || ipCountry === 'INDIA' || (ipCountry !== '' && !isUsaCountryCode(ipCountry))) {
      return true;
    }

    if (isUsaCountryCode(ipCountry)) {
      return false;
    }

    return true;
  }, [hasLicenseNumberAndState, hasAnyLicenseData, activeFulldashbaord, isExplicitNonUsaProfileAddr, resolvedIpCountryCode, nonUsaFlowState, isAddressUsa, DashboardReducer?.mainprofileResponse, AuthReducer?.dircetloginResponse, AuthReducer?.directloginResponse, AuthReducer?.loginResponse, AuthReducer?.againloginsiginResponse, AuthReducer?.loginsiginResponse, AuthReducer?.verifymobileResponse, finalProfessionmain, finalverifyvaultmain]);
  useEffect(() => {
    if (!isNonUsaUser && !isExplicitNonUsaProfileAddr && nonUsaFlowState?.isNonUsa) {
      clearNonUsaFlowState().catch(err => console.log('clearNonUsaFlowState error', err));
      setNonUsaFlowState(null);
    }
  }, [isNonUsaUser, isExplicitNonUsaProfileAddr, nonUsaFlowState]);
  useEffect(() => {
    const emitter = require('react-native').DeviceEventEmitter;
    const sub = emitter.addListener('DRAWER_MODAL_VISIBILITY', (visible) => {
      setIsDrawerVisible(visible);
    });
    return () => sub.remove();
  }, []);
  useEffect(() => {
    const emitter = require('react-native').DeviceEventEmitter;
    const sub = emitter.addListener('CHECKOUT_COMPLETED', () => {
      const now = Date.now();
      if (now - lastCheckoutEventTimeRef.current < 2500) return;
      lastCheckoutEventTimeRef.current = now;
      connectionrequest()
        .then(() => {
          dispatch(PrimeCheckRequest({}));
          dispatch(mainprofileRequest({}));
          dispatch(dashPerRequest({}));
          dispatch(dashMbRequest({}));
          dispatch(dashboardRequest({}));
          dispatch(stateMandatoryRequest({}));
          dispatch(stateLicenseListRequest({}));
          dispatch(chooseStatecardRequest({}));
          const targetStateId = addit?.state_id || fulldashbaord?.[0]?.state_id || takestate;
          if (targetStateId) {
            dispatch(stateDashboardRequest({ state_id: targetStateId }));
            dispatch(stateReportingRequest({ state_id: targetStateId }));
          }
        })
        .catch((err) => showErrorAlert("Please connect to internet", err));
    });
    return () => sub.remove();
  }, [dispatch, addit, fulldashbaord, takestate]);
  useEffect(() => {
    const unsubscribe = NetInfo.addEventListener(state => {
      setNettruedr(state.isConnected);
    });

    return () => unsubscribe();
  }, []);
  useEffect(() => {
    if (primeCardDelayRef.current) {
      clearTimeout(primeCardDelayRef.current);
      primeCardDelayRef.current = null;
    }

    if (primeadd && !isDrawerVisible) {
      setPrimeCardReady(true);
    } else {
      setPrimeCardReady(false);
    }

    return () => {
      if (primeCardDelayRef.current) {
        clearTimeout(primeCardDelayRef.current);
        primeCardDelayRef.current = null;
      }
    };
  }, [primeadd, isDrawerVisible]);
  const { detectmain, suppressAutomaticPrimePrompt = false } = props?.route?.params || {}
  console.log(detectmain, "detectmain");
  const physicianHandles = new Set(["physician-md", "physician-do", "physician-dpm"]);
  const nursingHandles = new Set(["nursing-rn", "nursing-aprn", "nursing-cna", "nursing-lpn"]);
  const dentalHandles = new Set(["dentist-rdh", "dentist-dds", "dentist-rda", "dentist"]);
  const supportedProfessionHandles = [...physicianHandles, ...nursingHandles, ...dentalHandles];
  const dashboardProfessionInfo = DashboardReducer?.mainprofileResponse?.professional_information;
  const authProfessionInfo =
    AuthReducer?.loginResponse?.user ||
    AuthReducer?.againloginsiginResponse?.user ||
    AuthReducer?.loginsiginResponse?.user ||
    AuthReducer?.signupResponse?.user ||
    AuthReducer?.verifymobileResponse?.user ||
    AuthReducer?.verifyemailResponse?.user ||
    AuthReducer?.verifyResponse?.user ||
    AuthReducer?.verifyResponse?.data ||
    (AuthReducer?.verifyResponse && typeof AuthReducer.verifyResponse === 'object' ? AuthReducer.verifyResponse : null) ||
    {};
  const dashboardProfession = String(dashboardProfessionInfo?.profession || '').trim();
  const dashboardProfessionType = String(dashboardProfessionInfo?.profession_type || '').trim();
  const latestProfession = String(ProfileReducer?.latestProfessionInfo?.profession || '').trim();
  const latestProfessionType = String(ProfileReducer?.latestProfessionInfo?.profession_type || '').trim();
  const isLatestProfessionReady = Boolean(
    latestProfession &&
    (latestProfessionType || latestProfession.includes(' - ') || findMatchedProfessionHandle([latestProfession], supportedProfessionHandles))
  );
  const isDashboardProfessionReady = Boolean(
    dashboardProfession &&
    (dashboardProfessionType || dashboardProfession.includes(' - ') || findMatchedProfessionHandle([dashboardProfession], supportedProfessionHandles))
  );
  const profFromLatest = buildProfessionLabel(latestProfession, latestProfessionType);
  const profFromDashboard = buildProfessionLabel(dashboardProfession, dashboardProfessionType);
  const profFromAuth = buildProfessionLabel(
    authProfessionInfo?.profession,
    authProfessionInfo?.profession_type
  );
  const profFromSaved = buildProfessionLabel(
    finalProfessionmain?.profession || finalverifyvaultmain?.profession,
    finalProfessionmain?.profession_type || finalverifyvaultmain?.profession_type
  );
  const resolvedProfessionHandle = isLatestProfessionReady
    ? findMatchedProfessionHandle(
      [profFromLatest, `${latestProfession} ${latestProfessionType}`.trim()],
      supportedProfessionHandles
    )
    : isDashboardProfessionReady
    ? findMatchedProfessionHandle(
      [
        profFromDashboard,
        dashboardProfession,
        `${dashboardProfession} ${dashboardProfessionType}`.trim(),
      ],
      supportedProfessionHandles
    )
    : profFromAuth
      ? findMatchedProfessionHandle(
      [
        profFromAuth,
        `${authProfessionInfo?.profession || ''} ${authProfessionInfo?.profession_type || ''}`.trim(),
      ],
      supportedProfessionHandles
    )
      : findMatchedProfessionHandle(
        [
          profFromSaved,
          `${finalProfessionmain?.profession || finalverifyvaultmain?.profession || ''} ${finalProfessionmain?.profession_type || finalverifyvaultmain?.profession_type || ''}`.trim(),
        ],
        supportedProfessionHandles
      );

  const cleanCurrentProf = String(isLatestProfessionReady ? latestProfession : (isDashboardProfessionReady ? dashboardProfession : (authProfessionInfo?.profession || finalProfessionmain?.profession || ''))).toLowerCase();
  const cleanCurrentType = String(isLatestProfessionReady ? latestProfessionType : (isDashboardProfessionReady ? dashboardProfessionType : (authProfessionInfo?.profession_type || finalProfessionmain?.profession_type || ''))).toLowerCase();

  const isPhysicianHandleMatch = physicianHandles.has(resolvedProfessionHandle) || ['md', 'do', 'dpm'].includes(cleanCurrentType);
  const isNursingHandleMatch = nursingHandles.has(resolvedProfessionHandle) || cleanCurrentProf.includes('nursing') || ['rn', 'aprn', 'cna', 'lpn'].includes(cleanCurrentType);
  const isDentalHandleMatch = dentalHandles.has(resolvedProfessionHandle) || cleanCurrentProf.includes('dentist') || ['rdh', 'dds', 'rda', 'dentist'].includes(cleanCurrentType);

  const allProfTake = isPhysicianHandleMatch;
  const isPhysicianFlow = allProfTake;
  const trialUser = subscriptionSources.find(source =>
    source?.subscription_user !== undefined && source?.subscription_user !== null
  );
  const shouldPreferTrialStateLicense = isPhysicianFlow &&
    String(trialUser?.subscription_user || '').trim().toLowerCase() === 'free' &&
    Array.isArray(trialUser?.subscriptions) && trialUser.subscriptions.some(record => {
      const startDate = new Date(`${record?.start_date}T00:00:00`);
      const endDate = new Date(`${record?.end_date}T00:00:00`);
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      return String(record?.subscription_status) === '1' &&
        String(record?.active_status) === '1' &&
        today >= startDate && today < endDate;
    });
  const isNonPhysicianFlow = (isNursingHandleMatch || isDentalHandleMatch) && !isPhysicianFlow;
  const isNursingFlow = isNonPhysicianFlow;

  useEffect(() => {
    setHasAllProfTake(Boolean(allProfTake));
  }, [allProfTake]);

  useEffect(() => {
    if (enables) {
      setHasEnables(true);
    }
  }, [enables]);
  const shouldHoldSkeleton =
    !hasRenderedDashboard &&
    !homeHydrationTimedOut &&
    (!isAsyncStorageLoaded || !isGuestPrimeReady ||
      (isPhysicianFlow && currentProfile !== 'SkipProfile' &&
        !Array.isArray(AuthReducer?.licesensResponse?.licensure_states) &&
        !Array.isArray(AuthReducer?.chooseStatecardResponse?.state_licensures) &&
        AuthReducer?.licesensLoading !== false) ||
      (isPhysicianFlow && currentProfile !== 'SkipProfile' &&
        fulldashbaord === null &&
        !dashboardLicenses.length &&
        DashboardReducer.status === 'Dashboard/dashboardRequest') ||
      (DashboardReducer.mainProfileLoading &&
        !Object.keys(DashboardReducer.mainprofileResponse || {}).length));
  useEffect(() => {
    if (!shouldHoldSkeleton) setHasRenderedDashboard(true);
  }, [shouldHoldSkeleton]);
  const shouldShowMainAddLicenseCard =
    nonUsaPermanentFlags?.stateLicenseFlowCompleted === true &&
    !hasAnyLicenseData;
  const bottomBannerSpacing = useMemo(() => {
    const canShowBottomPrimeBanner = !isNonUsaUser && !(isExplicitNonUsaProfileAddr && !hasLicenseNumberAndState && !hasAnyLicenseData);
    if (!canShowBottomPrimeBanner) {
      return Platform.OS === 'ios' ? normalize(16) : normalize(80);
    }
    if ((enables || isSubscriptionExpiredSync) && allProfTake) {
      return normalize(96);
    }
    if (freeTrail) {
      return normalize(150);
    }
    return Platform.OS === 'ios' ? normalize(16) : normalize(80);
  }, [allProfTake, enables, freeTrail, hasAnyLicenseData, hasLicenseNumberAndState, isExplicitNonUsaProfileAddr, isNonUsaUser, isSubscriptionExpiredSync]);
  const homeBottomSpacing = useMemo(
    () => bottomBannerSpacing + (Platform.OS === 'ios' ? 0 : Math.max(insets.bottom, normalize(8))),
    [bottomBannerSpacing, insets.bottom]
  );
  console.log("isPhysicianFlow", isPhysicianFlow, fulldashbaord);
  console.log("isNursingFlow", isNursingFlow, isSubscriptionExpiredSync);
  const lastLicenseProfRef = useRef(null);

  // 🔹 Sync licensure requirements when profession changes
  useEffect(() => {
    if (!isFocus) return;

    const profInfo = ProfileReducer?.latestProfessionInfo?.profession
      ? ProfileReducer.latestProfessionInfo
      : DashboardReducer?.mainprofileResponse?.professional_information?.profession
        ? DashboardReducer.mainprofileResponse.professional_information
        : authProfessionInfo?.profession ? authProfessionInfo
          : finalProfessionmain || finalverifyvaultmain || {};
    const professionRaw = String(profInfo.profession || '').trim();
    const profTypeRaw = String(profInfo.profession_type || profInfo.designation || '').trim();

    if (!professionRaw) return;
    const cleanProf = professionRaw.split(' - ')[0].trim();
    const cleanType = profTypeRaw || (professionRaw.split(' - ')[1] || '').trim();
    const professionLabel = cleanProf && cleanType ? `${cleanProf} - ${cleanType}` : professionRaw;

    if (lastLicenseProfRef.current !== professionLabel) {
      console.log('[Main.js/LicensureSync] Change detected:', { old: lastLicenseProfRef.current, new: professionLabel });
      lastLicenseProfRef.current = professionLabel;
      connectionrequest()
        .then(() => {
          console.log('[Main.js/LicensureSync] Dispatching licesensRequest for:', professionLabel);
          dispatch(licesensRequest(professionLabel));
        })
        .catch(err => console.log('Licensure refresh failed', err));
    }
  }, [isFocus, ProfileReducer?.latestProfessionInfo, DashboardReducer?.mainprofileResponse?.professional_information, authProfessionInfo?.profession, authProfessionInfo?.profession_type, finalProfessionmain, finalverifyvaultmain]);

  // 🔹 Keep global context (gtprof) in sync with the latest detected profession
  useEffect(() => {
    if (resolvedProfessionHandle) {
      const isPhysicianNow = physicianHandles.has(resolvedProfessionHandle);
      if (isPhysicianNow !== gtprof) {
        setGtprof(isPhysicianNow);
      }
    }
  }, [resolvedProfessionHandle, gtprof]);
  // const isPhysicianFlow = gtprof || allProfTake || validHandles.has(cachedProfessionHandle);
  // const hasDashboardLicenses = Array.isArray(fulldashbaord) && fulldashbaord.length > 0;
  // const shouldRenderStateLicense = isPhysicianFlow || hasDashboardLicenses;
  useEffect(() => {
    if (!isFocus) return;
    if ((Date.now() - lastProfileUpdatedRef.current) < 3000) return;
    if ((Date.now() - lastCheckoutEventTimeRef.current) < 2500) return;
    lastCheckoutEventTimeRef.current = Date.now();
    connectionrequest()
      .then(() => {
        dispatch(PrimeCheckRequest({}));
        dispatch(mainprofileRequest({}));
        dispatch(dashPerRequest({}));
        dispatch(dashMbRequest({}));
        dispatch(dashboardRequest({}));
        dispatch(stateMandatoryRequest({}));
        dispatch(stateLicenseListRequest({}));
        dispatch(chooseStatecardRequest({}));
        const targetStateId = addit?.state_id || fulldashbaord?.[0]?.state_id || takestate;
        if (targetStateId) {
          dispatch(stateDashboardRequest({ state_id: targetStateId }));
          dispatch(stateReportingRequest({ state_id: targetStateId }));
        }
      })
      .catch((err) => console.log('Background dashboard refresh failed', err));
  }, [detectmain, isFocus]);

  const backPressCount = useRef(0);
  const isSnackbarVisible = useRef(false);
  const snackbarTimeout = useRef(null);
  useEffect(() => {
    if (!isFocus) return undefined;
    /**
* Reset state utility.
* @returns {void}
*/
    const resetState = () => {
      backPressCount.current = 0;
      isSnackbarVisible.current = false;
      if (snackbarTimeout.current) {
        clearTimeout(snackbarTimeout.current);
        snackbarTimeout.current = null;
      }
    };

    /**
* On back press utility.
* @returns {boolean}
*/
    const onBackPress = () => {
      if (isSnackbarVisible.current) {
        resetState();
        BackHandler.exitApp();
        return true;
      }
      backPressCount.current = 1;
      isSnackbarVisible.current = true;
      Snackbar.show({
        text: 'Press back again to exit',
        duration: Snackbar.LENGTH_LONG,
        backgroundColor: '#2C2C2C',
        textColor: '#FFFFFF',
        action: {
          text: 'EXIT',
          textColor: '#D87AF6',
          /**
* On press utility.
* @returns {void}
*/
          onPress: () => {
            resetState();
            BackHandler.exitApp();
          },
        },
      });
      snackbarTimeout.current = setTimeout(() => {
        isSnackbarVisible.current = false;
        backPressCount.current = 0;
      }, 3000);

      return true;
    };
    const backHandler = BackHandler.addEventListener('hardwareBackPress', onBackPress);
    return () => {
      backHandler.remove();
      resetState();
    };
  }, [isFocus]);
  const [freeze, setFreeze] = useState(false);
  const shouldRenderDashboardContent = !shouldHoldSkeleton;
  useLayoutEffect(() => {
    if (isFocus && shouldRenderDashboardContent) {
      dashboardScrollRef.current?.scrollTo({ y: 0, animated: false });
    }
  }, [isFocus, shouldRenderDashboardContent]);
  const normalizedFulldashbaord = useMemo(() => {
    const rawLicensures =
      (isExplicitNonUsaProfileAddr && Array.isArray(DashboardReducer?.dashboardResponse?.data?.licensures))
        ? DashboardReducer.dashboardResponse.data.licensures
        : (Array.isArray(fulldashbaord) && fulldashbaord.length > 0)
          ? fulldashbaord
          : DashboardReducer?.dashMbResponse?.data?.licensures?.length
            ? DashboardReducer.dashMbResponse.data.licensures
            : DashboardReducer?.dashboardResponse?.data?.licensures?.length
              ? DashboardReducer.dashboardResponse.data.licensures
              : DashboardReducer?.dashPerResponse?.data?.licensures?.length
                ? DashboardReducer.dashPerResponse.data.licensures
                : [];
    return filterValidLicensures(rawLicensures, profileLicensures);
  }, [isExplicitNonUsaProfileAddr, fulldashbaord, DashboardReducer?.dashMbResponse, DashboardReducer?.dashboardResponse, DashboardReducer?.dashPerResponse, profileLicensures]);

  useEffect(() => {
    if (
      isExplicitNonUsaProfileAddr &&
      Array.isArray(fulldashbaord) &&
      fulldashbaord.length > 0 &&
      hasEmptyDashboardLicensures
    ) {
      setFulldashbaord([]);
      return;
    }
    if (Array.isArray(fulldashbaord) && fulldashbaord.length > 0) return;
    if (normalizedFulldashbaord.length > 0) {
      setFulldashbaord(normalizedFulldashbaord);
    }
  }, [isExplicitNonUsaProfileAddr, hasEmptyDashboardLicensures, fulldashbaord, normalizedFulldashbaord, setFulldashbaord]);
  const hasNoLicensuresMain = normalizedFulldashbaord.length === 0;
  const hasNonUsaStateDataMain = Boolean(DashboardReducer?.stateMandatoryResponse?.state_data?.['-1']);

  const shouldRenderNewProfession =
    (!isPhysicianFlow && !isNursingFlow) || forceNewProfession || ((hasNoLicensuresMain && !hasLicenseNumberAndState && !hasAnyLicenseData) && (hasNonUsaStateDataMain || isNonUsaUser));
  /**
* Render main add license card utility.
* @returns {JSX.Element}
*/
  const renderMainAddLicenseCard = () => (
    <View style={{
      marginHorizontal: normalize(10),
      marginTop: normalize(4),
      marginBottom: normalize(12),
    }}>
      <View style={{
        borderRadius: normalize(18),
        backgroundColor: '#FFF8EC',
        borderWidth: 1,
        borderColor: '#F5D39B',
        overflow: 'hidden',
      }}>
        <View style={{
          backgroundColor: '#FFEDCA',
          paddingVertical: normalize(12),
          paddingHorizontal: normalize(16),
        }}>
          <Text style={{
            fontFamily: Fonts.InterSemiBold,
            fontSize: 16,
            color: '#000000',
          }}>
            {'Add License'}
          </Text>
        </View>
        <View style={{
          paddingHorizontal: normalize(16),
          paddingVertical: normalize(16),
        }}>
          <Text style={{
            fontFamily: Fonts.InterRegular,
            fontSize: 14,
            lineHeight: 20,
            color: '#1F2937',
          }}>
            {'Add at least one valid state license to unlock Credit Vault access.'}
          </Text>
          <TouchableOpacity
            onPress={() => props.navigation.navigate('AddLicense', { profile: 'main' })}
            style={{
              marginTop: normalize(14),
              alignSelf: 'flex-start',
              backgroundColor: Colorpath.ButtonColr,
              borderRadius: normalize(8),
              paddingHorizontal: normalize(16),
              paddingVertical: normalize(10),
            }}
          >
            <Text style={{
              fontFamily: Fonts.InterSemiBold,
              fontSize: 14,
              color: Colorpath.white,
            }}>
              {'Add License'}
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
  useEffect(() => {
    setFreeze(false);
    enableFreeze(false);
  }, []);
  useEffect(() => {
    /**
* Token handle vault utility.
* @returns {void}
*/
    const token_handle_vault = () => {
      (async () => {
        try {
          const [board_special, profession_data, stablePrimeFlagRaw, activeProfileRaw, primeModalShownRaw] = await Promise.all([
            AsyncStorage.getItem(constants.VERIFYSTATEDATA),
            AsyncStorage.getItem(constants.PROFESSION),
            AsyncStorage.getItem(constants.GUEST_PRIME_USER),
            AsyncStorage.getItem('activeProfile'),
            AsyncStorage.getItem(PRIME_MEMBERSHIP_MODAL_SHOWN_KEY),
          ]);
          if (primeModalShownRaw === 'true') {
            primeStripAutoLaunchRef.current = true;
          }
          const board_special_json = board_special ? JSON.parse(board_special) : null;
          const profession_data_json = profession_data ? JSON.parse(profession_data) : null;
          const professionSubscriptionUser = String(profession_data_json?.subscription_user || '').trim().toLowerCase();
          console.log(professionSubscriptionUser, 'professionData======112');
          const professionSubscriptions = Array.isArray(profession_data_json?.subscriptions) ? profession_data_json.subscriptions : [];
          const isPrimeProfileFromProfession = professionSubscriptionUser === 'non-subscribed' && professionSubscriptions.length === 0;
          setFinalverifyvaultmain(board_special_json);
          setFinalProfessionmain(profession_data_json);
          setIsGuestPrimeUser(isPrimeProfileFromProfession);
          setIsGuestPrimeReady(true);
          setIsAsyncStorageLoaded(true);
        } catch (error) {
          console.log('Error fetching data:', error);
          setIsGuestPrimeReady(true);
          setIsAsyncStorageLoaded(true);
        }
      })();
    };

    token_handle_vault();
  }, [isFocus, DashboardReducer?.mainprofileResponse]);
  useEffect(() => {
    if (AuthReducer?.status !== 'Auth/verifySuccess') return;

    let isMounted = true;
    const syncVerifiedState = async () => {
      try {
        const [verifyRaw, professionRaw, guestCompletedRaw] = await Promise.all([
          AsyncStorage.getItem(constants.VERIFYSTATEDATA),
          AsyncStorage.getItem(constants.PROFESSION),
          AsyncStorage.getItem(GUEST_VERIFICATION_COMPLETED_KEY),
        ]);
        if (!isMounted) return;

        const verifyData = parseStoredJson(verifyRaw);
        const professionData = parseStoredJson(professionRaw);
        const verifyResponseUser =
          AuthReducer?.verifyResponse?.user ||
          AuthReducer?.verifyResponse?.data ||
          (AuthReducer?.verifyResponse && typeof AuthReducer.verifyResponse === 'object'
            ? AuthReducer.verifyResponse
            : null);

        const mergedVerifyData = verifyResponseUser ? { ...(verifyData || {}), ...verifyResponseUser } : verifyData;
        const mergedProfessionData = professionData
          ? { ...professionData, ...(mergedVerifyData || {}) }
          : mergedVerifyData;

        if (mergedVerifyData) {
          setFinalverifyvaultmain(mergedVerifyData);
        }
        if (mergedProfessionData) {
          setFinalProfessionmain(mergedProfessionData);
        }
        setIsAsyncStorageLoaded(true);

        if (guestCompletedRaw === 'true') {
          setGuestVerifyModalVisible(false);
          setGuestVerifyData(null);
          setPrimeadd(false);
          primePromptVisibleRef.current = false;
          setShowGuestPrimePrompt(false);
        }

        connectionrequest()
          .then(() => {
            dispatch(mainprofileRequest({}));
          })
          .catch((err) => console.log('verifySuccess mainprofile refresh error', err));
      } catch (error) {
        console.log('syncVerifiedState error', error);
      }
    };

    syncVerifiedState();

    return () => {
      isMounted = false;
    };
  }, [AuthReducer?.status, AuthReducer?.verifyResponse]);
  useEffect(() => {
    if (AuthReducer?.status === 'Auth/primeTrailSuccess' || (AuthReducer?.primeTrailResponse && Object.keys(AuthReducer.primeTrailResponse).length > 0)) {
      connectionrequest().then(() => {
        dispatch(PrimeCheckRequest({}));
        dispatch(mainprofileRequest({}));
      }).catch(err => console.log('primeTrailSuccess refresh error', err));
    }
  }, [AuthReducer?.status, AuthReducer?.primeTrailResponse]);
  console.log(isGuestPrimeUser, "isGuestPrimeUser=====", props?.route?.name)
  useEffect(() => {
    /**
* Load profile utility.
*
* @async
* @returns {Promise<*>}
*/
    const loadProfile = async () => {
      try {
        const [profile, stablePrimeFlagRaw, professionRaw] = await Promise.all([
          AsyncStorage.getItem('activeProfile'),
          AsyncStorage.getItem(constants.GUEST_PRIME_USER),
          AsyncStorage.getItem(constants.PROFESSION),
        ]);
        const stablePrimeFlag = stablePrimeFlagRaw === 'true';
        const professionData = parseStoredJson(professionRaw);
        const professionSubscriptionUser = String(professionData?.subscription_user || '').trim().toLowerCase();
        const professionSubscriptions = Array.isArray(professionData?.subscriptions) ? professionData.subscriptions : [];
        const isPrimeProfileFromProfession = professionSubscriptionUser === 'non-subscribed' && professionSubscriptions.length === 0;
        const isPrimeProfile = isPrimeProfileFromProfession;
        setIsGuestPrimeUser(isPrimeProfile);
        if (!isPrimeProfile) {
          if (profile === 'PrimeCard') {
            await AsyncStorage.removeItem('activeProfile');
          }
          setCurrentProfile(profile === 'PrimeCard' ? null : profile);
        } else {
          setCurrentProfile(profile || 'PrimeCard');
        }
        setIsGuestPrimeReady(true);
      } catch (error) {
        console.log('Error loading activeProfile', error);
        setIsGuestPrimeReady(true);
      }
    };
    if (isFocus) {
      loadProfile();
    }
  }, [isFocus, DashboardReducer?.mainprofileResponse]);
  useEffect(() => {
    const hasDashboardData = !!DashboardReducer?.dashboardResponse?.data;
    const user = DashboardReducer?.dashboardResponse?.data?.user_information || DashboardReducer?.mainprofileResponse?.user || DashboardReducer?.mainprofileResponse || AuthReducer?.loginResponse?.user || AuthReducer?.againloginsiginResponse?.user || AuthReducer?.loginsiginResponse?.user || AuthReducer?.verifymobileResponse?.user || finalverifyvaultmain || finalProfessionmain;

    console.log('[PrimeRedirection] Check:', {
      isFocus,
      hasDashboardData,
      user_usa: user?.usa_user,
      userExists: !!user,
    });
    if (!isGuestPrimeReady) {
      return;
    }
    if (currentProfile === 'SkipProfile') {
      return;
    }
    if (primePromptVisibleRef.current || primeadd || showGuestPrimePrompt) {
      return;
    }
    if (isFocus && hasDashboardData && !isNonUsaUser && (user?.usa_user === true || user?.usa_user === 1 || user?.usa_user === '1' || hasLicenseNumberAndState || hasAnyLicenseData || isAddressUsa) && isPhysicianFlow) {
      const primeTrailSuccess = AuthReducer?.status === 'Auth/primeTrailSuccess' || (AuthReducer?.primeTrailResponse && Object.keys(AuthReducer.primeTrailResponse).length > 0);
      const PrimePaymentSuccess = WebcastReducer?.status === 'WebCast/PrimePaymentSuccess' || WebcastReducer?.PrimePaymentResponse?.msg === 'You are now enrolled for subscription successfully.';
      const primeCheckResponse = WebcastReducer?.PrimeCheckResponse;
      const hasSubscriptionData = Array.isArray(user?.subscription) && user.subscription.length > 0;
      const isPrimeActive = primeTrailSuccess || PrimePaymentSuccess || isPrimeSubscriptionActive(primeCheckResponse) || hasSubscriptionData;
      const primeCheckCompleted = Object.keys(primeCheckResponse || {}).length > 0 || WebcastReducer?.status === 'WebCast/PrimeCheckFailure';

      console.log('[PrimeRedirection] Inside Condition:', {
        primeTrailSuccess,
        PrimePaymentSuccess,
        isPrimeActive,
        primeCheckCompleted,
        isPrimeSubscriptionMissing: isPrimeSubscriptionMissing(primeCheckResponse),
        primeCheckResponse
      });

      if (isPrimeActive || enables || isSubscriptionExpiredSync) {
        console.log('[PrimeRedirection] Prime Active or Expired (enables/sync), route:', props.route.name);
        AsyncStorage.getItem('activeProfile').then((activeProfile) => {
          if (activeProfile === 'PrimeCard') {
            return;
          }
          if (activeProfile !== 'SkipProfile') {
            AsyncStorage.removeItem('activeProfile').then(() => {
              setCurrentProfile(null);
            }).catch(err => console.log('Error removing activeProfile', err));
          }
        }).catch(err => console.log('Error checking activeProfile on redirection', err));
        if (props.route.name !== 'Home') {
          props.navigation.dispatch(
            CommonActions.reset({
              index: 0,
              routes: [{ name: 'TabNav' }]
            })
          );
        }
      }
    }
  }, [isFocus, DashboardReducer?.dashboardResponse?.data, DashboardReducer?.mainprofileResponse, AuthReducer.status, AuthReducer.primeTrailResponse, WebcastReducer.status, WebcastReducer.PrimePaymentResponse, WebcastReducer.PrimeCheckResponse, isPhysicianFlow, enables, isSubscriptionExpiredSync, primeadd, showGuestPrimePrompt, currentProfile, isGuestPrimeUser, isGuestPrimeReady]);

  const ipAddress = getPublicIP();
  useEffect(() => {
    if (PRIME_CARD_TEST_COUNTRY_CODE) {
      setResolvedIpCountryCode(PRIME_CARD_TEST_COUNTRY_CODE);
      return;
    }
    let isMounted = true;
    /**
* Fetch country utility.
*
* @async
* @returns {Promise<*>}
*/
    const fetchCountry = async () => {
      const countryCode = await getCountryFromIP(ipAddress);
      if (isMounted) {
        setResolvedIpCountryCode(countryCode || 'unknown');
      }
    };
    fetchCountry();
    return () => {
      isMounted = false;
    };
  }, [ipAddress]);
  useEffect(() => {
    if (!isFocus) return;
    /**
* Load forced profession view utility.
*
* @async
* @returns {Promise<*>}
*/
    const loadForcedProfessionView = async () => {
      try {
        const [forceNewProfessionRaw, primeMembershipSkippedRaw] = await Promise.all([
          AsyncStorage.getItem(CHECK_MEMBERSHIP_FORCE_NEW_PROFESSION_KEY),
          AsyncStorage.getItem(PRIME_MEMBERSHIP_SKIPPED_KEY),
        ]);
        if ((forceNewProfessionRaw === '1' || primeMembershipSkippedRaw === 'true') && !hasActivePrimeMembership) {
          setForceNewProfession(true);
          if (forceNewProfessionRaw === '1') {
            await AsyncStorage.removeItem(CHECK_MEMBERSHIP_FORCE_NEW_PROFESSION_KEY);
          }
        } else {
          setForceNewProfession(false);
        }
      } catch (error) {
        console.log('loadForcedProfessionView error', error);
      }
    };
    loadForcedProfessionView();
  }, [isFocus, hasActivePrimeMembership]);

  /**
* Open guest verification alert utility.
*
* @async
* @param {*} user - Input value.
* @param {boolean} shouldClearPendingKey - Input value.
* @returns {Promise<*>}
*/
  const openGuestVerificationAlert = async (user, shouldClearPendingKey = false) => {
    if (!user || isAccreditationUser) return;
    if (shouldClearPendingKey) {
      try {
        await AsyncStorage.removeItem(GUEST_PRIME_VERIFICATION_PENDING_KEY);
      } catch (error) {
        console.log('openGuestVerificationAlert clear pending error', error);
      }
    }
    setGuestVerifyData(user);
    setPrimeadd(false);
    primePromptVisibleRef.current = false;
    setShowGuestPrimePrompt(false);
    setGuestVerifyModalVisible(true);
  };
  /**
* Request guest verification check utility.
*
* @async
* @returns {Promise<*>}
*/
  const requestGuestVerificationCheck = async () => {
    const token = await AsyncStorage.getItem(constants.TOKEN);
    if (!token) return;
    setGuestVerifyCheckRequested(true);
    connectionrequest()
      .then(() => {
        dispatch(verifyRequest({ token, key: {} }));
      })
      .catch((err) => {
        setGuestVerifyCheckRequested(false);
        console.log('Guest verification check failed', err);
      });
  };
  /**
* Set guest prime verification pending utility.
*
* @async
* @returns {Promise<*>}
*/
  const setGuestPrimeVerificationPending = async () => {
    try {
      await AsyncStorage.setItem(GUEST_PRIME_VERIFICATION_PENDING_KEY, 'true');
    } catch (error) {
      console.log('setGuestPrimeVerificationPending error', error);
    }
  };
  /**
* Handles guest prime skip.
*
* @async
* @returns {Promise<*>}
*/
  const handleGuestPrimeSkip = async () => {
    // Close immediately; persistence must not block the modal animation.
    setPrimeadd(false);
    primePromptVisibleRef.current = false;
    setShowGuestPrimePrompt(false);
    setCurrentProfile('SkipProfile');
    setExploreTrialClicked(false);
    setPrimeCardSessionSkipped(true);
    try {
      await Promise.all([
        AsyncStorage.setItem('SessionPrimeSkipped', 'true'),
        AsyncStorage.setItem('PrimeMembershipSkipped', 'true'),
        AsyncStorage.setItem('activeProfile', 'SkipProfile'),
        AsyncStorage.setItem(PRIME_MEMBERSHIP_MODAL_SHOWN_KEY, 'true'),
        AsyncStorage.removeItem('ExploreTrialClicked'),
      ]);
    } catch (error) {
      console.log('handleGuestPrimeSkip flag error', error);
    }
  };
  const handlePrimeCardDismiss = () => {
    setPrimeadd(false);
    AsyncStorage.setItem(PRIME_MEMBERSHIP_MODAL_SHOWN_KEY, 'true').catch(() => {});
  };
  /**
* Handles guest prime explore trial.
*
* @async
* @returns {Promise<*>}
*/
  const handleGuestPrimeExploreTrial = async () => {
    await setGuestPrimeVerificationPending();
    await Promise.all([
      AsyncStorage.removeItem('activeProfile'),
      AsyncStorage.removeItem(PRIME_MEMBERSHIP_SKIPPED_KEY),
      AsyncStorage.removeItem('SessionPrimeSkipped'),
      AsyncStorage.removeItem(CHECK_MEMBERSHIP_FORCE_NEW_PROFESSION_KEY),
      AsyncStorage.setItem('ExploreTrialClicked', 'true'),
      AsyncStorage.setItem(PRIME_MEMBERSHIP_MODAL_SHOWN_KEY, 'true'),
    ]);
    setPrimeCardSessionSkipped(false);
    setForceNewProfession(false);
    setExploreTrialClicked(true);
    try {
      dispatch(primeTrailRequest({}));
    } catch (error) {
      console.log('handleGuestPrimeExploreTrial flag error', error);
    }
    setPrimeadd(false);
    primePromptVisibleRef.current = false;
    setShowGuestPrimePrompt(false);
  };
  /**
* Handles guest prime membership.
*
* @async
* @returns {Promise<*>}
*/
  const handleGuestPrimeMembership = async () => {
    await AsyncStorage.setItem('activeProfile', 'PrimeCard');
    await AsyncStorage.removeItem('ExploreTrialClicked');
    setExploreTrialClicked(false);
    await AsyncStorage.setItem('PrimeCardFlowComplete', 'true');
    await AsyncStorage.setItem('PrimeMembershipSkipped', 'false');
    await AsyncStorage.removeItem('SessionPrimeSkipped');
    await AsyncStorage.removeItem(PRIME_MEMBERSHIP_PROMPT_PENDING_KEY);
    await AsyncStorage.setItem(PRIME_MEMBERSHIP_MODAL_SHOWN_KEY, 'true');
    require('react-native').DeviceEventEmitter.emit('ACTIVE_PROFILE_CHANGED', 'PrimeCard');
    await setGuestPrimeVerificationPending();
    setPrimeadd(false);
    primePromptVisibleRef.current = false;
    setShowGuestPrimePrompt(false);
    props.navigation.dispatch(
      CommonActions.reset({
        index: 0,
        routes: [{ name: 'PrimeCheckout' }],
      })
    );
  };
  useEffect(() => {
    if (!isFocus) return;
    /**
* Load guest verify modal utility.
*
* @async
* @returns {Promise<*>}
*/
    let verificationEffectActive = true;
    const loadGuestVerifyModal = async () => {
      try {
        const [accreditationUserRaw, bypassLicenseExpiryRaw] = await Promise.all([
          AsyncStorage.getItem('ACCREDITATION_USER'),
          AsyncStorage.getItem('BYPASS_LICENSE_EXPIRY'),
        ]);
        if (!verificationEffectActive) return;
        if (
          accreditationUserRaw === 'true' ||
          bypassLicenseExpiryRaw === 'true' ||
          isAccreditationUser
        ) {
          setShowGuestPrimePrompt(false);
          primePromptVisibleRef.current = false;
          setGuestVerifyModalVisible(false);
          setPrimeadd(false);
          return;
        }

        if (guestVerifyNavigationRef.current) {
          return;
        }
        if (AuthReducer?.status === 'Auth/verifyRequest') {
          return;
        }
        const [
          guestFlowRaw,
          verifyRaw,
          professionRaw,
          guestPrimeVerifyPendingRaw,
          guestVerificationCompletedRaw,
          primeMembershipSkippedRaw,
          primeCardFlowCompleteRaw,
          exploreTrialClickedRaw,
          suppressGuestPromptsOnceRaw,
          isGuestConvertedUserRaw,
          sessionPrimeSkippedRaw,
          primeMembershipPromptPendingRaw,
        ] = await Promise.all([
          AsyncStorage.getItem(GUEST_REGISTRATION_FLOW_KEY),
          AsyncStorage.getItem(constants.VERIFYSTATEDATA),
          AsyncStorage.getItem(constants.PROFESSION),
          AsyncStorage.getItem(GUEST_PRIME_VERIFICATION_PENDING_KEY),
          AsyncStorage.getItem(GUEST_VERIFICATION_COMPLETED_KEY),
          AsyncStorage.getItem(PRIME_MEMBERSHIP_SKIPPED_KEY),
          AsyncStorage.getItem('PrimeCardFlowComplete'),
          AsyncStorage.getItem('ExploreTrialClicked'),
          AsyncStorage.getItem(SUPPRESS_GUEST_HOME_PROMPTS_ONCE_KEY),
          AsyncStorage.getItem('IS_GUEST_CONVERTED_USER'),
          AsyncStorage.getItem('SessionPrimeSkipped'),
          AsyncStorage.getItem(PRIME_MEMBERSHIP_PROMPT_PENDING_KEY),
        ]);
        if (!verificationEffectActive) return;
        const suppressGuestPromptsOnce = suppressGuestPromptsOnceRaw === 'true';
        const guestFlowData = parseStoredJson(guestFlowRaw);
        const isGuestFlow = Boolean(guestFlowData);
        const isGuestConvertedUser = isGuestConvertedUserRaw === 'true';
        const isAnyGuestFlow = isGuestFlow || isGuestConvertedUser;
        const isSkippedFlowVal = primeMembershipSkippedRaw === 'true';
        setIsSkippedFlow(isSkippedFlowVal);
        const isSessionSkippedVal = sessionPrimeSkippedRaw === 'true';
        if (isSessionSkippedVal && !primeCardSessionSkipped) {
          setPrimeCardSessionSkipped(true);
        }
        const isVerificationPending = guestPrimeVerifyPendingRaw === 'true';
        const isPrimeCardFlowComplete = primeCardFlowCompleteRaw === 'true';
        const isExploreTrialClicked = exploreTrialClickedRaw === 'true';
        const isGuestVerificationCompleted = guestVerificationCompletedRaw === 'true';
        const isPrimeMembershipPromptPending = primeMembershipPromptPendingRaw === 'true';
        const currentVerifyResponse = !isAnyGuestFlow ||
          (guestVerificationRefreshRef.current && AuthReducer?.verifyResponse !== guestVerificationResponseRef.current)
          ? AuthReducer?.verifyResponse : null;
        const verifyResponseData = currentVerifyResponse?.user || currentVerifyResponse?.data || currentVerifyResponse || null;
        const hasFreshVerifyResponse =
          Boolean(verifyResponseData && Object.keys(verifyResponseData).length > 0);

        if (!resolvedIpCountryCode) {
          return;
        }

        const isUsaLocation = (typeof isUsaCountryCode === 'function'
          ? isUsaCountryCode(resolvedIpCountryCode || nonUsaFlowState?.ipCountryCode)
          : ['US', 'USA'].includes(String(resolvedIpCountryCode || nonUsaFlowState?.ipCountryCode || '').trim().toUpperCase()));

        if (primePromptVisibleRef.current && !isAnyGuestFlow) {
          return;
        }



        if ((isGuestVerificationCompleted || isExploreTrialClicked) && !isAnyGuestFlow) {
          setGuestVerifyModalVisible(false);
          setGuestVerifyData(null);
          setGuestVerifyLoading(false);
          return;
        }


        const verifyData = parseStoredJson(verifyRaw);
        const professionData = parseStoredJson(professionRaw);
        console.log(professionRaw, "professionRaw======456465456", professionData?.subscription_user);
        const user = verifyResponseData || verifyData || professionData || DashboardReducer?.mainprofileResponse || authProfessionInfo;
        const professionType = String(
          verifyData?.profession_type || professionData?.profession_type ||
          user?.profession_type ||
          dashboardProfessionType ||
          authProfessionInfo?.profession_type ||
          ''
        ).trim().toUpperCase();
        const professionLabel = buildProfessionLabel(
          verifyData?.profession || professionData?.profession ||
          user?.profession || dashboardProfessionInfo?.profession || authProfessionInfo?.profession,
          user?.profession_type || dashboardProfessionType || authProfessionInfo?.profession_type
        ).toUpperCase();

        const rawProfession =
          verifyData?.profession ||
          professionData?.profession ||
          user?.profession ||
          dashboardProfessionInfo?.profession ||
          authProfessionInfo?.profession ||
          '';
        const rawProfessionType =
          verifyData?.profession_type ||
          professionData?.profession_type ||
          user?.profession_type ||
          dashboardProfessionType ||
          authProfessionInfo?.profession_type ||
          '';

        const userProfession = (
          rawProfession.includes(' - ')
            ? rawProfession
            : rawProfession && rawProfessionType
              ? `${rawProfession} - ${rawProfessionType}`
              : rawProfession || rawProfessionType
        ).trim();

        const allowedProfessions = [
          "Physician - MD",
          "Physician - DO",
          "Physician - DPM"
        ];

        const isEligibleGuestPhysician =
          allowedProfessions.includes(userProfession) ||
          Boolean(typeof allProfTake !== 'undefined' && allProfTake) ||
          ['MD', 'DO', 'DPM'].includes(professionType) ||
          professionLabel.includes('PHYSICIAN - MD') ||
          professionLabel.includes('PHYSICIAN - DO') ||
          professionLabel.includes('PHYSICIAN - DPM');

        const isEligibleCountry = isUsaLocation ||
          (typeof hasUsaPrimeProfile === 'function' && Array.isArray(typeof subscriptionSources !== 'undefined' ? subscriptionSources : null)
            ? hasUsaPrimeProfile(...subscriptionSources, user, professionData)
            : false) ||
          Boolean(typeof hasLicenseNumberAndState !== 'undefined' && hasLicenseNumberAndState) ||
          Boolean(typeof hasAnyLicenseData !== 'undefined' && hasAnyLicenseData) ||
          Boolean(typeof isAddressUsa !== 'undefined' && isAddressUsa);
        const isUsa =
          user?.usa_user === true ||
          user?.usa_user === 1 ||
          user?.usa_user === '1' ||
          isEligibleCountry;

        const loginUser =
          professionData ||
          AuthReducer?.dircetloginResponse?.user ||
          AuthReducer?.dircetloginResponse ||
          AuthReducer?.directloginResponse?.user ||
          AuthReducer?.directloginResponse ||
          AuthReducer?.loginResponse?.user ||
          AuthReducer?.againloginsiginResponse?.user ||
          AuthReducer?.loginsiginResponse?.user ||
          AuthReducer?.signupResponse?.user;

        const activeUser = loginUser?.user ? loginUser.user : loginUser || professionData;
        const hasActivePrimeTrial =
          isExploreTrialClicked ||
          AuthReducer?.status === 'Auth/primeTrailSuccess' ||
          (AuthReducer?.primeTrailResponse && Object.keys(AuthReducer.primeTrailResponse).length > 0) ||
          activeUser?.subscription_user === "free" ||
          activeUser?.subscription_user === "subscribed";

        const isNonSubscribedNoSubscription =
          !hasActivePrimeTrial &&
          (activeUser?.subscription_user === "non-subscribed" ||
            !activeUser?.subscriptions ||
            activeUser?.subscriptions === 0 ||
            (Array.isArray(activeUser?.subscriptions) && activeUser?.subscriptions.length === 0)) &&
          (!activeUser?.subscription || activeUser?.subscription?.length === 0 || activeUser?.subscription === 0);

        const physicianHandles = isEligibleGuestPhysician;
        console.log(professionRaw, "ewerktkjerh", activeUser, isNonSubscribedNoSubscription);

        if (isAnyGuestFlow && !guestVerificationRefreshRef.current) {
          guestVerificationRefreshRef.current = true;
          guestVerificationResponseRef.current = AuthReducer?.verifyResponse;
          setPrimeadd(false);
          primePromptVisibleRef.current = false;
          setShowGuestPrimePrompt(false);
          setGuestVerifyData(user);
          await setGuestPrimeVerificationPending();
          await requestGuestVerificationCheck();
          return;
        }

        const isNonUsaGuest = !isUsaLocation;
        const accountAlreadyVerified = Boolean(
          (!isAnyGuestFlow || hasFreshVerifyResponse) &&
          user &&
          !requiresVerification(user, isNonUsaGuest, currentVerifyResponse, verifyData)
        );
        if (accountAlreadyVerified) {
          await Promise.all([
            AsyncStorage.removeItem(GUEST_REGISTRATION_FLOW_KEY),
            AsyncStorage.removeItem('IS_GUEST_CONVERTED_USER'),
            AsyncStorage.removeItem(GUEST_PRIME_VERIFICATION_PENDING_KEY),
            AsyncStorage.setItem(GUEST_VERIFICATION_COMPLETED_KEY, 'true'),
          ]);
          setGuestVerifyModalVisible(false);
          setGuestVerifyData(null);
          setGuestVerifyLoading(false);
          primePromptVisibleRef.current = false;
          setShowGuestPrimePrompt(false);
          return;
        }

        const shouldRequireVerification = Boolean(
          user &&
          requiresVerification(user, isNonUsaGuest, currentVerifyResponse, verifyData)
        );

        if (suppressGuestPromptsOnce && !isAnyGuestFlow) {
          await AsyncStorage.removeItem(SUPPRESS_GUEST_HOME_PROMPTS_ONCE_KEY);
          setGuestVerifyModalVisible(false);
          setGuestVerifyData(null);
          return;
        }

        if (!isAnyGuestFlow && !isSkippedFlowVal && !shouldRequireVerification) {
          return;
        }

        const shouldCheckVerificationNow =
          !isVerificationPending &&
          !hasFreshVerifyResponse &&
          !isGuestVerificationCompleted &&
          user;

        if (shouldCheckVerificationNow) {
          setGuestVerifyData(user);
          await setGuestPrimeVerificationPending();
          await requestGuestVerificationCheck();
          return;
        }

        if (isVerificationPending) {
          if (!hasFreshVerifyResponse) {
            setGuestVerifyModalVisible(false);
            return;
          }
          if (user) {
            if (requiresVerification(user, isNonUsaGuest, currentVerifyResponse, verifyData)) {
              await openGuestVerificationAlert(user, true);
            } else {
              await AsyncStorage.removeItem(GUEST_REGISTRATION_FLOW_KEY);
              await AsyncStorage.removeItem('IS_GUEST_CONVERTED_USER');
              await AsyncStorage.removeItem(GUEST_PRIME_VERIFICATION_PENDING_KEY);
              await AsyncStorage.setItem(GUEST_VERIFICATION_COMPLETED_KEY, 'true');
              setGuestVerifyModalVisible(false);
              setGuestVerifyData(null);
            }
          }
          return;
        }

        if (hasFreshVerifyResponse && user) {
          if (requiresVerification(user, isNonUsaGuest, currentVerifyResponse, verifyData)) {
            setGuestVerifyData(user);
            setTimeout(() => {
              setGuestVerifyModalVisible(true);
            }, 500);
          } else {
            await AsyncStorage.removeItem(GUEST_REGISTRATION_FLOW_KEY);
            await AsyncStorage.removeItem('IS_GUEST_CONVERTED_USER');
            await AsyncStorage.removeItem(GUEST_PRIME_VERIFICATION_PENDING_KEY);
            await AsyncStorage.setItem(GUEST_VERIFICATION_COMPLETED_KEY, 'true');
            setGuestVerifyModalVisible(false);
            setGuestVerifyData(null);
          }
        }
      } catch (error) {
        console.log('loadGuestVerifyModal error', error);
      }
    };
    loadGuestVerifyModal();
    return () => { verificationEffectActive = false; };
  }, [isFocus, suppressAutomaticPrimePrompt, hasActivePrimeMembership, allProfTake, dashboardProfessionType, dashboardProfessionInfo?.profession, authProfessionInfo?.profession, authProfessionInfo?.profession_type, resolvedIpCountryCode, AuthReducer?.status, AuthReducer?.verifyResponse, primeCardSessionSkipped, DashboardReducer?.mainprofileResponse, AuthReducer?.dircetloginResponse, hasLicenseNumberAndState, hasAnyLicenseData, isAddressUsa]);
  const isPrimeLocationEligible = !(isExplicitNonUsaProfileAddr && !hasLicenseNumberAndState && !hasAnyLicenseData);
  const shouldShowPrimeStrip = isPrimeLocationEligible &&
    (allProfTake || hasAllProfTake || isPhysicianFlow) &&
    !hasActivePrimeMembership &&
    !isPaidOneYearPrime;
  useEffect(() => {
    if (hasActivePrimeMembership && !freeTrail) {
      setPrimeadd(false);
      setShowGuestPrimePrompt(false);
      primePromptVisibleRef.current = false;
    }
  }, [hasActivePrimeMembership, freeTrail]);
  const _subUserStates = [
    DashboardReducer?.mainprofileResponse?.subscription_user,
    finalProfessionmain?.subscription_user,
    AuthReducer?.loginResponse?.user?.subscription_user,
    AuthReducer?.againloginsiginResponse?.user?.subscription_user,
    AuthReducer?.loginsiginResponse?.user?.subscription_user,
    finalverifyvaultmain?.subscription_user
  ];

  const daysDifferenceCalc = useMemo(() => {
    if (!endDateStringMain) return 0;
    try {
      const endDate = new Date(endDateStringMain);
      const currentDate = new Date();
      const normalizedEndDate = new Date(endDate.setHours(0, 0, 0, 0));
      const normalizedCurrentDate = new Date(currentDate.setHours(0, 0, 0, 0));
      return (normalizedEndDate - normalizedCurrentDate) / (1000 * 60 * 60 * 24);
    } catch (e) {
      return 0;
    }
  }, [endDateStringMain]);

  const hasExplicitTrialStatus =
    !isPrimePaymentSuccess &&
    daysDifferenceCalc <= 35 &&
    (
      exploreTrialClicked ||
      AuthReducer?.status === 'Auth/primeTrailSuccess' ||
      (AuthReducer?.primeTrailResponse && Object.keys(AuthReducer.primeTrailResponse).length > 0 && AuthReducer?.primeTrailResponse?.success !== false) ||
      _subUserStates.includes("free") ||
      subscriptionSources.some(source =>
        String(source?.subscription_user || '').trim().toLowerCase() === 'free'
      )
    );

  // A user is a paid 1-year Prime member only if they paid, have subscribed/premium status, or have a non-trial annual subscription (>35 days)
  const isPaidOneYearPrime = Boolean(
    !isSubscriptionExpiredSync &&
    (
      isPrimePaymentSuccess ||
      hasSubscribedStatus ||
      _subUserStates.some(val => ['subscribed', 'premium'].includes(String(val || '').trim().toLowerCase())) ||
      (daysDifferenceCalc > 35 && (isPrimeSubscriptionActive(WebcastReducer?.PrimeCheckResponse) || Boolean(WebcastReducer?.PrimePaymentResponse?.auto_renew_date)))
    )
  );

  const hasPaidSubscription = isPaidOneYearPrime;
  const isPrimeTrial = !isPaidOneYearPrime && (
    hasExplicitTrialStatus ||
    Boolean(endDateStringMain && daysDifferenceCalc > 0 && daysDifferenceCalc <= 35)
  );

  const takeSub = isPrimeTrial;
  const hsdSub = isPrimeTrial;
  const { freeTrail, daysleft } = useMemo(() => {
    if (isPaidOneYearPrime) {
      return { freeTrail: false, daysleft: false };
    }
    if (!endDateStringMain) {
      if (hasExplicitTrialStatus || isPrimeTrial) {
        return { freeTrail: true, daysleft: 30 };
      }
      return { freeTrail: false, daysleft: false };
    }
    try {
      const endDate = new Date(endDateStringMain);
      const currentDate = new Date();
      const normalizedEndDate = new Date(endDate.setHours(0, 0, 0, 0));
      const normalizedCurrentDate = new Date(currentDate.setHours(0, 0, 0, 0));
      const timeDiff = normalizedEndDate.getTime() - normalizedCurrentDate.getTime();
      const daysDiff = Math.ceil(timeDiff / (1000 * 60 * 60 * 24));

      const timeDifference = normalizedEndDate - normalizedCurrentDate;
      const daysDifference = timeDifference / (1000 * 60 * 60 * 24);

      if (daysDifference > 35) {
        return { freeTrail: false, daysleft: false };
      }
      if (daysDifference > 0) {
        return { freeTrail: true, daysleft: daysDiff };
      }
      return { freeTrail: false, daysleft: false };
    } catch (e) {
      return { freeTrail: hasExplicitTrialStatus, daysleft: hasExplicitTrialStatus ? 30 : false };
    }
  }, [endDateStringMain, isPaidOneYearPrime, hasExplicitTrialStatus, isPrimeTrial]);
  const primeTrialMessage = useMemo(() => {
    if (!isPrimeLocationEligible || isNonUsaUser) {
      return '';
    }
    return freeTrail && daysleft == 30
      ? 'Thank you for exploring Prime Membership.\nClick Subscribe now to join.'
      : daysleft
        ? Math.abs(daysleft) > 29
          ? 'Thank you for exploring Prime Membership.\nClick Subscribe now to join.'
          : `Your free trial of premium subscription will end in ${Math.abs(
            daysleft,
          )} day(s). Subscribe now to continue accessing premium features`
        : freeTrail
          ? 'Thank you for exploring Prime Membership.\nClick Subscribe now to join.'
          : '';
  }, [daysleft, freeTrail, isNonUsaUser, isPrimeLocationEligible]);
  useEffect(() => {
    if (
      !isFocus ||
      !isAsyncStorageLoaded ||
      !isGuestPrimeReady ||
      !shouldShowPrimeStrip ||
      freeTrail ||
      suppressAutomaticPrimePrompt ||
      primeCardSessionSkipped ||
      currentProfile === 'SkipProfile' ||
      isDrawerVisible ||
      guestVerifyModalVisible ||
      primeadd ||
      primeStripAutoLaunchRef.current
    ) {
      return;
    }

    let isMounted = true;
    (async () => {
      try {
        const modalShown = await AsyncStorage.getItem(PRIME_MEMBERSHIP_MODAL_SHOWN_KEY);
        if (modalShown === 'true') {
          primeStripAutoLaunchRef.current = true;
          return;
        }
        if (!isMounted) return;
        primeStripAutoLaunchRef.current = true;
        await AsyncStorage.setItem(PRIME_MEMBERSHIP_MODAL_SHOWN_KEY, 'true');
        if (!isMounted) return;
        primePromptVisibleRef.current = true;
        setPrimeadd(true);
      } catch (err) {
        console.log('Error checking prime modal shown key', err);
      }
    })();

    return () => {
      isMounted = false;
    };
  }, [currentProfile, freeTrail, guestVerifyModalVisible, isAsyncStorageLoaded, isDrawerVisible, isFocus, isGuestPrimeReady, primeCardSessionSkipped, primeadd, shouldShowPrimeStrip, suppressAutomaticPrimePrompt]);
  /**
* Set free trail utility.
* @returns {void}
*/
  const setFreeTrail = () => { };
  /**
* Set daysleft utility.
* @returns {void}
*/
  const setDaysleft = () => { };
  useEffect(() => {
    if (endDateStringMain && allProfTake) {
      const endDateString =
        WebcastReducer?.PrimeCheckResponse?.subscription?.end_date ||
        AuthReducer?.loginResponse?.user?.subscriptions?.[0]?.end_date || AuthReducer?.againloginsiginResponse?.user?.subscriptions?.[0]?.end_date || AuthReducer?.loginsiginResponse?.user?.subscriptions?.[0]?.end_date ||
        finalProfessionmain?.subscriptions?.[0]?.end_date;
      const startDateString =
        WebcastReducer?.PrimeCheckResponse?.subscription?.start_date ||
        AuthReducer?.loginResponse?.user?.subscriptions?.[0]?.start_date || AuthReducer?.againloginsiginResponse?.user?.subscriptions?.[0]?.start_date || AuthReducer?.loginsiginResponse?.user?.subscriptions?.[0]?.start_date ||
        finalProfessionmain?.subscriptions?.[0]?.start_date;
      if (!endDateString) return;
      try {
        const endDate = new Date(endDateString);
        const startDate = startDateString ? new Date(startDateString) : null;
        const currentDate = new Date();
        const normalizedEndDate = new Date(endDate.setHours(0, 0, 0, 0));
        const normalizedStartDate = startDate ? new Date(startDate.setHours(0, 0, 0, 0)) : null;
        const normalizedCurrentDate = new Date(currentDate.setHours(0, 0, 0, 0));
        if (normalizedCurrentDate >= normalizedEndDate && (!normalizedStartDate || normalizedCurrentDate >= normalizedStartDate)) {
          setEnables(true);
          setPushnew(true);
        } else {
          setEnables(false);
          setPushnew(false);
        }
        const timeDifference = normalizedEndDate - normalizedCurrentDate;
        const daysDifference = timeDifference / (1000 * 60 * 60 * 24);
        if (daysDifference <= 30) {
          setFreeTrail(true);
          const endDateString = endDateStringMain;
          const endDate = new Date(endDateString);
          const currentDate = new Date();
          const normalizedEndDate = new Date(endDate.setHours(0, 0, 0, 0));
          const normalizedCurrentDate = new Date(currentDate.setHours(0, 0, 0, 0));
          const timeDiff = normalizedEndDate.getTime() - normalizedCurrentDate.getTime();
          const daysDiff = Math.ceil(timeDiff / (1000 * 60 * 60 * 24));
          setDaysleft(daysDiff);
        } else {
          setFreeTrail(false);
        }
      } catch (error) {
        console.error('Error parsing date:', error);
      }
    } else if (takeSub) {
      setFreeTrail(true);
      const endDateString = finalProfessionmain?.subscriptions?.[0]?.end_date
      if (endDateString) {
        const endDate = new Date(endDateString);
        const currentDate = new Date();
        const normalizedEndDate = new Date(endDate.setHours(0, 0, 0, 0));
        const normalizedCurrentDate = new Date(currentDate.setHours(0, 0, 0, 0));
        const timeDiff = normalizedEndDate.getTime() - normalizedCurrentDate.getTime();
        const daysDiff = Math.ceil(timeDiff / (1000 * 60 * 60 * 24));
        setDaysleft(daysDiff);
      } else {
        setDaysleft(null);
      }
    }
  }, [allProfTake, WebcastReducer?.PrimeCheckResponse, AuthReducer, finalProfessionmain, finalverifyvaultmain, takeSub]);
  useLayoutEffect(() => {
    props.navigation.setOptions({ gestureEnabled: false });
  }, []);
  useEffect(() => {
    if (!isFocus || !isPrimePaymentSuccess) return;
    (async () => {
      const guestPrimeVerifyPendingRaw = await AsyncStorage.getItem(GUEST_PRIME_VERIFICATION_PENDING_KEY);
      if (guestPrimeVerifyPendingRaw === 'true') {
        await requestGuestVerificationCheck();
      }
    })().catch(error => {
      console.log('prime success verify trigger error', error);
    });
  }, [isFocus, isPrimePaymentSuccess]);
  /**
* Close guest verify modal utility.
*
* @async
* @returns {Promise<*>}
*/
  const closeGuestVerifyModal = async () => {
    setGuestVerifyModalVisible(false);
  };
  const guestVerifyEmail =
    guestVerifyData?.email ||
    guestVerifyData?.user?.email ||
    AuthReducer?.verifyResponse?.email ||
    AuthReducer?.verifyResponse?.user?.email ||
    finalverifyvaultmain?.email ||
    finalProfessionmain?.email ||
    DashboardReducer?.mainprofileResponse?.email ||
    DashboardReducer?.mainprofileResponse?.user?.email ||
    '';

  const currentVerifyUserObj = guestVerifyData || finalverifyvaultmain || finalProfessionmain || AuthReducer?.verifyResponse || DashboardReducer?.mainprofileResponse;
  const isCurrentEmailVerified = checkUserEmailVerified(currentVerifyUserObj, AuthReducer?.verifyResponse, guestVerifyData);
  const isCurrentPhoneVerified = checkUserPhoneVerified(currentVerifyUserObj, AuthReducer?.verifyResponse, guestVerifyData);
  const currentPhoneVal = extractUserPhoneValue(currentVerifyUserObj, AuthReducer?.verifyResponse, guestVerifyData);
  const isResolvedUsaLocation = Boolean(typeof isUsaCountryCode === 'function'
    ? isUsaCountryCode(resolvedIpCountryCode || nonUsaFlowState?.ipCountryCode)
    : ['US', 'USA'].includes(String(resolvedIpCountryCode || nonUsaFlowState?.ipCountryCode || '').trim().toUpperCase()));

  const guestVerifyMode = useMemo(() => {
    if (!isCurrentEmailVerified) {
      return 'verify_email';
    }
    if (isResolvedUsaLocation && !isCurrentPhoneVerified) {
      if (!currentPhoneVal) {
        return 'add_cell';
      }
      return 'verify_cell';
    }
    return 'verified';
  }, [isCurrentEmailVerified, isResolvedUsaLocation, isCurrentPhoneVerified, currentPhoneVal]);

  /**
* Proceed guest verification utility.
*
* @async
* @param {*} verifyPayload - Input value.
* @returns {Promise<*>}
*/
  const proceedGuestVerification = async verifyPayload => {
    const countryCode =
      verifyPayload?.countryCode ||
      verifyPayload?.callingCode ||
      (verifyPayload?.usa_user ? '+1' : '');
    const isEmailVerified = checkUserEmailVerified(verifyPayload, AuthReducer?.verifyResponse, guestVerifyData);
    const isPhoneVerified = checkUserPhoneVerified(verifyPayload, AuthReducer?.verifyResponse, guestVerifyData);
    const isUsaIpLocation = Boolean(
      String(resolvedIpCountryCode || '').trim().toUpperCase() === 'US' ||
      String(resolvedIpCountryCode || '').trim().toUpperCase() === 'USA' ||
      (typeof isUsaCountryCode === 'function' && isUsaCountryCode(resolvedIpCountryCode || nonUsaFlowState?.ipCountryCode))
    );
    const isNonUsaUser = !isUsaIpLocation;
    const phoneValue = extractUserPhoneValue(verifyPayload, AuthReducer?.verifyResponse, guestVerifyData);

    guestVerifyNavigationRef.current = true;
    setTimeout(() => {
      guestVerifyNavigationRef.current = false;
    }, 1200);
    await closeGuestVerifyModal();

    if (!isEmailVerified) {
      props.navigation.navigate(isNonUsaUser ? 'VerifyOTPEmail' : 'VerifyOTP', {
        nonUsaUser: isNonUsaUser,
        newMail: verifyPayload?.email,
        NewEmail: {
          email: verifyPayload?.email,
          phoneNo: phoneValue,
          phone: phoneValue,
          countryCode,
          returnDat: { ...verifyPayload, phone: phoneValue, countryCode },
          forceResend: true,
        },
        user: {
          emailid: verifyPayload?.email,
          phoneData: phoneValue,
        },
        verifyemail: {
          verifyemail: verifyPayload,
          profession: verifyPayload?.profession,
          isNonUsaUser,
        },
      });
      return;
    }

    if (isUsaIpLocation && !isPhoneVerified) {
      if (!phoneValue || String(phoneValue).trim() === '' || String(phoneValue).trim() === 'null') {
        props.navigation.navigate('AddMobile');
        return;
      }
      props.navigation.navigate('VerifyMobileOTP', {
        validPh: {
          validPh: phoneValue,
          phonecode: countryCode,
        },
        forceResend: true,
      });
      return;
    }

    try {
      await AsyncStorage.removeItem(GUEST_REGISTRATION_FLOW_KEY);
      await AsyncStorage.removeItem('IS_GUEST_CONVERTED_USER');
      await AsyncStorage.removeItem(GUEST_PRIME_VERIFICATION_PENDING_KEY);
      await AsyncStorage.setItem(GUEST_VERIFICATION_COMPLETED_KEY, 'true');
    } catch (error) {
      console.log('handleGuestVerifyAccount cleanup error', error);
    }
  };
  /**
* Handles guest verify account.
*
* @async
* @returns {Promise<*>}
*/
  const handleGuestVerifyAccount = async () => {
    const verifyPayload = guestVerifyData || finalverifyvaultmain || finalProfessionmain || AuthReducer?.verifyResponse || {};
    const token = await AsyncStorage.getItem(constants.TOKEN);
    const hasImmediateGuestContact =
      Boolean(verifyPayload?.email) &&
      Boolean(
        verifyPayload?.phone ||
        verifyPayload?.mobile ||
        verifyPayload?.phone_number ||
        verifyPayload?.user?.phone
      );

    if (token) {
      setGuestVerifyLoading(true);
      guestVerifyRequestStartedRef.current = false;
      if (!hasImmediateGuestContact) {
        setPendingGuestVerifyPayload(verifyPayload);
      }
      connectionrequest()
        .then(() => {
          dispatch(verifyRequest({ token, key: {} }));
        })
        .catch((err) => {
          setPendingGuestVerifyPayload(null);
          setGuestVerifyLoading(false);
          showErrorAlert("Please connect to internet", err);
        });
      if (hasImmediateGuestContact) {
        proceedGuestVerification(verifyPayload).catch(error => {
          console.log('handleGuestVerifyAccount immediate flow error', error);
          setGuestVerifyLoading(false);
        });
      }
      return;
    }

    await proceedGuestVerification(verifyPayload);
  };
  useEffect(() => {
    if (!pendingGuestVerifyPayload) return;
    if (AuthReducer?.status === 'Auth/verifyRequest') {
      guestVerifyRequestStartedRef.current = true;
      return;
    }
    if (!guestVerifyRequestStartedRef.current) {
      return;
    }
    if (AuthReducer?.status !== 'Auth/verifySuccess' && AuthReducer?.status !== 'Auth/verifyFailure') {
      return;
    }

    const verifyResponse = AuthReducer?.verifyResponse || {};
    const responseUser = verifyResponse?.user || {};
    const mergedVerifyPayload = {
      ...pendingGuestVerifyPayload,
      ...responseUser,
      ...verifyResponse,
      email:
        verifyResponse?.email ||
        responseUser?.email ||
        pendingGuestVerifyPayload?.email,
      phone:
        verifyResponse?.phone ||
        responseUser?.phone ||
        pendingGuestVerifyPayload?.phone,
    };

    guestVerifyRequestStartedRef.current = false;
    setPendingGuestVerifyPayload(null);
    setGuestVerifyLoading(false);
    setGuestVerifyCheckRequested(false);
    setGuestVerifyData(mergedVerifyPayload);
    proceedGuestVerification(mergedVerifyPayload).catch(error => {
      console.log('proceedGuestVerification error', error);
      setGuestVerifyLoading(false);
    });
  }, [AuthReducer?.status, AuthReducer?.verifyResponse, pendingGuestVerifyPayload]);
  useEffect(() => {
    if (!guestVerifyCheckRequested) return;
    if (AuthReducer?.status === 'Auth/verifyRequest') {
      return;
    }
    if (AuthReducer?.status !== 'Auth/verifySuccess' && AuthReducer?.status !== 'Auth/verifyFailure') {
      return;
    }
    setGuestVerifyCheckRequested(false);
  }, [guestVerifyCheckRequested, AuthReducer?.status]);
  console.log(isGuestPrimeUser ||
    showGuestPrimePrompt ||
    props?.route?.name == 'PrimeCard' ||
    isSubscriptionExpiredSync ||
    currentProfile == 'PrimeCard' ||
    exploreTrialClicked, "dgdfkjgjkjk12222", primeadd)
  return (
    <>
      <MyStatusBar
        barStyle={'light-content'}
        backgroundColor={Colorpath.Pagebg}
      />
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <SafeAreaView edges={['top', 'left', 'right']} style={{ flex: 1, backgroundColor: Colorpath.Pagebg }}>
          <View style={Platform.OS === 'android' ? { marginTop: normalize(0), paddingHorizontal: normalize(6) } : { paddingHorizontal: normalize(10) }}>
            <Image source={Imagepath.Logo} style={{ height: normalize(40), width: normalize(40) }} resizeMode="contain" />
          </View>
          <HandleTextInput showLine={showLine} nav={props.navigation} takestate={takestate} addit={addit} setFocusedInput={setFocusedInput} focusedInput={focusedInput} />
          <View style={{ flex: 1 }}>
            {shouldRenderDashboardContent ? (
              <ScrollView
                ref={dashboardScrollRef}
                style={{ flex: 1, backgroundColor: Colorpath.Pagebg }}
                contentContainerStyle={{
                  flexGrow: 1,
                  paddingBottom: homeBottomSpacing,
                }}
                scrollEventThrottle={16}
              >
                <View>
                  <View style={{ bottom: normalize(10) }}>
                    {/* {shouldShowMainAddLicenseCard ? renderMainAddLicenseCard() : null} */}
                    {shouldPreferTrialStateLicense && (!isNonUsaUser || hasLicenseNumberAndState || hasAnyLicenseData)
                      ? <StateLicense activePhysicianTrial={true} propsData={props?.route?.params} setRenewal={setRenewal} renewal={renewal} setStateid={setStateid} stateid={stateid} setTotalCred={setTotalCred} totalcard={totalcard} finalProfessionmain={finalProfessionmain} setPrimeadd={setPrimeadd} enables={enables || isSubscriptionExpiredSync} setStateCount={setStateCount} fetcheddt={normalizedFulldashbaord} stateCount={stateCount} setAddit={setAddit} addit={addit} takestate={takestate} setTakestate={setTakestate} cmecourse={cmecourse} fulldashbaord={normalizedFulldashbaord} setFulldashbaord={setFulldashbaord} />
                      : (isNonUsaUser && !hasLicenseNumberAndState && !hasAnyLicenseData && normalizedFulldashbaord.length === 0)
                        ? (isNursingFlow
                          ? <NonPhysicianCat finalProfessionmain={finalProfessionmain} setPrimeadd={setPrimeadd} enables={enables || isSubscriptionExpiredSync} setStateCount={setStateCount} fetcheddt={normalizedFulldashbaord} stateCount={stateCount} setAddit={setAddit} addit={addit} takestate={takestate} setTakestate={setTakestate} cmecourse={cmecourse} fulldashbaord={normalizedFulldashbaord} setFulldashbaord={setFulldashbaord} />
                          : <NewProfession profileType={currentProfile === 'SkipProfile' ? 'SkipProfile' : undefined} finalProfessionmain={finalProfessionmain} setPrimeadd={setPrimeadd} enables={enables || isSubscriptionExpiredSync || currentProfile === 'SkipProfile' || props?.route?.name === 'PrimeCard'} setStateCount={setStateCount} fetcheddt={normalizedFulldashbaord} stateCount={stateCount} setAddit={setAddit} addit={addit} takestate={takestate} setTakestate={setTakestate} cmecourse={cmecourse} fulldashbaord={normalizedFulldashbaord} setFulldashbaord={setFulldashbaord} />)
                      : (currentProfile === 'SkipProfile' && !hasActivePrimeMembership && !isPaidOneYearPrime)
                      ? (isPhysicianFlow
                        ? <StateLicense profileType="SkipProfile" propsData={props?.route?.params} setRenewal={setRenewal} renewal={renewal} setStateid={setStateid} stateid={stateid} setTotalCred={setTotalCred} totalcard={totalcard} finalProfessionmain={finalProfessionmain} setPrimeadd={setPrimeadd} enables={enables || isSubscriptionExpiredSync || currentProfile === 'SkipProfile' || props?.route?.name === 'PrimeCard'} setStateCount={setStateCount} fetcheddt={normalizedFulldashbaord} stateCount={stateCount} setAddit={setAddit} addit={addit} takestate={takestate} setTakestate={setTakestate} cmecourse={cmecourse} fulldashbaord={normalizedFulldashbaord} setFulldashbaord={setFulldashbaord} />
                        : isNursingFlow
                          ? <NonPhysicianCat finalProfessionmain={finalProfessionmain} setPrimeadd={setPrimeadd} enables={enables || isSubscriptionExpiredSync || currentProfile === 'SkipProfile' || props?.route?.name === 'PrimeCard'} setStateCount={setStateCount} fetcheddt={normalizedFulldashbaord} stateCount={stateCount} setAddit={setAddit} addit={addit} takestate={takestate} setTakestate={setTakestate} cmecourse={cmecourse} fulldashbaord={normalizedFulldashbaord} setFulldashbaord={setFulldashbaord} />
                          : <NewProfession profileType="SkipProfile" finalProfessionmain={finalProfessionmain} setPrimeadd={setPrimeadd} enables={enables || isSubscriptionExpiredSync || currentProfile === 'SkipProfile' || props?.route?.name === 'PrimeCard'} setStateCount={setStateCount} fetcheddt={normalizedFulldashbaord} stateCount={stateCount} setAddit={setAddit} addit={addit} takestate={takestate} setTakestate={setTakestate} cmecourse={cmecourse} fulldashbaord={normalizedFulldashbaord} setFulldashbaord={setFulldashbaord} />)
                      : shouldRenderNewProfession
                        ? <NewProfession finalProfessionmain={finalProfessionmain} setPrimeadd={setPrimeadd} enables={enables || isSubscriptionExpiredSync} setStateCount={setStateCount} fetcheddt={normalizedFulldashbaord} stateCount={stateCount} setAddit={setAddit} addit={addit} takestate={takestate} setTakestate={setTakestate} cmecourse={cmecourse} fulldashbaord={normalizedFulldashbaord} setFulldashbaord={setFulldashbaord} />
                        : ((props?.route?.name === 'PrimeCard' || isGuestPrimeUser) && !hasActivePrimeMembership && !isPaidOneYearPrime)
                          ? (isPhysicianFlow
                            ? ((exploreTrialClicked && currentProfile !== 'SkipProfile')
                              ? <StateLicense propsData={props?.route?.params} setRenewal={setRenewal} renewal={renewal} setStateid={setStateid} stateid={stateid} setTotalCred={setTotalCred} totalcard={totalcard} finalProfessionmain={finalProfessionmain} setPrimeadd={setPrimeadd} enables={enables || isSubscriptionExpiredSync} setStateCount={setStateCount} fetcheddt={normalizedFulldashbaord} stateCount={stateCount} setAddit={setAddit} addit={addit} takestate={takestate} setTakestate={setTakestate} cmecourse={cmecourse} fulldashbaord={normalizedFulldashbaord} setFulldashbaord={setFulldashbaord} />
                              : <StateLicense profileType="SkipProfile" propsData={props?.route?.params} setRenewal={setRenewal} renewal={renewal} setStateid={setStateid} stateid={stateid} setTotalCred={setTotalCred} totalcard={totalcard} finalProfessionmain={finalProfessionmain} setPrimeadd={setPrimeadd} enables={enables || isSubscriptionExpiredSync || currentProfile === 'SkipProfile' || props?.route?.name === 'PrimeCard'} setStateCount={setStateCount} fetcheddt={normalizedFulldashbaord} stateCount={stateCount} setAddit={setAddit} addit={addit} takestate={takestate} setTakestate={setTakestate} cmecourse={cmecourse} fulldashbaord={normalizedFulldashbaord} setFulldashbaord={setFulldashbaord} />)
                            : isNursingFlow
                              ? <NonPhysicianCat finalProfessionmain={finalProfessionmain} setPrimeadd={setPrimeadd} enables={enables || isSubscriptionExpiredSync || currentProfile === 'SkipProfile' || props?.route?.name === 'PrimeCard'} setStateCount={setStateCount} fetcheddt={normalizedFulldashbaord} stateCount={stateCount} setAddit={setAddit} addit={addit} takestate={takestate} setTakestate={setTakestate} cmecourse={cmecourse} fulldashbaord={normalizedFulldashbaord} setFulldashbaord={setFulldashbaord} />
                              : <NewProfession finalProfessionmain={finalProfessionmain} setPrimeadd={setPrimeadd} enables={enables || isSubscriptionExpiredSync || currentProfile === 'SkipProfile' || props?.route?.name === 'PrimeCard'} setStateCount={setStateCount} fetcheddt={normalizedFulldashbaord} stateCount={stateCount} setAddit={setAddit} addit={addit} takestate={takestate} setTakestate={setTakestate} cmecourse={cmecourse} fulldashbaord={normalizedFulldashbaord} setFulldashbaord={setFulldashbaord} />)
                          : isPhysicianFlow
                            ? <StateLicense propsData={props?.route?.params} setRenewal={setRenewal} renewal={renewal} setStateid={setStateid} stateid={stateid} setTotalCred={setTotalCred} totalcard={totalcard} finalProfessionmain={finalProfessionmain} setPrimeadd={setPrimeadd} enables={enables || isSubscriptionExpiredSync} setStateCount={setStateCount} fetcheddt={normalizedFulldashbaord} stateCount={stateCount} setAddit={setAddit} addit={addit} takestate={takestate} setTakestate={setTakestate} cmecourse={cmecourse} fulldashbaord={normalizedFulldashbaord} setFulldashbaord={setFulldashbaord} />
                            : isNursingFlow
                              ? <NonPhysicianCat finalProfessionmain={finalProfessionmain} setPrimeadd={setPrimeadd} enables={enables || isSubscriptionExpiredSync} setStateCount={setStateCount} fetcheddt={normalizedFulldashbaord} stateCount={stateCount} setAddit={setAddit} addit={addit} takestate={takestate} setTakestate={setTakestate} cmecourse={cmecourse} fulldashbaord={normalizedFulldashbaord} setFulldashbaord={setFulldashbaord} />
                              : <NewProfession finalProfessionmain={finalProfessionmain} setPrimeadd={setPrimeadd} enables={enables || isSubscriptionExpiredSync} setStateCount={setStateCount} fetcheddt={normalizedFulldashbaord} stateCount={stateCount} setAddit={setAddit} addit={addit} takestate={takestate} setTakestate={setTakestate} cmecourse={cmecourse} fulldashbaord={normalizedFulldashbaord} setFulldashbaord={setFulldashbaord} />}
                  </View>
                </View>
              </ScrollView>
            ) : (
              <View style={{
                flex: 1,
                backgroundColor: Colorpath.Pagebg,
              }}>
                <DashboardMainShimmer />
              </View>
            )}
          </View>

          {(!isPaidOneYearPrime && !freeTrail && isPrimeLocationEligible && ((((enables || hasEnables || isSubscriptionExpiredSync) && (allProfTake || hasAllProfTake)) || shouldShowPrimeStrip))) ? <View style={{
            position: 'absolute',
            height: normalize(56),
            bottom: 0,
            left: 0,
            right: 0,
            justifyContent: 'flex-end',
            alignItems: 'center',
            paddingBottom: 0,
          }}>
            <TouchableOpacity onPress={() => setPrimeadd(true)} style={{ flexDirection: "row", gap: normalize(10), justifyContent: "center", alignItems: "center", height: normalize(54), width: normalize(340), backgroundColor: "#FFEDCA", borderTopLeftRadius: normalize(25), borderTopRightRadius: normalize(25), marginBottom: normalize(-2) }}>
              <Image source={Imagepath.CrownDone} style={{ height: normalize(30), width: normalize(30), resizeMode: "contain" }} />
              <Text style={{ fontFamily: Fonts.InterSemiBold, fontSize: 16, color: "#000000", fontWeight: "bold", alignItems: "center" }}>{"Get Prime Membership"}</Text>
            </TouchableOpacity>
          </View> : (isPrimeLocationEligible && !isNonUsaUser && freeTrail && Boolean(primeTrialMessage)) ? <View
            style={{
              position: 'absolute',
              bottom: 0,
              left: 0,
              right: 0,
              justifyContent: 'flex-end',
              alignItems: 'center',
              paddingBottom: 0,
            }}
          >
            <View
              style={{
                flexDirection: 'column',
                justifyContent: 'center',
                alignItems: 'center',
                width: normalize(340),
                backgroundColor: '#FFEDCA',
                borderTopLeftRadius: normalize(25),
                borderTopRightRadius: normalize(25),
                paddingVertical: normalize(20),
                paddingHorizontal: normalize(10),
                marginBottom: normalize(-2),
              }}
            >
              <Text
                style={{
                  fontFamily: Fonts.InterSemiBold,
                  fontSize: 14,
                  color: '#000',
                  fontWeight: 'bold',
                  textAlign: 'center',
                  marginBottom: normalize(15),
                }}
              >
                {primeTrialMessage}
              </Text>

              <TouchableOpacity
                onPress={() => setPrimeadd(true)}
                activeOpacity={0.8}
                style={{
                  justifyContent: 'center',
                  alignItems: 'center',
                  height: normalize(30),
                  width: normalize(150),
                  backgroundColor: Colorpath.ButtonColr,
                  borderRadius: normalize(5),
                  bottom: normalize(5)
                }}
              >
                <Text
                  style={{
                    fontFamily: Fonts.InterBold,
                    fontWeight: 'bold',
                    fontSize: 14,
                    color: '#fff',
                    textAlign: 'center',
                  }}
                >
                  {'Subscribe Now'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
            : null}
          {(() => {
            if (isPaidOneYearPrime) {
              return null;
            }
            const userForSubCheck =
              AuthReducer?.dircetloginResponse?.user ||
              AuthReducer?.dircetloginResponse ||
              AuthReducer?.directloginResponse?.user ||
              AuthReducer?.directloginResponse ||
              DashboardReducer?.mainprofileResponse ||
              AuthReducer?.loginResponse?.user;

            const renderSubscriptionUser = String(userForSubCheck?.subscription_user || '').trim().toLowerCase();
            const renderSubscriptions = Array.isArray(userForSubCheck?.subscriptions)
              ? userForSubCheck.subscriptions
              : [];
            const isNonSubscribedUserCalc =
              renderSubscriptionUser === "non-subscribed" ||
              (!renderSubscriptionUser && renderSubscriptions.length === 0);

            const shouldShowPrimeCardActions = isGuestPrimeUser ||
              showGuestPrimePrompt ||
              isNonSubscribedUserCalc ||
              props?.route?.name == 'PrimeCard' ||
              isSubscriptionExpiredSync ||
              currentProfile == 'PrimeCard' ||
              exploreTrialClicked;

            const hasTrialSubscriptionRecord = renderSubscriptions.some(subscriptionRecord => {
              const subscriptionType = String(
                subscriptionRecord?.type ||
                subscriptionRecord?.subscription_type ||
                subscriptionRecord?.plan_type ||
                ''
              ).trim().toLowerCase();
              return subscriptionType.includes('trial') || subscriptionType.includes('free');
            });

            const hasUsedPrimeTrialRender =
              exploreTrialClicked ||
              AuthReducer?.status === 'Auth/primeTrailSuccess' ||
              (AuthReducer?.primeTrailResponse && Object.keys(AuthReducer.primeTrailResponse).length > 0) ||
              renderSubscriptionUser === "free" ||
              hasTrialSubscriptionRecord;

            const canExploreFreeTrial = !hasUsedPrimeTrialRender && !isSubscriptionExpiredSync;
            const hideDefaultPrimaryButton =
              (enables || hasEnables || isSubscriptionExpiredSync) &&
              (allProfTake || hasAllProfTake) &&
              (!isNonUsaUser || isSubscriptionExpiredSync);

            const subUserCheck = String(userForSubCheck?.subscription_user || finalProfessionmain?.subscription_user || '').trim().toLowerCase();
            const isEligibleToRenderPrimeCard = (subUserCheck === "free" || subUserCheck === "non-subscribed" || subUserCheck === "" || !subUserCheck) && (subUserCheck !== "subscribed");
            const isPrimeTrialActive = Boolean(typeof freeTrail !== 'undefined' ? freeTrail : false);
            const shouldShowOnlyGetMembership = isPrimeTrialActive || isSubscriptionExpiredSync;

            return (((typeof freeTrail !== 'undefined' ? freeTrail : false) || isSubscriptionExpiredSync || (isPrimeMembershipResolved && !hasActivePrimeMembership)) && !isAccreditationUser && isPrimeLocationEligible && ((typeof freeTrail !== 'undefined' ? freeTrail : false) || isSubscriptionExpiredSync || isEligibleToRenderPrimeCard) && (allProfTake || isPhysicianFlow || hasAllProfTake || isNonUsaUser || (typeof freeTrail !== 'undefined' ? freeTrail : false)) && primeadd && !isDrawerVisible) && <PrimeCard
              primeadd={primeadd}
              setPrimeadd={setPrimeadd}
              onDismiss={handlePrimeCardDismiss}
              primaryButtonText={shouldShowOnlyGetMembership ? 'Get Prime Membership' : (shouldShowPrimeCardActions ? (canExploreFreeTrial ? 'Explore Free Trial 30 Days' : 'Get Prime Membership') : undefined)}
              onPrimaryAction={shouldShowOnlyGetMembership ? handleGuestPrimeMembership : (shouldShowPrimeCardActions ? (canExploreFreeTrial ? handleGuestPrimeExploreTrial : handleGuestPrimeMembership) : undefined)}
              secondaryButtonText={shouldShowOnlyGetMembership ? undefined : (shouldShowPrimeCardActions && canExploreFreeTrial ? 'Get Prime Membership' : undefined)}
              onSecondaryAction={shouldShowOnlyGetMembership ? undefined : (shouldShowPrimeCardActions && canExploreFreeTrial ? handleGuestPrimeMembership : undefined)}
              showSkip={shouldShowOnlyGetMembership ? false : shouldShowPrimeCardActions}
              onSkip={isSubscriptionExpiredSync ? () => { setPrimeadd(false); AsyncStorage.setItem(PRIME_MEMBERSHIP_MODAL_SHOWN_KEY, 'true').catch(() => {}); } : (shouldShowPrimeCardActions ? handleGuestPrimeSkip : undefined)}
              hidePrimaryButton={shouldShowOnlyGetMembership ? false : (canExploreFreeTrial && hideDefaultPrimaryButton)}
            />;
          })()}

          <Modal
            isVisible={!isAccreditationUser && guestVerifyModalVisible && !isDrawerVisible && !primeadd && guestVerifyMode !== 'verified'}
            onBackdropPress={() => { }}
            onBackButtonPress={() => { }}
            animationIn="slideInUp"
            animationOut="slideOutDown"
            backdropTransitionInTiming={300}
            backdropTransitionOutTiming={0}
            useNativeDriver={Platform.OS === 'android'}
            useNativeDriverForBackdrop={Platform.OS === 'android'}
            hideModalContentWhileAnimating={true}
            style={{ justifyContent: 'flex-end', margin: 0 }}
            coverScreen={true}
            hasBackdrop={true}
            backdropColor="#000000"
            backdropOpacity={0.7}
          >
            <View
              style={{
                backgroundColor: '#FFFFFF',
                borderTopLeftRadius: normalize(24),
                borderTopRightRadius: normalize(24),
                paddingHorizontal: normalize(20),
                paddingTop: normalize(22),
                paddingBottom: Math.max(insets.bottom, normalize(18)),
              }}
            >
              <View
                style={{
                  alignSelf: 'center',
                  width: normalize(42),
                  height: normalize(4),
                  borderRadius: normalize(10),
                  backgroundColor: '#D1D5DB',
                  marginBottom: normalize(14),
                }}
              />
              <Text
                style={{
                  fontFamily: Fonts.InterBold,
                  fontSize: normalize(16),
                  color: '#111827',
                  textAlign: 'center',
                  marginBottom: normalize(12),
                }}
              >
                {'Verification Alert !'}
              </Text>
              <View
                style={{
                  height: 1,
                  backgroundColor: '#E5E7EB',
                  width: '100%',
                  marginBottom: normalize(16),
                }}
              />
              <Text
                style={{
                  fontFamily: Fonts.InterRegular,
                  fontSize: normalize(13.5),
                  color: '#374151',
                  textAlign: 'center',
                  marginBottom: normalize(20),
                  lineHeight: normalize(20),
                  paddingHorizontal: normalize(4),
                }}
              >
                {guestVerifyMode === 'add_cell' ? (
                  'Please add your cell number to access all features of your eMedEvents account.'
                ) : guestVerifyMode === 'verify_cell' ? (
                  'Please verify your cell number to access all features of your eMedEvents account.'
                ) : (
                  <>
                    {"We've sent a verification email to your registered email address "}
                    {guestVerifyEmail ? (
                      <Text
                        style={{
                          color: '#FF773D',
                          fontFamily: Fonts.InterSemiBold,
                          fontSize: normalize(13.5),
                        }}
                      >
                        {guestVerifyEmail}
                      </Text>
                    ) : null}
                    {
                      '. Please verify your account to access all features of your eMedEvents account.'
                    }
                  </>
                )}
              </Text>
              <TouchableOpacity
                onPress={handleGuestVerifyAccount}
                disabled={guestVerifyLoading}
                style={{
                  height: normalize(44),
                  borderRadius: normalize(10),
                  backgroundColor: Colorpath.ButtonColr,
                  justifyContent: 'center',
                  alignItems: 'center',
                  marginBottom: 0,
                  opacity: guestVerifyLoading ? 0.7 : 1,
                }}
              >
                <Text
                  style={{
                    fontFamily: Fonts.InterSemiBold,
                    fontSize: normalize(14),
                    color: '#FFFFFF',
                  }}
                >
                  {guestVerifyLoading
                    ? 'Please wait...'
                    : guestVerifyMode === 'add_cell'
                      ? 'Add cell number'
                      : guestVerifyMode === 'verify_cell'
                        ? 'Verify Cell Number'
                        : 'Verify your account'}
                </Text>
              </TouchableOpacity>
            </View>
          </Modal>
        </SafeAreaView>
        <Freeze freeze={freeze} />
      </KeyboardAvoidingView>
    </>

  )
}

/**
 * Main default export.
 *
 * @returns {*}
 */
export default Main
