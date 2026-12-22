/**
 * File Name: GuestUser.js
 * Module: Guest User
 * Purpose: Container screen for guest home state, Redux orchestration, and modal/checklist coordination.
 * Author: Codex
 * Created Date: 2026-06-03
 * Last Modified: 2026-06-03
 * Dependencies: react, react-native, @react-navigation/native, react-redux, ../../Utils/Helpers/NetInfo, ../../Utils/Helpers/Toast, ../../Redux/Reducers/GuestReducer, ../../Redux/Reducers/AuthReducer, ../../Redux/Reducers/CreditVaultReducer, ../../Redux/Reducers/CMEReducer, ./GuestUserView, ../../Themes/Colorpath
 */
import React, { useCallback, useContext, useEffect, useMemo, useState, useRef } from 'react';
import { useIsFocused } from '@react-navigation/native';
import { useDispatch, useSelector } from 'react-redux';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { BackHandler, InteractionManager } from 'react-native';
import Snackbar from 'react-native-snackbar';
import connectionrequest from '../../Utils/Helpers/NetInfo';
import showErrorAlert from '../../Utils/Helpers/Toast';
import { getApi } from '../../Utils/Helpers/ApiRequest';
import constants from '../../Utils/Helpers/constants';
import { getPublicIP, getCountryAndDialCode } from '../../Utils/Helpers/IPServer';
import getUserAgentJSON from '../../Utils/Helpers/UserAgent';
import { AboutusRequest, HomelistRequest } from '../../Redux/Reducers/GuestReducer';
import { clearCmeCourseData } from '../../Redux/Reducers/CMEReducer';
import { tokenSuccess } from '../../Redux/Reducers/AuthReducer';
import { mainprofileRequest } from '../../Redux/Reducers/DashboardReducer';
import GuestUserView from './GuestUserView';
import {SnowfallOverlay} from '../../Utils/Helpers/ChristmasLoader';
import { StyleSheet, View } from 'react-native';
import Colorpath from '../../Themes/Colorpath';
import { AppContext } from '../GlobalSupport/AppContext';
import IntOff from '../../Utils/Helpers/IntOff';
import { generateDeviceToken } from '../../Utils/Helpers/FirebaseToken';

/**
 * Returns state id.
 * @param {*} stateObj - Input value.
 * @returns {*}
 */
const getStateId = stateObj => stateObj?.id ?? stateObj?.state_id;

/**
 * Description: Guest user home container screen.
 * Purpose: Owns Redux integration, guest selection state, and request orchestration for the guest home flow.
 *
 * Params:
 * @param {Object} props
 *
 * Returns:
 * @returns {JSX.Element}
 *
 * Flow:
 * 1. Fetch base guest home, about-us, and state data.
 * 2. Sync checklist request state with Redux reducer statuses.
 * 3. Build a `guest` view-model for `GuestUserView`.
 * 4. Reset stale guest selections across navigation cycles.
 *
 * API Used:
 * Guest home list, about us, state list, profession vault APIs
 *
 * Redux Actions:
 * `HomelistRequest`, `AboutusRequest`, `stateRequest`, `professionvaultRequest`, `clearCmeCourseData`
 *
 * Error Handling:
 * Uses `showErrorAlert` for connectivity failures and guards checklist-open timing.
 */
const GuestUser = props => {
  const dispatch = useDispatch();
  const isFocused = useIsFocused();
  const { isConnected, addit, takestate } = useContext(AppContext);
  const GuestReducer = useSelector(state => state.GuestReducer);
  const CreditVaultReducer = useSelector(state => state.CreditVaultReducer);
  const authToken = useSelector(state => state.AuthReducer?.token);
  const memberLicensures = useSelector(state => state.DashboardReducer?.mainprofileResponse?.licensures);
  const [isSignedIn, setIsSignedIn] = useState(authToken ? true : null);

  useEffect(() => {
    if (!isFocused) return;
    let active = true;
    AsyncStorage.getItem(constants.TOKEN).then(token => {
      if (!active) return;
      setIsSignedIn(Boolean(token));
      if (token) {
        // Checkout requests read Redux auth, not Home's local signed-in flag.
        if (!authToken) dispatch(tokenSuccess(token));
        setShowGuestProfessionPopup(false);
        dispatch(mainprofileRequest({ token, key: {} }));
      }
    }).catch(error => console.warn('Unable to read Home authentication:', error));
    return () => { active = false; };
  }, [isFocused, authToken, dispatch]);

  const [profModalVisible, setProfModalVisible] = useState(false);
  const [stateModalVisible, setStateModalVisible] = useState(false);
  const [selectedProfession, setSelectedProfession] = useState('');
  const [selectedState, setSelectedState] = useState(null);
  const [stateSearchText, setStateSearchText] = useState('');
  const [cmeModalVisible, setCmeModalVisible] = useState(false);
  const [allProfessionData, setAllProfessionData] = useState(null);
  const [shouldOpenCmeChecklist, setShouldOpenCmeChecklist] = useState(false);
  const [cmeRequestKey, setCmeRequestKey] = useState('');
  const [handledCmeRequestKey, setHandledCmeRequestKey] = useState('');
  const [cmeRequestStarted, setCmeRequestStarted] = useState(false);
  const [isGuestHomeLoading, setIsGuestHomeLoading] = useState(true);
  const [handledGuestResetAt, setHandledGuestResetAt] = useState(null);
  const [guestUsaStates, setGuestUsaStates] = useState([]);
  const [isUsaUser, setIsUsaUser] = useState(true);
  const [showGuestProfessionPopup, setShowGuestProfessionPopup] = useState(false);
  const [guestDeviceData, setGuestDeviceData] = useState({
    playerSessionID: '',
    ip: '',
    country: '',
    country_name: '',
    state_name: '',
    city_name: '',
    deviceToken: '',
    email: ''
  });

  const shouldResetRef = useRef(false);
  const guestHomeRequestInFlightRef = useRef(false);
  const isExitSnackbarVisibleRef = useRef(false);
  const exitSnackbarTimeoutRef = useRef(null);
  const guestProtectedRoutes = useMemo(() => new Set([
    'Statewebcast',
    'Globalresult',
    'BrowseScreen',
    'GuestSpecialitySearch',
    'SearchScreen',
    'SearchResult',
    'SpeakerProfile',
    'CMERequirement',
    'CheckMembership',
  ]), []);

  const canUseGuestNetworkFlow = isConnected !== false;

  const navigateIfOnline = useCallback((screenName, params) => {
    if (!screenName) return false;

    if (!canUseGuestNetworkFlow && guestProtectedRoutes.has(screenName)) {
      return false;
    }

    // Home is shared by guests and members; do not mark member navigation as guest.
    const memberParams = value => {
      if (Array.isArray(value)) return value.map(memberParams);
      if (!value || typeof value !== 'object') return value;
      return Object.fromEntries(Object.entries(value).map(([key, entry]) => [
        key,
        (key === 'Realback' || key === 'guestOrigin') && entry === 'guest'
          ? undefined
          : ['isGuest', 'fromGuestSpecialitySearch', 'guestCmeFlow'].includes(key)
            ? false
            : memberParams(entry),
      ]));
    };
    let nextParams = isSignedIn ? memberParams(params) : params;
    if (isSignedIn) {
      const license = addit || memberLicensures?.[0];
      const creditData = { statid: takestate || license?.state_id, creditID: license };
      if (screenName === 'Statewebcast') {
        nextParams = {
          ...nextParams,
          webCastURL: {
            ...nextParams?.webCastURL,
            creditData: nextParams?.webCastURL?.creditData || creditData,
          },
        };
      } else if (screenName === 'Globalresult') {
        nextParams = {
          ...nextParams,
          trig: { ...nextParams?.trig, creditData: nextParams?.trig?.creditData || creditData },
        };
      }
    }
    props.navigation.navigate(screenName, nextParams);
    return true;
  }, [canUseGuestNetworkFlow, guestProtectedRoutes, props.navigation, isSignedIn, addit, takestate, memberLicensures]);

  /** Description: Resets guest-only UI state. Purpose: Prevents stale selections across navigation sessions. */
  const resetGuestSelections = useCallback(() => {
    setProfModalVisible(false);
    setStateModalVisible(false);
    setCmeModalVisible(false);
    setSelectedProfession('');
    setSelectedState(null);
    setStateSearchText('');
    setAllProfessionData(null);
    setShouldOpenCmeChecklist(false);
    setCmeRequestKey('');
    setHandledCmeRequestKey('');
    setCmeRequestStarted(false);
    dispatch(clearCmeCourseData());
  }, [dispatch]);

  useEffect(() => {
    const unsubscribeBlur = props.navigation.addListener('blur', () => {
      if (selectedProfession || selectedState) {
        shouldResetRef.current = true;
      }
    });
    const unsubscribeFocus = props.navigation.addListener('focus', () => {
      if (shouldResetRef.current) {
        resetGuestSelections();
        shouldResetRef.current = false;
      }
    });
    return () => {
      unsubscribeBlur();
      unsubscribeFocus();
    };
  }, [props.navigation, selectedProfession, selectedState, resetGuestSelections]);

  useEffect(() => {
    let hasInitialized = false;

        /**
 * Init guest data utility.
 *
 * @async
 * @returns {Promise<*>}
 */
const initGuestData = async () => {
      try {
        const signedInToken = await AsyncStorage.getItem(constants.TOKEN);
        if (signedInToken) {
          setIsSignedIn(true);
          setShowGuestProfessionPopup(false);
          return;
        }
        let guestSessionId = await AsyncStorage.getItem('PLAYERSESSION');
        if (!guestSessionId) {
          guestSessionId = String(Math.floor(10000000000 + Math.random() * 90000000000));
          await AsyncStorage.setItem('PLAYERSESSION', guestSessionId);
        }
        
        let token = '';
        try {
          token = await generateDeviceToken();
        } catch (e) {
          console.log('Firebase token error:', e);
        }

        const email = await AsyncStorage.getItem(constants.EMAIL);
        getUserAgentJSON();

        const ip = getPublicIP() || '';
        const geoInfo = await getCountryAndDialCode();
        const country = geoInfo?.country || '';

        setGuestDeviceData({
          playerSessionID: guestSessionId,
          ip: ip,
          country: country,
          country_name: geoInfo?.country_name || '',
          state_name: geoInfo?.state_name || '',
          city_name: geoInfo?.city_name || '',
          deviceToken: token,
          email: email || ''
        });

        const isPopupShown = await AsyncStorage.getItem('GUEST_PROFESSION_POPUP_SHOWN');
        if (isPopupShown !== 'true') {
          setShowGuestProfessionPopup(true);
        }
      } catch (err) {
        console.log('Error initializing guest data:', err);
      }
    };

    const initializeAfterTransition = () => {
      if (!isFocused || hasInitialized) return;
      hasInitialized = true;
      initGuestData();
    };

    if (!isFocused) return undefined;

    const unsubscribe = typeof props.navigation?.addListener === 'function'
      ? props.navigation.addListener('transitionEnd', event => {
          if (!event?.data?.closing) {
            initializeAfterTransition();
          }
        })
      : null;

    // Reset navigation may not emit transitionEnd; wait for rendering/animations.
    const task = InteractionManager.runAfterInteractions(initializeAfterTransition);

    return () => {
      task.cancel();
      if (typeof unsubscribe === 'function') {
        unsubscribe();
      }
    };
  }, [isFocused, props.navigation]);

  useEffect(() => {
    if (!isFocused) return undefined;

    const resetExitPrompt = () => {
      isExitSnackbarVisibleRef.current = false;
      if (exitSnackbarTimeoutRef.current) {
        clearTimeout(exitSnackbarTimeoutRef.current);
        exitSnackbarTimeoutRef.current = null;
      }
    };

    const exitApp = () => {
      resetExitPrompt();
      BackHandler.exitApp();
    };

    const onBackPress = () => {
      if (isExitSnackbarVisibleRef.current) {
        exitApp();
        return true;
      }

      isExitSnackbarVisibleRef.current = true;
      Snackbar.show({
        text: 'Press back again to exit',
        duration: Snackbar.LENGTH_LONG,
        backgroundColor: '#2C2C2C',
        textColor: '#FFFFFF',
        action: {
          text: 'EXIT',
          textColor: '#D87AF6',
          onPress: exitApp,
        },
      });
      exitSnackbarTimeoutRef.current = setTimeout(resetExitPrompt, 3000);
      return true;
    };

    const backHandler = BackHandler.addEventListener('hardwareBackPress', onBackPress);
    return () => {
      backHandler.remove();
      resetExitPrompt();
    };
  }, [isFocused]);

  useEffect(() => {
    let isMounted = true;

        /**
 * Fetch guest usa states utility.
 *
 * @async
 * @returns {Promise<*>}
 */
const fetchGuestUsaStates = async () => {
      if (!canUseGuestNetworkFlow) {
        if (isMounted) {
          setGuestUsaStates([]);
          setIsUsaUser(true);
        }
        return;
      }

      try {
        getUserAgentJSON();
        await connectionrequest();
        const geoInfo = await getCountryAndDialCode();
        const countryCode = geoInfo?.country || 'US';
        const isUsa = countryCode === 'US';

        if (isMounted) {
          setIsUsaUser(isUsa);
        }

        if (isUsa) {
          const response = await getApi('master/states?country_id=1');
          const states = Array.isArray(response?.data?.states) ? response.data.states : [];
          if (isMounted) {
            setGuestUsaStates(states);
          }
        } else {
          if (isMounted) {
            setGuestUsaStates([]);
          }
        }
      } catch (err) {
        if (isMounted) {
          setGuestUsaStates([]);
          setIsUsaUser(true);
        }
        console.warn('Failed to fetch guest USA states:', err);
      }
    };

    fetchGuestUsaStates();

    return () => {
      isMounted = false;
    };
  }, [canUseGuestNetworkFlow]);

  useEffect(() => {
    if (
      shouldOpenCmeChecklist &&
      cmeRequestKey &&
      cmeRequestStarted &&
      handledCmeRequestKey !== cmeRequestKey &&
      CreditVaultReducer?.status === 'CreditVault/professionvaultSuccess'
    ) {
      setAllProfessionData(CreditVaultReducer?.professionvaultResponse);
      setCmeModalVisible(true);
      setHandledCmeRequestKey(cmeRequestKey);
      setShouldOpenCmeChecklist(false);
      setCmeRequestStarted(false);
    }
  }, [
    CreditVaultReducer?.status,
    CreditVaultReducer?.professionvaultResponse,
    cmeRequestKey,
    cmeRequestStarted,
    handledCmeRequestKey,
    shouldOpenCmeChecklist,
  ]);

  useEffect(() => {
    if (
      shouldOpenCmeChecklist &&
      cmeRequestKey &&
      CreditVaultReducer?.status === 'CreditVault/professionvaultRequest'
    ) {
      setCmeRequestStarted(true);
    }
  }, [CreditVaultReducer?.status, cmeRequestKey, shouldOpenCmeChecklist]);

  useEffect(() => {
    if (!isFocused) return;
    if (!canUseGuestNetworkFlow) {
      guestHomeRequestInFlightRef.current = false;
      setIsGuestHomeLoading(false);
      return;
    }
    setIsGuestHomeLoading(true);
    guestHomeRequestInFlightRef.current = true;
    connectionrequest()
      .then(() => {
        dispatch(HomelistRequest({ is_mobile: 1 }));
        dispatch(AboutusRequest({}));
      })
      .catch(err => {
        guestHomeRequestInFlightRef.current = false;
        setIsGuestHomeLoading(false);
        console.log('Guest home list request failed', err);
      });
  }, [canUseGuestNetworkFlow, dispatch, isFocused]);
  useEffect(() => {
    if (GuestReducer?.status === 'Guest/HomelistRequest' && guestHomeRequestInFlightRef.current) {
      setIsGuestHomeLoading(true);
      return;
    }
    if (
      guestHomeRequestInFlightRef.current &&
      (
        GuestReducer?.status === 'Guest/HomelistSuccess' ||
        GuestReducer?.status === 'Guest/HomelistFailure'
      )
    ) {
      guestHomeRequestInFlightRef.current = false;
      setIsGuestHomeLoading(false);
    }
  }, [GuestReducer?.status]);

  useEffect(() => {
    const resetAt = props?.route?.params?.resetGuestSelectionsAt;
    if (!isFocused || !resetAt || handledGuestResetAt === resetAt) return;

    resetGuestSelections();
    setHandledGuestResetAt(resetAt);
    props.navigation.setParams({ resetGuestSelectionsAt: null });
  }, [
    handledGuestResetAt,
    isFocused,
    props.navigation,
    props?.route?.params?.resetGuestSelectionsAt,
    resetGuestSelections,
  ]);

  useEffect(() => {
    const stateId = getStateId(selectedState);
    if (shouldOpenCmeChecklist && selectedProfession && stateId != null) {
      const didNavigate = navigateIfOnline('CMERequirement', {
        initialState: selectedState,
        initialProfession: selectedProfession,
      });
      if (didNavigate) {
        resetGuestSelections();
      }
    }
  }, [navigateIfOnline, selectedProfession, selectedState, shouldOpenCmeChecklist, resetGuestSelections]);

  /** Description: Opens the featured activity detail screen. Purpose: Centralizes guest activity routing. */
  const openFeaturedActivity = detailpageUrl => {
    if (!canUseGuestNetworkFlow) return;
    if (!detailpageUrl) return;
    const slug = String(detailpageUrl).split('/').pop();
    if (!slug) return;
    navigateIfOnline('Statewebcast', {
      webCastURL: { webCastURL: slug, shareUrl: detailpageUrl, detailpage_url: detailpageUrl, Realback: 'guest' },
    });
  };

  const guestNavigation = useMemo(() => ({
    ...props.navigation,
        /**
 * Navigate helper.
 * @param {*} screenName - Input value.
 * @param {*} params - Input value.
 * @returns {*}
 */
navigate: (screenName, params) => navigateIfOnline(screenName, params),
  }), [navigateIfOnline, props.navigation]);

  const homeData =
    GuestReducer?.HomelistResponse?.data && typeof GuestReducer?.HomelistResponse?.data === 'object'
      ? GuestReducer?.HomelistResponse?.data
      : GuestReducer?.HomelistResponse || {};
  const aboutUsData =
    GuestReducer?.AboutusResponse?.data && typeof GuestReducer?.AboutusResponse?.data === 'object'
      ? GuestReducer?.AboutusResponse?.data
      : GuestReducer?.AboutusResponse || {};

  const stateList = guestUsaStates;
  const deepLinkUrl = props?.route?.params?.deepLinkUrl || props?.route?.params?.url || null;
  const deepLinkTitle = props?.route?.params?.title || props?.route?.params?.conferenceTitle || null;

  const guest = {
    navigation: guestNavigation,
    deepLinkUrl,
    deepLinkTitle,
    homeData,
    aboutUsData,
    homeStatus: GuestReducer?.status,
    isGuestHomeLoading,
    stateList,
    isUsaUser,
    isSignedIn,
    selectedProfession,
    selectedState,
    stateSearchText,
    setStateSearchText,
    profModalVisible,
    setProfModalVisible,
    stateModalVisible,
    setStateModalVisible,
        /**
 * Handles profession select.
 * @param {*} prof - Input value.
 * @returns {void}
 */
handleProfessionSelect: prof => {
      setHandledCmeRequestKey('');
      setCmeRequestStarted(false);
      setShouldOpenCmeChecklist(true);
      setSelectedProfession(prof);
      setProfModalVisible(false);
    },
        /**
 * Handles state select.
 * @param {*} stateObj - Input value.
 * @param {*} source - Input value.
 * @returns {void}
 */
handleStateSelect: (stateObj, source) => {
      if (source === 'profile') {
        setHandledCmeRequestKey('');
        setCmeRequestStarted(false);
      }
      setShouldOpenCmeChecklist(source === 'profile');
      setSelectedState(stateObj);
      setStateModalVisible(false);
      setStateSearchText('');
    },
        /**
 * Handles state press.
 * @returns {void}
 */
handleStatePress: () => {
      setStateSearchText('');
      setStateModalVisible(true);
    },
    cmeModalVisible,
    allProfessionData,
    setAllProfessionData,
    allProfession: selectedProfession,
    certificatedata: { state_id: getStateId(selectedState) },
        /**
 * On cmeclose utility.
 * @returns {*}
 */
onCMEClose: () => setCmeModalVisible(false),
        /**
 * On saved utility.
 * @returns {*}
 */
onSaved: () => setCmeModalVisible(false),
    cmeRealback: isSignedIn ? undefined : 'guest',
    onFeaturedActivityPress: openFeaturedActivity,
    showGuestProfessionPopup,
    setShowGuestProfessionPopup,
    guestDeviceData,
  };

  return (
    <View style={styles.container}>
      {canUseGuestNetworkFlow ? <GuestUserView guest={guest} /> : <IntOff />}
      {isFocused && canUseGuestNetworkFlow && <SnowfallOverlay />}
    </View>
  );
};

/**
 * Styles value.
 * @returns {*}
 */
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colorpath.Pagebg,
  },
});

/**
 * Guest user default export.
 *
 * @returns {*}
 */
export default GuestUser;
