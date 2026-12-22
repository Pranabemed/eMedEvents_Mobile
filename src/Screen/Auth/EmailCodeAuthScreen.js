import SeasonalLogo from '../../Components/SeasonalLogo';
import React, {
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  ActivityIndicator,
  Animated,
  AppState,
  BackHandler,
  Easing,
  Image,
  InteractionManager,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { CommonActions, useIsFocused } from '@react-navigation/native';
import { SafeAreaView } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useDispatch, useSelector } from 'react-redux';
import Feather from 'react-native-vector-icons/Feather';
import TickMark from 'react-native-vector-icons/Ionicons';

import MyStatusBar from '../../Utils/MyStatusBar';
import Colorpath from '../../Themes/Colorpath';
import Fonts from '../../Themes/Fonts';
import Imagepath from '../../Themes/Imagepath';
import normalize from '../../Utils/Helpers/Dimen';
import Buttons from '../../Components/Button';
import InputField from '../../Components/CellInput';
import Loader from '../../Utils/Helpers/Loader';
import connectionrequest from '../../Utils/Helpers/NetInfo';
import showErrorAlert from '../../Utils/Helpers/Toast';
import { generateDeviceToken } from '../../Utils/Helpers/FirebaseToken';
import { getCountryAndDialCode } from '../../Utils/Helpers/IPServer';
import { loadGuestSignupDraft } from '../../Utils/Helpers/GuestSignupDraft';
import { isNonUsaAccount, isUsaCountryCode } from '../../Utils/Helpers/nonUsaFlow';
import { isUsCountry } from '../../Utils/Helpers/ApplicableCountry';
import {
  authCodeConfirmSendRequest,
  authCodeConfirmVerifyRequest,
  authCodeSendRequest,
  authCodeSignupRequest,
  authCodeVerifyRequest,
  chooseStatecardRequest,
  clearAuthCodeState,
  clearEmailexistState,
  countryRequest,
  emailexistRequest,
  professionRequest,
  specializationRequest,
} from '../../Redux/Reducers/AuthReducer';
import {
  dashboardRequest,
  mainprofileRequest,
} from '../../Redux/Reducers/DashboardReducer';
import { AppContext } from '../GlobalSupport/AppContext';
import {
  formatSignupPhone,
  GENERIC_AUTH_ERROR,
  isEmailLike,
  normalizeName,
  tooManyRequestsMessage,
  US_COUNTRY_ID,
  usDigits,
  validateEmailInput,
  validateNameInput,
  validateSignupPhone,
} from '../../Utils/Helpers/AuthCodeHelpers';
import {
  checkEmailOtpLimit,
  formatLimitCountdown,
  recordEmailOtpResult,
} from '../../Utils/Helpers/emailOtpLimits';
import SearchableSelectModal from './SearchableSelectModal';
import styles from './EmailCodeAuth.styles';

const OTP_LENGTH = 6;
const RESEND_COOLDOWN_SECONDS = 30;

const PROMPT_TYPES = ['verify_phone', 'confirm_email'];

const PROMPT_COPY = {
  verify_phone: {
    title: 'Sign in faster next time',
    sub: 'Verify your mobile number to get sign-in codes by text. You can skip this.',
    codeSent: to => `Enter the code we texted to ${to}.`,
    verifiedMsg: 'Thank you. Your phone number is verified.',
  },
  confirm_email: {
    title: 'Confirm your email',
    sub: 'You signed in with a code sent by text. Confirm your email address too, so we can reach you there. You can skip this.',
    codeSent: to => `Enter the code we sent to ${to}.`,
    verifiedMsg: 'Thank you. Your email address is confirmed.',
  },
};

const SERVER_FIELD_MAP = {
  first_name: 'firstName',
  last_name: 'lastName',
  country_id: 'country',
  phone: 'phone',
  profession: 'profession',
  speciality_ids: 'speciality',
  terms_accepted: 'terms',
};

const isPhysicianDegreeProf = user => {
  const prof = String(user?.profession || '').trim();
  const type = String(user?.profession_type || user?.designation || '').trim();
  const combined = (type && !prof.includes('-') ? `${prof} - ${type}` : prof)
    .toLowerCase()
    .replace(/\s+/g, '');
  return ['physician-md', 'physician-do', 'physician-dpm', 'md', 'do', 'dpm'].includes(
    combined,
  );
};

const hasValidLicensureList = list =>
  Array.isArray(list) &&
  list.some(item => Boolean(String(item?.license_number || '').trim()));

const findMatchingCountry = (list, geo) => {
  if (!Array.isArray(list) || !list.length || !geo) return null;
  const code = String(
    geo.country || geo.country_code || geo.countryCode || '',
  )
    .trim()
    .toUpperCase();
  const name = String(geo.country_name || geo.countryName || '')
    .trim()
    .toLowerCase();

  const directMatch = list.find(c => {
    const itemCodes = [c.sortname, c.country_code, c.code, c.iso2]
      .filter(Boolean)
      .map(v => String(v).trim().toUpperCase());
    const itemNames = [c.name, c.country_name]
      .filter(Boolean)
      .map(v => String(v).trim().toLowerCase());
    return (
      (code && itemCodes.includes(code)) ||
      (name && itemNames.includes(name))
    );
  });
  if (directMatch) return directMatch;

  if (isUsaCountryCode(code) || isUsaCountryCode(name)) {
    return (
      list.find(c => String(c.id) === US_COUNTRY_ID || isUsCountry(c)) || null
    );
  }
  return null;
};

const EmailCodeAuthScreen = ({ navigation, route, initialMode = 'signin' }) => {
  const dispatch = useDispatch();
  const isFocused = useIsFocused();
  const AuthReducer = useSelector(state => state.AuthReducer);
  const DashboardReducer = useSelector(state => state.DashboardReducer);
  const appContext = useContext(AppContext) || {};
  const setGtprof = appContext.setGtprof;

  const [step, setStep] = useState('email'); // 'email' | 'code' | 'signup' | 'prompt'
  const progressAnim = useRef(new Animated.Value(0.33)).current;

  useEffect(() => {
    const targetProgress =
      step === 'email'
        ? 0.33
        : step === 'code'
        ? 0.66
        : step === 'signup'
        ? 0.9
        : 1;
    Animated.timing(progressAnim, {
      toValue: targetProgress,
      duration: 240,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    }).start();
  }, [step, progressAnim]);

  // Step 1: Email
  const [email, setEmail] = useState(
    String(route?.params?.email || '').trim(),
  );
  const [emailError, setEmailError] = useState('');
  const [emailNotice, setEmailNotice] = useState('');
  const [emailTouched, setEmailTouched] = useState(
    Boolean(route?.params?.email),
  );
  const emailTouchedRef = useRef(Boolean(route?.params?.email));

  // Step 2: 6-box single-digit Email OTP
  const [otpDigits, setOtpDigits] = useState(() => Array(OTP_LENGTH).fill(''));
  const [focusedOtpIndex, setFocusedOtpIndex] = useState(0);
  const [otpMinutes, setOtpMinutes] = useState(5);
  const [otpError, setOtpError] = useState('');
  const [otpInfo, setOtpInfo] = useState('');
  const [resendCooldown, setResendCooldown] = useState(0);
  const [emailLimitSeconds, setEmailLimitSeconds] = useState(0);
  const [emailLimitMode, setEmailLimitMode] = useState(null); // 'pause' | 'resend' | null
  const emailLimitUntilRef = useRef(0);
  const emailLimitModeRef = useRef(null);
  const emailLimitTimerRef = useRef(null);
  const otpRefs = useRef([]);

  // Step 3: Short Signup Form
  const [signupTicket, setSignupTicket] = useState('');
  const [usFieldsDefault, setUsFieldsDefault] = useState(false);
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [countryId, setCountryId] = useState('');
  const [profession, setProfession] = useState('');
  const [specialityId, setSpecialityId] = useState('');
  const [phone, setPhone] = useState('');
  const [phoneExistsError, setPhoneExistsError] = useState('');
  const [termsAccepted, setTermsAccepted] = useState(true);
  const [acceptUpdates, setAcceptUpdates] = useState(true);
  const [signupErrors, setSignupErrors] = useState({});
  const [signupFormError, setSignupFormError] = useState('');
  const [activePicker, setActivePicker] = useState(null);

  const [fcmToken, setFcmToken] = useState('');
  const [pendingSignedInUser, setPendingSignedInUser] = useState(null);
  const [detectedGeo, setDetectedGeo] = useState(null);
  const detectedGeoRef = useRef(null);

  // Optional Step 4: Post-auth prompt ('verify_phone' | 'confirm_email')
  const [promptType, setPromptType] = useState('verify_phone');
  const [promptPhase, setPromptPhase] = useState('start'); // 'start' | 'number' | 'code'
  const [promptPhone, setPromptPhone] = useState('');
  const [promptSentPhone, setPromptSentPhone] = useState('');
  const [promptSentTo, setPromptSentTo] = useState('');
  const [promptOtpDigits, setPromptOtpDigits] = useState(() =>
    Array(OTP_LENGTH).fill(''),
  );
  const [focusedPromptOtpIndex, setFocusedPromptOtpIndex] = useState(0);
  const [promptMinutes, setPromptMinutes] = useState(5);
  const [promptError, setPromptError] = useState('');
  const [promptInfo, setPromptInfo] = useState('');
  const [promptResendCooldown, setPromptResendCooldown] = useState(0);
  const promptOtpRefs = useRef([]);

  // Track requests initiated by this screen instance so stale Redux replies are ignored
  const sendModeRef = useRef(null); // 'initial' | 'resend' | null
  const sendEmailRef = useRef('');
  const verifyEmailRef = useRef('');
  const sendPendingRef = useRef(false);
  const verifyPendingRef = useRef(false);
  const signupPendingRef = useRef(false);
  const confirmSendModeRef = useRef(null); // 'initial' | 'resend' | null
  const confirmSendPendingRef = useRef(false);
  const confirmVerifyPendingRef = useRef(false);
  const pendingPromptReplyRef = useRef(null);
  const pendingPromptPhoneRef = useRef('');
  const postLoginCheckRef = useRef(false);
  const pendingSignedInUserRef = useRef(null);
  const stateCardSettledRef = useRef(false);
  const profileSettledRef = useRef(false);
  const countryTouchedRef = useRef(false);
  const savedPrefillTriedRef = useRef(false);
  const savedDraftSpecialtyRef = useRef(null);
  const prevStatusRef = useRef('');
  const checkedPhoneRef = useRef('');

  const countries = useMemo(
    () => AuthReducer?.countryResponse?.countries || [],
    [AuthReducer?.countryResponse],
  );

  const professions = useMemo(() => {
    const raw = AuthReducer?.professionResponse?.profession_credentials;
    if (!raw) return [];
    return Array.isArray(raw) ? raw : Object.values(raw);
  }, [AuthReducer?.professionResponse]);

  const specialities = useMemo(() => {
    const raw = AuthReducer?.specializationResponse?.specialities;
    if (!raw) return [];
    return Array.isArray(raw) ? raw : Object.values(raw);
  }, [AuthReducer?.specializationResponse]);

  const selectedCountry = useMemo(
    () => countries.find(c => String(c.id) === String(countryId)),
    [countries, countryId],
  );
  const isUS = selectedCountry
    ? isUsCountry(selectedCountry)
    : countryId === US_COUNTRY_ID ||
      (!countryId &&
        (usFieldsDefault ||
          isUsaCountryCode(
            detectedGeo?.country || detectedGeo?.country_code,
          ) ||
          isUsaCountryCode(
            detectedGeo?.country_name || detectedGeo?.countryName,
          )));
  const selectedSpeciality = useMemo(
    () => specialities.find(s => String(s.id) === String(specialityId)),
    [specialities, specialityId],
  );

  const isSendingCode = AuthReducer?.status === 'Auth/authCodeSendRequest';
  const isVerifyingCode = AuthReducer?.status === 'Auth/authCodeVerifyRequest';
  const isSubmittingSignup = AuthReducer?.status === 'Auth/authCodeSignupRequest';
  const isConfirmSending =
    AuthReducer?.status === 'Auth/authCodeConfirmSendRequest';
  const isConfirmVerifying =
    AuthReducer?.status === 'Auth/authCodeConfirmVerifyRequest';
  const isCountriesLoading = AuthReducer?.status === 'Auth/countryRequest';
  const isProfessionsLoading = AuthReducer?.status === 'Auth/professionRequest';
  const isSpecialitiesLoading =
    AuthReducer?.status === 'Auth/specializationRequest';

  useLayoutEffect(() => {
    navigation?.setOptions?.({ gestureEnabled: false });
  }, [navigation]);

  const startEmailLimitTimer = useCallback((seconds, mode = 'pause') => {
    if (emailLimitTimerRef.current) {
      clearInterval(emailLimitTimerRef.current);
      emailLimitTimerRef.current = null;
    }
    if (!seconds || seconds <= 0) {
      emailLimitUntilRef.current = 0;
      emailLimitModeRef.current = null;
      setEmailLimitSeconds(0);
      setEmailLimitMode(null);
      return;
    }
    const until = Date.now() + seconds * 1000;
    emailLimitUntilRef.current = until;
    emailLimitModeRef.current = mode;
    setEmailLimitMode(mode);
    setEmailLimitSeconds(Math.ceil(seconds));
    emailLimitTimerRef.current = setInterval(() => {
      const remaining = Math.max(0, Math.ceil((until - Date.now()) / 1000));
      setEmailLimitSeconds(remaining);
      if (remaining <= 0) {
        clearInterval(emailLimitTimerRef.current);
        emailLimitTimerRef.current = null;
        emailLimitUntilRef.current = 0;
        emailLimitModeRef.current = null;
        setEmailLimitMode(null);
      }
    }, 1000);
  }, []);

  useEffect(() => {
    return () => {
      if (emailLimitTimerRef.current) {
        clearInterval(emailLimitTimerRef.current);
        emailLimitTimerRef.current = null;
      }
      dispatch(clearAuthCodeState());
      dispatch(clearEmailexistState());
    };
  }, [dispatch]);

  // Pre-fill email from route params or guest signup draft
  useEffect(() => {
    const paramEmail = String(route?.params?.email || '').trim();
    if (paramEmail && !emailTouchedRef.current) {
      setEmail(paramEmail);
      return;
    }
    if (emailTouchedRef.current) return;
    loadGuestSignupDraft()
      .then(draft => {
        if (!emailTouchedRef.current && draft?.email) {
          setEmail(draft.email);
        }
      })
      .catch(() => {});
  }, [route?.params?.email]);

  // Refresh live IP geolocation on focus and foreground return so VPN changes update PUBLIC_IP
  useEffect(() => {
    if (!isFocused) return undefined;
    let active = true;
    const refreshGeo = () => {
      getCountryAndDialCode({ forceRefresh: true })
        .then(geo => {
          if (active && geo?.country) {
            detectedGeoRef.current = geo;
            setDetectedGeo(geo);
          }
        })
        .catch(() => {});
    };
    refreshGeo();
    let prevAppState = AppState.currentState;
    const sub = AppState.addEventListener?.('change', nextState => {
      if (nextState === 'active' && prevAppState !== 'active') {
        refreshGeo();
      }
      prevAppState = nextState;
    });
    return () => {
      active = false;
      sub?.remove?.();
    };
  }, [isFocused]);

  // Request notifications only after the sign-in screen has landed.
  useEffect(() => {
    if (!isFocused) return;
    let active = true;
    let started = false;
    let transitioning = false;
    let task;
    const requestAfterLanding = () => {
      if (!active || started || transitioning) return;
      started = true;
      task = InteractionManager.runAfterInteractions(() => {
        if (!active || navigation?.isFocused?.() === false) return;
        generateDeviceToken()
          .then(token => {
            if (active && token) setFcmToken(token);
          })
          .catch(() => {});
      });
    };
    const unsubscribeStart = navigation?.addListener?.('transitionStart', () => {
      transitioning = true;
    });
    const unsubscribeEnd = navigation?.addListener?.('transitionEnd', event => {
      if (event?.data?.closing) return;
      transitioning = false;
      requestAfterLanding();
    });
    // Initial/reset routes may appear without emitting a transition event.
    const fallback = setTimeout(requestAfterLanding, 700);
    return () => {
      active = false;
      clearTimeout(fallback);
      task?.cancel();
      unsubscribeStart?.();
      unsubscribeEnd?.();
    };
  }, [isFocused, navigation]);

  // Resend cooldown timer
  useEffect(() => {
    if (resendCooldown <= 0) return undefined;
    const timer = setTimeout(() => {
      setResendCooldown(prev => Math.max(0, prev - 1));
    }, 1000);
    return () => clearTimeout(timer);
  }, [resendCooldown]);

  useEffect(() => {
    if (promptResendCooldown <= 0) return undefined;
    const timer = setTimeout(() => {
      setPromptResendCooldown(prev => Math.max(0, prev - 1));
    }, 1000);
    return () => clearTimeout(timer);
  }, [promptResendCooldown]);

  const resetToEmailStep = useCallback(
    noticeMessage => {
      Keyboard.dismiss();
      sendModeRef.current = null;
      sendEmailRef.current = '';
      verifyEmailRef.current = '';
      sendPendingRef.current = false;
      verifyPendingRef.current = false;
      startEmailLimitTimer(0);
      setResendCooldown(0);
      signupPendingRef.current = false;
      confirmSendModeRef.current = null;
      confirmSendPendingRef.current = false;
      confirmVerifyPendingRef.current = false;
      pendingPromptReplyRef.current = null;
      pendingPromptPhoneRef.current = '';
      postLoginCheckRef.current = false;
      pendingSignedInUserRef.current = null;
      stateCardSettledRef.current = false;
      profileSettledRef.current = false;
      setPendingSignedInUser(null);
      setOtpError('');
      setOtpInfo('');
      setOtpDigits(Array(OTP_LENGTH).fill(''));
      setSignupTicket('');
      setUsFieldsDefault(false);
      setCountryId('');
      countryTouchedRef.current = false;
      setSignupFormError('');
      setSignupErrors({});
      setPhoneExistsError('');
      setPromptType('verify_phone');
      setPromptPhase('start');
      setPromptPhone('');
      setPromptSentPhone('');
      setPromptSentTo('');
      setPromptOtpDigits(Array(OTP_LENGTH).fill(''));
      setPromptError('');
      setPromptInfo('');
      setPromptResendCooldown(0);
      setEmailError('');
      setEmailNotice(noticeMessage || '');
      checkedPhoneRef.current = '';
      dispatch(clearEmailexistState());
      setStep('email');
    },
    [dispatch, startEmailLimitTimer],
  );

  const handleSignedInReply = useCallback(
    reply => {
      const user = reply?.user;
      if (
        user?.is_organizer === true ||
        user?.is_organizer === 1 ||
        user?.is_organizer === '1'
      ) {
        resetToEmailStep(
          'Organizer accounts are managed on the eMedEvents website (emedevents.com).',
        );
        return;
      }

      if (!reply?.token || !user) {
        resetToEmailStep(GENERIC_AUTH_ERROR);
        return;
      }

      if (PROMPT_TYPES.includes(reply?.prompt)) {
        Keyboard.dismiss();
        pendingPromptReplyRef.current = reply;
        pendingPromptPhoneRef.current = '';
        confirmSendModeRef.current = null;
        confirmSendPendingRef.current = false;
        confirmVerifyPendingRef.current = false;
        setPromptType(reply.prompt);
        setPromptPhase('start');
        setPromptPhone('');
        setPromptSentPhone('');
        setPromptSentTo('');
        setPromptOtpDigits(Array(OTP_LENGTH).fill(''));
        setPromptMinutes(5);
        setPromptError('');
        setPromptInfo('');
        setPromptResendCooldown(0);
        setStep('prompt');
        return;
      }

      startSignedInFlow(reply);
    },
    [resetToEmailStep, startSignedInFlow],
  );

  const handleSkipPrompt = useCallback(() => {
    Keyboard.dismiss();
    confirmSendModeRef.current = null;
    confirmSendPendingRef.current = false;
    confirmVerifyPendingRef.current = false;
    const reply = pendingPromptReplyRef.current;
    pendingPromptReplyRef.current = null;
    pendingPromptPhoneRef.current = '';
    if (reply) {
      startSignedInFlow(reply);
    } else {
      resetToEmailStep('');
    }
  }, [resetToEmailStep, startSignedInFlow]);

  const handleBackNavigation = useCallback(() => {
    Keyboard.dismiss();
    if (step === 'prompt') {
      handleSkipPrompt();
      return true;
    }
    if (step === 'code' || step === 'signup') {
      resetToEmailStep('');
      return true;
    }
    if (navigation?.canGoBack?.()) {
      navigation.goBack();
    } else {
      navigation?.navigate?.('Onboard');
    }
    return true;
  }, [step, navigation, resetToEmailStep, handleSkipPrompt]);

  useEffect(() => {
    const sub = BackHandler.addEventListener(
      'hardwareBackPress',
      handleBackNavigation,
    );
    return () => sub.remove();
  }, [handleBackNavigation]);

  const goToGuestPage = useCallback(async () => {
    Keyboard.dismiss();
    try {
      const session = await AsyncStorage.getItem('PLAYERSESSION');
      if (!session) {
        const guestSessionId = String(
          Math.floor(10000000000 + Math.random() * 90000000000),
        );
        await AsyncStorage.setItem('PLAYERSESSION', guestSessionId);
      }
      navigation.dispatch(
        CommonActions.reset({
          index: 0,
          routes: [{ name: 'GuestUser' }],
        }),
      );
    } catch (_) {
      navigation?.navigate?.('Onboard');
    }
  }, [navigation]);

  const getDeviceTokenSafe = useCallback(async () => {
    if (fcmToken) return fcmToken;
    try {
      const fresh = await generateDeviceToken();
      if (fresh) setFcmToken(fresh);
      return fresh || '';
    } catch (_) {
      return '';
    }
  }, [fcmToken]);

  const startSignedInFlow = useCallback(
    reply => {
      const user = reply?.user;
      if (
        user?.is_organizer === true ||
        user?.is_organizer === 1 ||
        user?.is_organizer === '1'
      ) {
        resetToEmailStep(
          'Organizer accounts are managed on the eMedEvents website (emedevents.com).',
        );
        return;
      }

      if (!reply?.token || !user) {
        resetToEmailStep(GENERIC_AUTH_ERROR);
        return;
      }

      const tokenObj = { token: reply.token, key: {} };
      dispatch(mainprofileRequest(tokenObj));
      dispatch(dashboardRequest(tokenObj));

      if (isNonUsaAccount(user) || !isPhysicianDegreeProf(user)) {
        setGtprof?.(false);
        navigation.dispatch(
          CommonActions.reset({
            index: 0,
            routes: [{ name: 'TabNav' }],
          }),
        );
        return;
      }

      if (hasValidLicensureList(user?.licensures)) {
        setGtprof?.(true);
        navigation.dispatch(
          CommonActions.reset({
            index: 0,
            routes: [{ name: 'TabNav' }],
          }),
        );
        return;
      }

      // Wait for NPI state-card + mainprofile checks before choosing TabNav vs CreateStateInfor
      pendingSignedInUserRef.current = user;
      stateCardSettledRef.current = false;
      profileSettledRef.current = false;
      postLoginCheckRef.current = true;
      setPendingSignedInUser(user);
      dispatch(chooseStatecardRequest(tokenObj));
    },
    [dispatch, navigation, resetToEmailStep, setGtprof],
  );

  // Watch AuthReducer for auth-code saga replies
  useEffect(() => {
    const status = AuthReducer?.status || '';
    if (!status || status === prevStatusRef.current) return;
    prevStatusRef.current = status;

    if (status === 'Auth/authCodeSendSuccess' && sendModeRef.current) {
      const mode = sendModeRef.current;
      const targetEmail = sendEmailRef.current || email.trim();
      sendModeRef.current = null;
      sendPendingRef.current = false;
      const reply = AuthReducer?.authCodeSendResponse || {};
      if (reply?.result === 'sent') {
        setOtpDigits(Array(OTP_LENGTH).fill(''));
        setOtpError('');
        setOtpMinutes(
          Math.max(1, Math.round((Number(reply?.expires_in) || 300) / 60)),
        );
        setResendCooldown(RESEND_COOLDOWN_SECONDS);
        if (mode === 'initial') {
          setOtpInfo('');
          setStep('code');
          setTimeout(() => {
            otpRefs.current[0]?.focus?.();
          }, 220);
        } else {
          setOtpInfo(
            reply?.msg || 'A new 6-digit code has been sent to your email.',
          );
          setTimeout(() => {
            otpRefs.current[0]?.focus?.();
          }, 120);
        }
        recordEmailOtpResult(targetEmail, 'send', reply)
          .then(limit => {
            if (limit?.mode === 'resend' && limit.retryAfter > 0) {
              setResendCooldown(0);
              startEmailLimitTimer(limit.retryAfter, 'resend');
            }
          })
          .catch(() => {});
        return;
      }

      const fallbackMsg =
        reply?.result === 'too_many_requests'
          ? tooManyRequestsMessage(reply)
          : reply?.result === 'invalid_input'
          ? reply?.errors?.email || reply?.msg || GENERIC_AUTH_ERROR
          : reply?.result === 'captcha_required'
          ? reply?.msg || 'Security check required. Please try again shortly.'
          : reply?.msg || GENERIC_AUTH_ERROR;

      recordEmailOtpResult(targetEmail, 'send', reply)
        .then(limit => {
          if (limit?.paused && limit.retryAfter > 0) {
            setResendCooldown(0);
            startEmailLimitTimer(limit.retryAfter, limit.mode);
          }
          const finalMsg = limit?.msg || fallbackMsg;
          if (mode === 'initial') setEmailError(finalMsg);
          else setOtpError(finalMsg);
        })
        .catch(() => {
          if (mode === 'initial') setEmailError(fallbackMsg);
          else setOtpError(fallbackMsg);
        });
      return;
    }

    if (status === 'Auth/authCodeSendFailure' && sendModeRef.current) {
      const mode = sendModeRef.current;
      sendModeRef.current = null;
      sendPendingRef.current = false;
      const msg =
        AuthReducer?.authCodeSendResponse?.msg || GENERIC_AUTH_ERROR;
      if (mode === 'initial') setEmailError(msg);
      else setOtpError(msg);
      return;
    }

    if (status === 'Auth/authCodeVerifySuccess' && verifyPendingRef.current) {
      const targetEmail = verifyEmailRef.current || email.trim();
      verifyPendingRef.current = false;
      const reply = AuthReducer?.authCodeVerifyResponse || {};
      if (reply?.result === 'signed_in') {
        recordEmailOtpResult(targetEmail, 'verify', reply).catch(() => {});
        handleSignedInReply(reply);
        return;
      }
      if (reply?.result === 'signup_required') {
        recordEmailOtpResult(targetEmail, 'verify', reply).catch(() => {});
        setSignupTicket(reply?.signup_ticket || '');
        setUsFieldsDefault(reply?.us_fields === true);
        setCountryId('');
        setSignupErrors({});
        setSignupFormError('');
        countryTouchedRef.current = false;
        savedPrefillTriedRef.current = false;
        savedDraftSpecialtyRef.current = null;
        setStep('signup');
        return;
      }
      if (
        reply?.result === 'wrong_code' ||
        reply?.result === 'expired' ||
        reply?.result === 'captcha_required'
      ) {
        setOtpDigits(Array(OTP_LENGTH).fill(''));
        setTimeout(() => {
          otpRefs.current[0]?.focus?.();
        }, 120);
      }
      const fallbackMsg =
        reply?.result === 'too_many_requests'
          ? tooManyRequestsMessage(reply)
          : reply?.result === 'invalid_input'
          ? reply?.errors?.code ||
            reply?.errors?.email ||
            reply?.msg ||
            GENERIC_AUTH_ERROR
          : reply?.result === 'captcha_required'
          ? reply?.msg || 'Security check required. Please try again shortly.'
          : reply?.msg || GENERIC_AUTH_ERROR;

      recordEmailOtpResult(targetEmail, 'verify', reply)
        .then(limit => {
          if (limit?.paused && limit.retryAfter > 0) {
            setResendCooldown(0);
            startEmailLimitTimer(limit.retryAfter, limit.mode);
          }
          setOtpError(limit?.msg || fallbackMsg);
        })
        .catch(() => {
          setOtpError(fallbackMsg);
        });
      return;
    }

    if (status === 'Auth/authCodeVerifyFailure' && verifyPendingRef.current) {
      verifyPendingRef.current = false;
      setOtpError(
        AuthReducer?.authCodeVerifyResponse?.msg || GENERIC_AUTH_ERROR,
      );
      return;
    }

    if (status === 'Auth/authCodeSignupSuccess' && signupPendingRef.current) {
      signupPendingRef.current = false;
      const reply = AuthReducer?.authCodeSignupResponse || {};
      if (reply?.result === 'signed_in') {
        handleSignedInReply(reply);
        return;
      }
      if (reply?.result === 'invalid_ticket') {
        resetToEmailStep(
          reply?.msg ||
            'Your verification session expired. Please request a new code.',
        );
        return;
      }
      if (reply?.result === 'invalid_input') {
        const mapped = {};
        const other = [];
        Object.entries(reply?.errors || {}).forEach(([key, text]) => {
          if (SERVER_FIELD_MAP[key]) mapped[SERVER_FIELD_MAP[key]] = text;
          else if (text) other.push(text);
        });
        setSignupErrors(mapped);
        setSignupFormError(other.length ? other.join(' ') : reply?.msg || '');
        return;
      }
      setSignupFormError(reply?.msg || GENERIC_AUTH_ERROR);
      return;
    }

    if (status === 'Auth/authCodeSignupFailure' && signupPendingRef.current) {
      signupPendingRef.current = false;
      setSignupFormError(
        AuthReducer?.authCodeSignupResponse?.msg || GENERIC_AUTH_ERROR,
      );
      return;
    }

    if (status === 'Auth/authCodeConfirmSendSuccess' && confirmSendPendingRef.current) {
      const mode = confirmSendModeRef.current || 'initial';
      confirmSendModeRef.current = null;
      confirmSendPendingRef.current = false;
      const reply = AuthReducer?.authCodeConfirmSendResponse || {};

      if (reply?.result === 'sent') {
        if (pendingPromptPhoneRef.current) {
          setPromptSentPhone(pendingPromptPhoneRef.current);
        }
        setPromptSentTo(reply?.sent_to || '');
        setPromptOtpDigits(Array(OTP_LENGTH).fill(''));
        setPromptError('');
        setPromptMinutes(
          Math.max(1, Math.round((Number(reply?.expires_in) || 300) / 60)),
        );
        setPromptResendCooldown(RESEND_COOLDOWN_SECONDS);
        setPromptPhase('code');
        setPromptInfo(
          mode === 'resend'
            ? reply?.msg || 'A new 6-digit code has been sent.'
            : '',
        );
        setTimeout(() => {
          promptOtpRefs.current[0]?.focus?.();
        }, mode === 'resend' ? 120 : 220);
        return;
      }

      if (reply?.result === 'no_phone' && promptType === 'verify_phone') {
        pendingPromptPhoneRef.current = '';
        setPromptPhase('number');
        setPromptError('');
        setPromptInfo("Enter the US cell number you'd like to verify.");
        return;
      }

      if (reply?.result === 'already_verified') {
        handleSkipPrompt();
        return;
      }

      if (reply?.result === 'not_signed_in') {
        resetToEmailStep(
          reply?.msg || 'Your session expired. Please sign in again.',
        );
        return;
      }

      const msg =
        reply?.result === 'too_many_requests' || reply?.result === 'rate_limited'
          ? tooManyRequestsMessage(reply)
          : reply?.result === 'invalid_input'
          ? reply?.errors?.phone ||
            reply?.errors?.code ||
            reply?.msg ||
            GENERIC_AUTH_ERROR
          : reply?.result === 'captcha_required'
          ? reply?.msg || 'Security check required. Please try again shortly.'
          : reply?.msg || GENERIC_AUTH_ERROR;
      setPromptError(msg);
      return;
    }

    if (status === 'Auth/authCodeConfirmSendFailure' && confirmSendPendingRef.current) {
      confirmSendModeRef.current = null;
      confirmSendPendingRef.current = false;
      setPromptError(
        AuthReducer?.authCodeConfirmSendResponse?.msg || GENERIC_AUTH_ERROR,
      );
      return;
    }

    if (
      status === 'Auth/authCodeConfirmVerifySuccess' &&
      confirmVerifyPendingRef.current
    ) {
      confirmVerifyPendingRef.current = false;
      const reply = AuthReducer?.authCodeConfirmVerifyResponse || {};

      if (reply?.result === 'verified') {
        const baseReply = pendingPromptReplyRef.current;
        pendingPromptReplyRef.current = null;
        const verifiedPhone = promptSentPhone || pendingPromptPhoneRef.current;
        pendingPromptPhoneRef.current = '';
        const copy = PROMPT_COPY[promptType] || PROMPT_COPY.verify_phone;
        showErrorAlert(reply?.msg || copy.verifiedMsg);
        if (baseReply) {
          const updatedReply = {
            ...baseReply,
            user: {
              ...baseReply.user,
              ...(reply?.is_verified !== undefined
                ? { is_verified: reply.is_verified }
                : {}),
              ...(reply?.phone_verified !== undefined
                ? { phone_verified: reply.phone_verified }
                : {}),
              ...(verifiedPhone ? { phone: verifiedPhone } : {}),
            },
          };
          startSignedInFlow(updatedReply);
        } else {
          resetToEmailStep('');
        }
        return;
      }

      if (reply?.result === 'wrong_code' || reply?.result === 'expired') {
        setPromptOtpDigits(Array(OTP_LENGTH).fill(''));
        setTimeout(() => {
          promptOtpRefs.current[0]?.focus?.();
        }, 120);
      }

      if (
        reply?.result === 'invalid_input' &&
        reply?.errors?.phone &&
        promptSentPhone
      ) {
        setPromptPhase('number');
        setPromptSentPhone('');
        pendingPromptPhoneRef.current = '';
      }

      if (reply?.result === 'not_signed_in') {
        resetToEmailStep(
          reply?.msg || 'Your session expired. Please sign in again.',
        );
        return;
      }

      if (
        reply?.result === 'too_many_requests' ||
        reply?.result === 'rate_limited'
      ) {
        setPromptError(tooManyRequestsMessage(reply));
      } else if (reply?.result === 'invalid_input') {
        const errs = reply?.errors || {};
        setPromptError(
          errs.phone || errs.code || reply?.msg || GENERIC_AUTH_ERROR,
        );
      } else if (reply?.result === 'captcha_required') {
        setPromptError(
          reply?.msg || 'Security check required. Please try again shortly.',
        );
      } else {
        setPromptError(reply?.msg || GENERIC_AUTH_ERROR);
      }
      return;
    }

    if (
      status === 'Auth/authCodeConfirmVerifyFailure' &&
      confirmVerifyPendingRef.current
    ) {
      confirmVerifyPendingRef.current = false;
      setPromptError(
        AuthReducer?.authCodeConfirmVerifyResponse?.msg || GENERIC_AUTH_ERROR,
      );
      return;
    }
  }, [
    AuthReducer?.status,
    AuthReducer?.authCodeSendResponse,
    AuthReducer?.authCodeVerifyResponse,
    AuthReducer?.authCodeSignupResponse,
    AuthReducer?.authCodeConfirmSendResponse,
    AuthReducer?.authCodeConfirmVerifyResponse,
    email,
    handleSignedInReply,
    handleSkipPrompt,
    promptSentPhone,
    promptType,
    resetToEmailStep,
    startEmailLimitTimer,
    startSignedInFlow,
  ]);

  // Complete US Physician sign-in once state licensures / main profile settle
  useEffect(() => {
    const signedUser = pendingSignedInUserRef.current;
    if (!postLoginCheckRef.current || !signedUser) return;

    const authStatus = AuthReducer?.status || '';
    const dashboardStatus = DashboardReducer?.status || '';

    if (
      authStatus === 'Auth/chooseStatecardSuccess' ||
      authStatus === 'Auth/chooseStatecardFailure'
    ) {
      stateCardSettledRef.current = true;
    }
    if (
      dashboardStatus === 'Dashboard/mainprofileSuccess' ||
      dashboardStatus === 'Dashboard/mainprofileFailure'
    ) {
      profileSettledRef.current = true;
    }

    const profileData = DashboardReducer?.mainprofileResponse;
    const profileProfSource =
      profileData?.professional_information || profileData || signedUser;
    if (
      profileSettledRef.current &&
      dashboardStatus === 'Dashboard/mainprofileSuccess' &&
      profileProfSource &&
      (isNonUsaAccount(profileProfSource) ||
        !isPhysicianDegreeProf(profileProfSource))
    ) {
      postLoginCheckRef.current = false;
      pendingSignedInUserRef.current = null;
      setPendingSignedInUser(null);
      setGtprof?.(false);
      navigation.dispatch(
        CommonActions.reset({
          index: 0,
          routes: [{ name: 'TabNav' }],
        }),
      );
      return;
    }

    const npiLicensures = AuthReducer?.chooseStatecardResponse?.state_licensures;
    const profileLicensures = profileData?.licensures;
    const hasLicense =
      (Array.isArray(npiLicensures) && npiLicensures.length > 0) ||
      hasValidLicensureList(profileLicensures);

    if (hasLicense) {
      postLoginCheckRef.current = false;
      pendingSignedInUserRef.current = null;
      setPendingSignedInUser(null);
      setGtprof?.(true);
      navigation.dispatch(
        CommonActions.reset({
          index: 0,
          routes: [{ name: 'TabNav' }],
        }),
      );
      return;
    }

    if (stateCardSettledRef.current && profileSettledRef.current) {
      postLoginCheckRef.current = false;
      pendingSignedInUserRef.current = null;
      setPendingSignedInUser(null);
      setGtprof?.(true);
      navigation.dispatch(
        CommonActions.reset({
          index: 0,
          routes: [
            {
              name: 'CreateStateInfor',
              params: {
                dataVerify: {
                  dataVerify: 'Nodasta',
                  allDat: signedUser,
                },
              },
            },
          ],
        }),
      );
    }
  }, [
    AuthReducer?.status,
    AuthReducer?.chooseStatecardResponse,
    DashboardReducer?.status,
    DashboardReducer?.mainprofileResponse,
    navigation,
    setGtprof,
  ]);

  // ── Step 1: Send Email Code ────────────────────────────────────────────────
  const handleSendEmailCode = async () => {
    if (isSendingCode || sendPendingRef.current || emailLimitUntilRef.current > Date.now()) {
      return;
    }
    Keyboard.dismiss();

    const trimmed = email.trim();
    const validationErr = validateEmailInput(trimmed);
    if (validationErr) {
      emailTouchedRef.current = true;
      setEmailTouched(true);
      setEmailError(validationErr);
      return;
    }

    setEmail(trimmed);
    setEmailError('');
    setEmailNotice('');
    sendPendingRef.current = true;

    const blocked = await checkEmailOtpLimit(trimmed, 'send');
    if (blocked) {
      sendPendingRef.current = false;
      startEmailLimitTimer(blocked.retryAfter, blocked.mode);
      setEmailError(blocked.msg);
      return;
    }

    sendEmailRef.current = trimmed;
    sendModeRef.current = 'initial';
    prevStatusRef.current = '';

    connectionrequest()
      .then(() => {
        dispatch(authCodeSendRequest({ email: trimmed }));
      })
      .catch(err => {
        sendModeRef.current = null;
        sendPendingRef.current = false;
        showErrorAlert('Please connect to the internet', err);
      });
  };

  // ── Step 2: 6-Box Single-Digit OTP ─────────────────────────────────────────
  const handleVerifyOtp = useCallback(
    async explicitCode => {
      if (
        isVerifyingCode ||
        verifyPendingRef.current ||
        (emailLimitModeRef.current === 'pause' &&
          emailLimitUntilRef.current > Date.now())
      ) {
        return;
      }
      const codeString = String(
        explicitCode !== undefined ? explicitCode : otpDigits.join(''),
      )
        .replace(/\D/g, '')
        .slice(0, OTP_LENGTH);

      if (codeString.length !== OTP_LENGTH) {
        setOtpError('Enter all 6 digits of your verification code.');
        return;
      }

      Keyboard.dismiss();
      setOtpError('');
      setOtpInfo('');
      verifyPendingRef.current = true;

      const trimmed = email.trim();
      const blocked = await checkEmailOtpLimit(trimmed, 'verify');
      if (blocked) {
        verifyPendingRef.current = false;
        setOtpDigits(Array(OTP_LENGTH).fill(''));
        startEmailLimitTimer(blocked.retryAfter, blocked.mode);
        setOtpError(blocked.msg);
        return;
      }

      verifyEmailRef.current = trimmed;
      prevStatusRef.current = '';

      connectionrequest()
        .then(async () => {
          const deviceToken = await getDeviceTokenSafe();
          dispatch(
            authCodeVerifyRequest({
              email: trimmed,
              code: codeString,
              deviceToken,
              deviceType: Platform.OS,
            }),
          );
        })
        .catch(err => {
          verifyPendingRef.current = false;
          showErrorAlert('Please connect to the internet', err);
        });
    },
    [
      dispatch,
      email,
      getDeviceTokenSafe,
      isVerifyingCode,
      otpDigits,
      startEmailLimitTimer,
    ],
  );

  const handleOtpChange = (rawText, index) => {
    const clean = String(rawText || '').replace(/\D/g, '');
    setOtpError('');

    if (!clean) {
      const next = [...otpDigits];
      next[index] = '';
      setOtpDigits(next);
      return;
    }

    if (clean.length > 1) {
      const startAt = clean.length >= OTP_LENGTH ? 0 : index;
      const next = [...otpDigits];
      let lastFilled = startAt;
      for (let i = 0; i < clean.length && startAt + i < OTP_LENGTH; i += 1) {
        next[startAt + i] = clean[i];
        lastFilled = startAt + i;
      }
      setOtpDigits(next);
      const joined = next.join('');
      if (joined.length === OTP_LENGTH) {
        otpRefs.current[OTP_LENGTH - 1]?.blur?.();
        handleVerifyOtp(joined);
      } else {
        const nextFocus = Math.min(lastFilled + 1, OTP_LENGTH - 1);
        otpRefs.current[nextFocus]?.focus?.();
      }
      return;
    }

    const next = [...otpDigits];
    next[index] = clean;
    setOtpDigits(next);

    if (index < OTP_LENGTH - 1) {
      otpRefs.current[index + 1]?.focus?.();
    } else {
      const joined = next.join('');
      if (joined.length === OTP_LENGTH) {
        otpRefs.current[index]?.blur?.();
        handleVerifyOtp(joined);
      }
    }
  };

  const handleOtpKeyPress = (e, index) => {
    if (e?.nativeEvent?.key !== 'Backspace') return;
    if (otpDigits[index]) {
      const next = [...otpDigits];
      next[index] = '';
      setOtpDigits(next);
      return;
    }
    if (index > 0) {
      const next = [...otpDigits];
      next[index - 1] = '';
      setOtpDigits(next);
      otpRefs.current[index - 1]?.focus?.();
    }
  };

  const handleResendOtp = async () => {
    if (
      isSendingCode ||
      sendPendingRef.current ||
      isVerifyingCode ||
      resendCooldown > 0 ||
      emailLimitUntilRef.current > Date.now() ||
      sendModeRef.current
    )
      return;
    setOtpError('');
    setOtpInfo('');
    sendPendingRef.current = true;

    const trimmed = email.trim();
    const blocked = await checkEmailOtpLimit(trimmed, 'send');
    if (blocked) {
      sendPendingRef.current = false;
      startEmailLimitTimer(blocked.retryAfter, blocked.mode);
      setOtpError(blocked.msg);
      return;
    }

    sendEmailRef.current = trimmed;
    sendModeRef.current = 'resend';
    prevStatusRef.current = '';

    connectionrequest()
      .then(() => {
        dispatch(authCodeSendRequest({ email: trimmed }));
      })
      .catch(err => {
        sendModeRef.current = null;
        sendPendingRef.current = false;
        showErrorAlert('Please connect to the internet', err);
      });
  };

  // ── Step 3: Signup Master Data via existing Redux Sagas ────────────────────
  useEffect(() => {
    if (step !== 'signup' || countries.length > 0) return;
    connectionrequest()
      .then(() => {
        dispatch(countryRequest());
      })
      .catch(() => {});
  }, [step, countries.length, dispatch]);

  useEffect(() => {
    if (step !== 'signup' || countryTouchedRef.current) {
      return undefined;
    }
    if (usFieldsDefault) {
      const usMatch = countries.find(
        c => String(c.id) === US_COUNTRY_ID || isUsCountry(c),
      );
      setCountryId(usMatch ? String(usMatch.id) : US_COUNTRY_ID);
      return undefined;
    }
    if (!countries.length) {
      return undefined;
    }
    if (detectedGeoRef.current) {
      const preMatch = findMatchingCountry(countries, detectedGeoRef.current);
      if (preMatch) {
        setCountryId(prev => prev || String(preMatch.id));
      }
    }
    let cancelled = false;
    getCountryAndDialCode({ forceRefresh: true })
      .then(geo => {
        if (cancelled || countryTouchedRef.current || !geo) return;
        detectedGeoRef.current = geo;
        setDetectedGeo(geo);
        const match = findMatchingCountry(countries, geo);
        if (match) {
          const nextId = String(match.id);
          const nextIsUS = nextId === US_COUNTRY_ID || isUsCountry(match);
          setCountryId(nextId);
          setPhone(current =>
            current ? formatSignupPhone(current, nextIsUS, match.callingcode) : current,
          );
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [step, countries, usFieldsDefault]);

  const professionListKind = countryId ? (isUS ? 'us' : 'other') : null;
  useEffect(() => {
    if (step !== 'signup' || !professionListKind) return;
    connectionrequest()
      .then(() => {
        dispatch(
          professionRequest(
            professionListKind === 'us' ? {} : { other_country: 1 },
          ),
        );
      })
      .catch(() => {});
  }, [step, professionListKind, dispatch]);

  const chooseProfession = useCallback(
    (value, savedSpecialty) => {
      setProfession(value);
      setSpecialityId('');
      savedDraftSpecialtyRef.current = savedSpecialty || null;
      setSignupErrors(prev => ({ ...prev, profession: '', speciality: '' }));

      const professionName = String(value || '').split(' - ')[0].trim();
      connectionrequest()
        .then(() => {
          dispatch(specializationRequest(professionName));
        })
        .catch(() => {});
    },
    [dispatch],
  );

  useEffect(() => {
    if (step !== 'signup' || isProfessionsLoading || !professions.length) {
      return;
    }
    if (profession && !professions.includes(profession)) {
      setProfession('');
      setSpecialityId('');
      return;
    }
    if (!profession && !savedPrefillTriedRef.current) {
      savedPrefillTriedRef.current = true;
      loadGuestSignupDraft()
        .then(draft => {
          const wanted = String(draft?.profession || '').trim().toLowerCase();
          if (!wanted) return;
          const match = professions.find(
            p => String(p).toLowerCase() === wanted,
          );
          if (match) {
            chooseProfession(match, draft?.specialtyId || draft?.specialty);
          }
        })
        .catch(() => {});
    }
  }, [
    step,
    professions,
    isProfessionsLoading,
    profession,
    chooseProfession,
  ]);

  // Apply saved draft specialty once specialities load
  useEffect(() => {
    if (
      step !== 'signup' ||
      !savedDraftSpecialtyRef.current ||
      !specialities.length
    ) {
      return;
    }
    const wanted = String(savedDraftSpecialtyRef.current).trim().toLowerCase();
    savedDraftSpecialtyRef.current = null;
    const match = specialities.find(
      s =>
        String(s.id) === wanted ||
        String(s.name || '').trim().toLowerCase() === wanted,
    );
    if (match) setSpecialityId(String(match.id));
  }, [step, specialities]);

  const handleCountrySelect = option => {
    countryTouchedRef.current = true;
    const nextId = String(option.value || '');
    const nextIsUS =
      nextId === US_COUNTRY_ID ||
      isUsCountry({
        id: nextId,
        name: option.label,
        sortname: option.sortname,
        country_code: option.country_code,
      });
    setCountryId(nextId);
    setPhone(current =>
      formatSignupPhone(current, nextIsUS, option.callingcode),
    );
    if (nextIsUS !== isUS) {
      setProfession('');
      setSpecialityId('');
    }
    setPhoneExistsError('');
    checkedPhoneRef.current = '';
    dispatch(clearEmailexistState());
    setSignupErrors(prev => ({
      ...prev,
      country: '',
      phone: '',
      ...(nextIsUS !== isUS ? { profession: '', speciality: '' } : {}),
    }));
    setActivePicker(null);
  };

  // Existing phone check via existing User/userPhoneExists saga when 10 valid digits are entered
  useEffect(() => {
    if (step !== 'signup') return;
    const digits = isUS
      ? usDigits(phone)
      : String(phone || '').replace(/\D/g, '');
    const phoneErr = validateSignupPhone(phone, isUS);
    const rawCode = String(selectedCountry?.callingcode || '').trim();
    const dialPrefix = rawCode ? `+${rawCode.replace(/^\+/, '')}` : '';

    if (digits.length !== 10 || phoneErr || !dialPrefix) {
      if (phoneExistsError) setPhoneExistsError('');
      if (checkedPhoneRef.current) {
        checkedPhoneRef.current = '';
        dispatch(clearEmailexistState());
      }
      return;
    }

    const fullPhone = `${dialPrefix}${digits}`;
    if (checkedPhoneRef.current === fullPhone) return;
    checkedPhoneRef.current = fullPhone;
    setPhoneExistsError('');

    connectionrequest()
      .then(() => {
        dispatch(emailexistRequest({ phone: fullPhone }));
      })
      .catch(() => {});
  }, [
    step,
    phone,
    isUS,
    selectedCountry?.callingcode,
    phoneExistsError,
    dispatch,
  ]);

  useEffect(() => {
    if (step !== 'signup' || !checkedPhoneRef.current) return;
    if (AuthReducer?.emailexistType !== 'phone') return;
    const resp = AuthReducer?.emailexistResponse;
    if (!resp || typeof resp !== 'object' || Object.keys(resp).length === 0) {
      return;
    }

    if (resp.success === false) {
      setPhoneExistsError(
        resp.msg || 'This cell number already exists in eMedEvents.',
      );
    } else {
      setPhoneExistsError('');
    }
  }, [
    step,
    AuthReducer?.emailexistType,
    AuthReducer?.emailexistResponse,
  ]);

  const validateSignupForm = () => {
    const found = {};

    const firstErr = validateNameInput(firstName, 'first name');
    if (firstErr) found.firstName = firstErr;

    const lastErr = validateNameInput(lastName, 'last name');
    if (lastErr) found.lastName = lastErr;

    if (!countryId) found.country = 'Choose your country.';
    if (!profession) found.profession = 'Choose your profession.';
    if (!specialityId) found.speciality = 'Choose your speciality.';

    const phoneErr = validateSignupPhone(phone, isUS);
    if (phoneErr) {
      found.phone = phoneErr;
    } else if (phoneExistsError) {
      found.phone = phoneExistsError;
    }

    if (!termsAccepted) {
      found.terms = 'Please accept the Terms of Use and Privacy Policy.';
    }
    return found;
  };

  const handleSignupSubmit = () => {
    if (isSubmittingSignup || signupPendingRef.current) return;
    Keyboard.dismiss();

    const found = validateSignupForm();
    setSignupErrors(found);
    setSignupFormError('');
    if (Object.keys(found).length > 0) return;

    signupPendingRef.current = true;
    prevStatusRef.current = '';
    connectionrequest()
      .then(async () => {
        const deviceToken = await getDeviceTokenSafe();
        const formattedPhone = isUS ? formatSignupPhone(phone, true) : phone;
        dispatch(
          authCodeSignupRequest({
            signup_ticket: signupTicket,
            email: email.trim(),
            form: 'main',
            first_name: normalizeName(firstName),
            last_name: normalizeName(lastName),
            profession,
            speciality_ids: [Number(specialityId)],
            country_id: Number(countryId),
            ...(formattedPhone ? { phone: formattedPhone } : {}),
            terms_accepted: termsAccepted === true,
            accept_updates: acceptUpdates ? 1 : 0,
            deviceToken,
            deviceType: Platform.OS,
          }),
        );
      })
      .catch(err => {
        signupPendingRef.current = false;
        showErrorAlert('Please connect to the internet', err);
      });
  };

  const countryOptions = useMemo(
    () =>
      countries.map(c => ({
        value: String(c.id),
        label: c.name,
        callingcode: c.callingcode,
        sortname: c.sortname,
        country_code: c.country_code,
      })),
    [countries],
  );

  const professionOptions = useMemo(
    () =>
      (professions || []).map(p => ({
        value: p,
        label: p,
      })),
    [professions],
  );

  const specialityOptions = useMemo(
    () =>
      (specialities || []).map(s => ({
        value: String(s.id),
        label: s.name,
      })),
    [specialities],
  );

  const handlePromptSendCode = (mode = 'initial') => {
    if (
      isConfirmSending ||
      confirmSendPendingRef.current ||
      isConfirmVerifying ||
      confirmVerifyPendingRef.current ||
      (mode === 'resend' && promptResendCooldown > 0)
    ) {
      return;
    }
    Keyboard.dismiss();

    const needsTypedNumber =
      promptType === 'verify_phone' && promptPhase === 'number';
    if (needsTypedNumber) {
      const phoneErr = validateSignupPhone(promptPhone, true);
      if (phoneErr) {
        setPromptError(phoneErr);
        return;
      }
    }

    const phoneToSend = needsTypedNumber
      ? formatSignupPhone(promptPhone, true)
      : mode === 'resend' && promptSentPhone
      ? promptSentPhone
      : undefined;

    setPromptError('');
    setPromptInfo('');
    confirmSendModeRef.current = mode;
    confirmSendPendingRef.current = true;
    pendingPromptPhoneRef.current = phoneToSend || '';
    prevStatusRef.current = '';

    connectionrequest()
      .then(() => {
        dispatch(
          authCodeConfirmSendRequest({
            purpose: promptType,
            ...(phoneToSend ? { phone: phoneToSend } : {}),
            deviceType: Platform.OS,
            token: pendingPromptReplyRef.current?.token,
          }),
        );
      })
      .catch(err => {
        confirmSendModeRef.current = null;
        confirmSendPendingRef.current = false;
        pendingPromptPhoneRef.current = '';
        showErrorAlert('Please connect to the internet', err);
      });
  };

  const handlePromptVerifyOtp = useCallback(
    explicitCode => {
      if (isConfirmVerifying || confirmVerifyPendingRef.current) return;
      const codeString = String(
        explicitCode !== undefined ? explicitCode : promptOtpDigits.join(''),
      )
        .replace(/\D/g, '')
        .slice(0, OTP_LENGTH);

      if (codeString.length !== OTP_LENGTH) {
        setPromptError('Enter all 6 digits of your verification code.');
        return;
      }

      Keyboard.dismiss();
      setPromptError('');
      setPromptInfo('');
      confirmVerifyPendingRef.current = true;
      prevStatusRef.current = '';

      connectionrequest()
        .then(() => {
          dispatch(
            authCodeConfirmVerifyRequest({
              purpose: promptType,
              code: codeString,
              ...(promptSentPhone ? { phone: promptSentPhone } : {}),
              deviceType: Platform.OS,
              token: pendingPromptReplyRef.current?.token,
            }),
          );
        })
        .catch(err => {
          confirmVerifyPendingRef.current = false;
          showErrorAlert('Please connect to the internet', err);
        });
    },
    [
      dispatch,
      isConfirmVerifying,
      promptOtpDigits,
      promptSentPhone,
      promptType,
    ],
  );

  const handlePromptOtpChange = (rawText, index) => {
    const clean = String(rawText || '').replace(/\D/g, '');
    setPromptError('');

    if (!clean) {
      const next = [...promptOtpDigits];
      next[index] = '';
      setPromptOtpDigits(next);
      return;
    }

    if (clean.length > 1) {
      const startAt = clean.length >= OTP_LENGTH ? 0 : index;
      const next = [...promptOtpDigits];
      let lastFilled = startAt;
      for (let i = 0; i < clean.length && startAt + i < OTP_LENGTH; i += 1) {
        next[startAt + i] = clean[i];
        lastFilled = startAt + i;
      }
      setPromptOtpDigits(next);
      const joined = next.join('');
      if (joined.length === OTP_LENGTH) {
        promptOtpRefs.current[OTP_LENGTH - 1]?.blur?.();
        handlePromptVerifyOtp(joined);
      } else {
        const nextFocus = Math.min(lastFilled + 1, OTP_LENGTH - 1);
        promptOtpRefs.current[nextFocus]?.focus?.();
      }
      return;
    }

    const next = [...promptOtpDigits];
    next[index] = clean;
    setPromptOtpDigits(next);

    if (index < OTP_LENGTH - 1) {
      promptOtpRefs.current[index + 1]?.focus?.();
    } else {
      const joined = next.join('');
      if (joined.length === OTP_LENGTH) {
        promptOtpRefs.current[index]?.blur?.();
        handlePromptVerifyOtp(joined);
      }
    }
  };

  const handlePromptOtpKeyPress = (e, index) => {
    if (e?.nativeEvent?.key !== 'Backspace') return;
    if (promptOtpDigits[index]) {
      const next = [...promptOtpDigits];
      next[index] = '';
      setPromptOtpDigits(next);
      return;
    }
    if (index > 0) {
      const next = [...promptOtpDigits];
      next[index - 1] = '';
      setPromptOtpDigits(next);
      promptOtpRefs.current[index - 1]?.focus?.();
    }
  };

  const canGoBack =
    step === 'code' ||
    step === 'signup' ||
    (step === 'email' && Boolean(navigation?.canGoBack?.()));
  const isBusy =
    isSendingCode ||
    isVerifyingCode ||
    isSubmittingSignup ||
    isConfirmSending ||
    isConfirmVerifying ||
    Boolean(pendingSignedInUser);

  const liveEmailError = useMemo(() => {
    if (!emailTouched || !email) return '';
    return validateEmailInput(email);
  }, [emailTouched, email]);

  const activeEmailError = emailError || liveEmailError;
  const isEmailPaused = emailLimitMode === 'pause' && emailLimitSeconds > 0;
  const activeResendSeconds =
    emailLimitSeconds > 0 ? emailLimitSeconds : resendCooldown;

  const liveFirstNameError = useMemo(() => {
    if (!firstName) return '';
    return validateNameInput(firstName, 'first name');
  }, [firstName]);

  const firstNameErrorMessage = signupErrors.firstName || liveFirstNameError;

  const liveLastNameError = useMemo(() => {
    if (!lastName) return '';
    return validateNameInput(lastName, 'last name');
  }, [lastName]);

  const lastNameErrorMessage = signupErrors.lastName || liveLastNameError;

  const livePhoneError = useMemo(() => {
    if (!phone) return '';
    return validateSignupPhone(phone, isUS);
  }, [phone, isUS]);

  const phoneErrorMessage =
    signupErrors.phone || phoneExistsError || livePhoneError;

  const termsErrorMessage =
    signupErrors.terms ||
    (!termsAccepted
      ? 'Please accept the Terms of Use and Privacy Policy.'
      : '');

  const dropdownIcon = (
    <Feather name="chevron-down" size={normalize(18)} color="#64748B" />
  );

  const stepLabel =
    step === 'email'
      ? 'Step 1 of 2'
      : step === 'code'
      ? 'Step 2 of 2'
      : step === 'prompt'
      ? 'Optional step'
      : 'Final step';

  const promptCopy = PROMPT_COPY[promptType] || PROMPT_COPY.verify_phone;

  const progressWidth = progressAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0%', '100%'],
  });

  return (
    <>
      <MyStatusBar barStyle="dark-content" backgroundColor={Colorpath.Pagebg} />
      <SafeAreaView style={styles.screen}>
        <KeyboardAvoidingView
          style={styles.flex}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          keyboardVerticalOffset={Platform.OS === 'ios' ? normalize(10) : 0}
        >
          <ScrollView
            style={styles.flex}
            keyboardShouldPersistTaps="always"
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
          >
            {/* Top Bar */}
            <View style={styles.topBar}>
              {canGoBack ? (
                <TouchableOpacity
                  onPress={handleBackNavigation}
                  style={styles.backBtn}
                  accessibilityLabel="Go back"
                >
                  <Feather
                    name="arrow-left"
                    size={normalize(20)}
                    color="#0F172A"
                  />
                </TouchableOpacity>
              ) : (
                <View style={styles.backBtnPlaceholder} />
              )}
              <Text style={styles.stepText}>{stepLabel}</Text>
            </View>

            {/* Thin Flat Progress Line */}
            <View style={styles.progressTrack}>
              <Animated.View
                style={[styles.progressFill, { width: progressWidth }]}
              />
            </View>

            <View>
              {/* ── STEP 1: EMAIL ── */}
              {step === 'email' && (
                <>
                  {/* Brand Logo (first page only) */}
                  <View style={styles.logoContainer}>
                    <SeasonalLogo
                      source={Imagepath.eMedfulllogo}
                      style={styles.logoImage}
                      accessibilityLabel="eMedEvents logo"
                    />
                  </View>

                  <View style={styles.headerContainer}>
                    <Text style={styles.headerText}>
                      {initialMode === 'signup'
                        ? 'Create your free account'
                        : 'Welcome to eMedEvents'}
                    </Text>
                    <Text style={styles.subHeaderText}>
                      Enter your email to sign in or create a free account. No
                      password needed.
                    </Text>
                  </View>

                  <View style={styles.sectionContainer}>
                    {emailNotice ? (
                      <Text style={styles.inlineNoticeText}>{emailNotice}</Text>
                    ) : null}

                    <InputField
                      label="Email Address"
                      value={email}
                      onChangeText={val => {
                        emailTouchedRef.current = true;
                        setEmailTouched(true);
                        setEmail(val);
                        if (emailError) setEmailError('');
                        if (emailNotice) setEmailNotice('');
                        if (emailLimitSeconds > 0) startEmailLimitTimer(0);
                      }}
                      wrapperStyle={
                        activeEmailError
                          ? styles.inputWrapperError
                          : styles.inputWrapperFlat
                      }
                      keyboardType="email-address"
                      autoCapitalize="none"
                      autoCorrect={false}
                      autoComplete="email"
                      textContentType="emailAddress"
                      returnKeyType="done"
                      maxlength={254}
                      showCountryCode={false}
                      onSubmitEditing={handleSendEmailCode}
                    />
                    {activeEmailError ? (
                      <View style={styles.validationContainer}>
                        <Text style={styles.validationText}>
                          {activeEmailError}
                        </Text>
                      </View>
                    ) : null}
                    {emailLimitSeconds > 0 ? (
                      <Text style={styles.otpExpiryText}>
                        Try again in {formatLimitCountdown(emailLimitSeconds)}
                      </Text>
                    ) : null}
                  </View>

                  <View style={styles.buttonWrapper}>
                    <Buttons
                      text="Continue"
                      onPress={handleSendEmailCode}
                      height={normalize(46)}
                      width="100%"
                      borderRadius={normalize(24)}
                      backgroundColor={
                        isEmailLike(email) && emailLimitSeconds <= 0
                          ? Colorpath.ButtonColr
                          : '#B8C4D6'
                      }
                      color={Colorpath.white}
                      fontSize={normalize(15)}
                      fontFamily={Fonts.InterSemiBold}
                      marginTop={normalize(0)}
                      disabled={isSendingCode || emailLimitSeconds > 0}
                      loading={isSendingCode}
                    />
                  </View>
                </>
              )}

              {/* ── STEP 2: 6 SINGLE-LINE EMAIL OTP SLOTS ── */}
              {step === 'code' && (
                <>
                  <View style={styles.headerContainer}>
                    <Text style={styles.headerText}>Check your email</Text>
                    <Text style={styles.subHeaderText}>
                      Enter the 6-digit code sent to
                    </Text>
                    <View style={styles.emailMetaLine}>
                      <Text style={styles.emailTextBold}>{email.trim()}</Text>
                      <TouchableOpacity
                        onPress={() => resetToEmailStep('')}
                      >
                        <Text style={styles.changeEmailText}>
                          Use a different email
                        </Text>
                      </TouchableOpacity>
                    </View>
                    <Text style={styles.spamHintText}>
                      Can&apos;t find the email? Check your spam or junk folder.
                    </Text>
                  </View>

                  <View style={styles.sectionContainer}>
                    <View style={styles.otpRow}>
                      {otpDigits.map((digit, index) => {
                        const isBoxFocused = focusedOtpIndex === index;
                        const isFilled = Boolean(digit);
                        return (
                          <TextInput
                            key={`otp-box-${index}`}
                            ref={el => {
                              otpRefs.current[index] = el;
                            }}
                            value={digit}
                            onChangeText={text => handleOtpChange(text, index)}
                            onKeyPress={e => handleOtpKeyPress(e, index)}
                            onFocus={() => setFocusedOtpIndex(index)}
                            keyboardType="number-pad"
                            returnKeyType={
                              index === OTP_LENGTH - 1 ? 'done' : 'next'
                            }
                            maxLength={OTP_LENGTH}
                            textContentType="oneTimeCode"
                            autoComplete={
                              Platform.OS === 'android'
                                ? 'sms-otp'
                                : 'one-time-code'
                            }
                            selectTextOnFocus
                            editable={!isVerifyingCode && !isEmailPaused}
                            accessibilityLabel={`OTP digit ${index + 1}`}
                            style={[
                              styles.otpSlot,
                              isFilled && styles.otpSlotFilled,
                              isBoxFocused && styles.otpSlotFocused,
                              !!otpError && styles.otpSlotError,
                            ]}
                          />
                        );
                      })}
                    </View>

                    {otpError ? (
                      <View style={{ marginBottom: normalize(8) }}>
                        <Text style={styles.validationText}>{otpError}</Text>
                      </View>
                    ) : null}

                    <View style={styles.otpMetaRow}>
                      <Text style={styles.otpExpiryText}>
                        {isEmailPaused
                          ? `Try again in ${formatLimitCountdown(emailLimitSeconds)}`
                          : `Code works for ${otpMinutes} minute${
                              otpMinutes === 1 ? '' : 's'
                            }.`}
                      </Text>
                      <TouchableOpacity
                        onPress={handleResendOtp}
                        disabled={
                          activeResendSeconds > 0 ||
                          isSendingCode ||
                          isVerifyingCode
                        }
                      >
                        {isSendingCode ? (
                          <ActivityIndicator
                            size="small"
                            color={Colorpath.ButtonColr}
                          />
                        ) : (
                          <Text
                            style={[
                              styles.resendText,
                              activeResendSeconds > 0 &&
                                styles.resendTextDisabled,
                            ]}
                          >
                            {emailLimitSeconds > 0
                              ? `Send a new code (${formatLimitCountdown(
                                  emailLimitSeconds,
                                )})`
                              : resendCooldown > 0
                              ? `Send a new code (${resendCooldown}s)`
                              : 'Send a new code'}
                          </Text>
                        )}
                      </TouchableOpacity>
                    </View>

                    {otpInfo ? (
                      <Text style={styles.inlineInfoText}>{otpInfo}</Text>
                    ) : null}
                  </View>

                  <View style={styles.buttonWrapper}>
                    <Buttons
                      text="Verify & Continue"
                      onPress={() => handleVerifyOtp()}
                      height={normalize(46)}
                      width="100%"
                      borderRadius={normalize(24)}
                      backgroundColor={
                        otpDigits.join('').length === OTP_LENGTH &&
                        !isEmailPaused
                          ? Colorpath.ButtonColr
                          : '#B8C4D6'
                      }
                      color={Colorpath.white}
                      fontSize={normalize(15)}
                      fontFamily={Fonts.InterSemiBold}
                      marginTop={normalize(4)}
                      disabled={isVerifyingCode || isEmailPaused}
                      loading={isVerifyingCode}
                    />
                  </View>
                </>
              )}

              {/* ── STEP 3: SHORT SIGNUP FORM (SINGLE-LINE ANIMATED INPUTS) ── */}
              {step === 'signup' && (
                <>
                  <View style={styles.headerContainer}>
                    <Text style={styles.headerText}>
                      Create your free account
                    </Text>
                    <View style={styles.verifiedInlineRow}>
                      <TickMark
                        name="checkmark-circle"
                        size={normalize(16)}
                        color="#059669"
                      />
                      <Text style={styles.verifiedInlineText}>
                        {email.trim()} is verified
                      </Text>
                    </View>
                  </View>

                  <View style={styles.sectionContainer}>
                    <InputField
                      label="First Name*"
                      value={firstName}
                      onChangeText={val => {
                        setFirstName(val);
                        setSignupErrors(prev => ({ ...prev, firstName: '' }));
                      }}
                      wrapperStyle={
                        firstNameErrorMessage
                          ? styles.inputWrapperError
                          : styles.inputWrapperFlat
                      }
                      autoCapitalize="words"
                      maxlength={50}
                    />
                    {firstNameErrorMessage ? (
                      <View style={styles.validationContainer}>
                        <Text style={styles.validationText}>
                          {firstNameErrorMessage}
                        </Text>
                      </View>
                    ) : null}

                    <InputField
                      label="Last Name*"
                      value={lastName}
                      onChangeText={val => {
                        setLastName(val);
                        setSignupErrors(prev => ({ ...prev, lastName: '' }));
                      }}
                      wrapperStyle={
                        lastNameErrorMessage
                          ? styles.inputWrapperError
                          : styles.inputWrapperFlat
                      }
                      autoCapitalize="words"
                      maxlength={50}
                    />
                    {lastNameErrorMessage ? (
                      <View style={styles.validationContainer}>
                        <Text style={styles.validationText}>
                          {lastNameErrorMessage}
                        </Text>
                      </View>
                    ) : null}

                    <InputField
                      label="Country*"
                      value={
                        isCountriesLoading && !selectedCountry
                          ? 'Loading countries...'
                          : selectedCountry?.name || ''
                      }
                      editable={false}
                      dropdownPresentation={true}
                      leftIcon={dropdownIcon}
                      marginleft={normalize(265)}
                      wrapperStyle={
                        signupErrors.country
                          ? styles.inputWrapperError
                          : styles.inputWrapperFlat
                      }
                      onLeftIconPress={() => {
                        Keyboard.dismiss();
                        setActivePicker('country');
                      }}
                      onwholePress={() => {
                        Keyboard.dismiss();
                        setActivePicker('country');
                      }}
                    />
                    {signupErrors.country ? (
                      <View style={styles.validationContainer}>
                        <Text style={styles.validationText}>
                          {signupErrors.country}
                        </Text>
                      </View>
                    ) : null}

                    <InputField
                      label={isUS ? 'Cell Number*' : 'Phone (optional)'}
                      value={phone}
                      onChangeText={val => {
                        setPhone(
                          formatSignupPhone(
                            val,
                            isUS,
                            selectedCountry?.callingcode,
                          ),
                        );
                        setPhoneExistsError('');
                        setSignupErrors(prev => ({ ...prev, phone: '' }));
                      }}
                      wrapperStyle={
                        phoneErrorMessage
                          ? styles.inputWrapperError
                          : styles.inputWrapperFlat
                      }
                      keyboardType={isUS ? 'phone-pad' : 'number-pad'}
                      showCountryCode={Boolean(selectedCountry?.callingcode)}
                      countryCode={selectedCountry?.callingcode || ''}
                      phoneCountry={selectedCountry}
                      maxlength={isUS ? 14 : 10}
                    />
                    {phoneErrorMessage ? (
                      <View style={styles.validationContainer}>
                        <Text style={styles.validationText}>
                          {phoneErrorMessage}
                        </Text>
                      </View>
                    ) : null}

                    <InputField
                      label="Profession*"
                      value={
                        !countryId
                          ? ''
                          : isProfessionsLoading && !profession
                          ? 'Loading professions...'
                          : profession
                      }
                      editable={false}
                      icondisable={!countryId}
                      dropdownPresentation={true}
                      leftIcon={dropdownIcon}
                      marginleft={normalize(265)}
                      wrapperStyle={
                        signupErrors.profession
                          ? styles.inputWrapperError
                          : styles.inputWrapperFlat
                      }
                      onLeftIconPress={() => {
                        if (!countryId) return;
                        Keyboard.dismiss();
                        setActivePicker('profession');
                      }}
                      onwholePress={() => {
                        if (!countryId) return;
                        Keyboard.dismiss();
                        setActivePicker('profession');
                      }}
                    />
                    {signupErrors.profession ? (
                      <View style={styles.validationContainer}>
                        <Text style={styles.validationText}>
                          {signupErrors.profession}
                        </Text>
                      </View>
                    ) : null}

                    <InputField
                      label="Speciality*"
                      value={
                        !profession
                          ? ''
                          : isSpecialitiesLoading && !selectedSpeciality
                          ? 'Loading specialities...'
                          : selectedSpeciality?.name || ''
                      }
                      editable={false}
                      icondisable={!profession}
                      dropdownPresentation={true}
                      leftIcon={dropdownIcon}
                      marginleft={normalize(265)}
                      wrapperStyle={
                        signupErrors.speciality
                          ? styles.inputWrapperError
                          : styles.inputWrapperFlat
                      }
                      onLeftIconPress={() => {
                        if (!profession) return;
                        Keyboard.dismiss();
                        setActivePicker('speciality');
                      }}
                      onwholePress={() => {
                        if (!profession) return;
                        Keyboard.dismiss();
                        setActivePicker('speciality');
                      }}
                    />
                    {signupErrors.speciality ? (
                      <View style={styles.validationContainer}>
                        <Text style={styles.validationText}>
                          {signupErrors.speciality}
                        </Text>
                      </View>
                    ) : null}

                    {/* Terms & Consent */}
                    <TouchableOpacity
                      activeOpacity={0.8}
                      onPress={() => {
                        setTermsAccepted(prev => !prev);
                        setSignupErrors(prev => ({ ...prev, terms: '' }));
                      }}
                      style={styles.termsRow}
                    >
                      <View
                        style={
                          termsAccepted
                            ? styles.checkboxChecked
                            : styles.checkboxEmpty
                        }
                      >
                        {termsAccepted && (
                          <TickMark
                            name="checkmark"
                            size={normalize(14)}
                            color="#FFFFFF"
                          />
                        )}
                      </View>
                      <Text style={styles.consentText}>
                        I agree to the{' '}
                        <Text
                          style={styles.consentLinkText}
                          onPress={() =>
                            navigation?.navigate?.('TermsAndConditions')
                          }
                        >
                          Terms of Use
                        </Text>{' '}
                        and{' '}
                        <Text
                          style={styles.consentLinkText}
                          onPress={() =>
                            navigation?.navigate?.('PrivacyPolicy')
                          }
                        >
                          Privacy Policy
                        </Text>
                      </Text>
                    </TouchableOpacity>
                    {termsErrorMessage ? (
                      <View style={styles.validationContainer}>
                        <Text style={styles.validationText}>
                          {termsErrorMessage}
                        </Text>
                      </View>
                    ) : null}

                    <TouchableOpacity
                      activeOpacity={0.8}
                      onPress={() => setAcceptUpdates(prev => !prev)}
                      style={styles.termsRow}
                    >
                      <View
                        style={
                          acceptUpdates
                            ? styles.checkboxChecked
                            : styles.checkboxEmpty
                        }
                      >
                        {acceptUpdates && (
                          <TickMark
                            name="checkmark"
                            size={normalize(14)}
                            color="#FFFFFF"
                          />
                        )}
                      </View>
                      <Text style={styles.consentText}>
                        I agree to receive messages and codes for account access
                      </Text>
                    </TouchableOpacity>

                    {signupFormError ? (
                      <Text style={styles.inlineNoticeText}>
                        {signupFormError}
                      </Text>
                    ) : null}
                  </View>

                  <View style={styles.buttonWrapper}>
                    <Buttons
                      text="Create account"
                      onPress={handleSignupSubmit}
                      height={normalize(46)}
                      width="100%"
                      borderRadius={normalize(24)}
                      backgroundColor={Colorpath.ButtonColr}
                      color={Colorpath.white}
                      fontSize={normalize(15)}
                      fontFamily={Fonts.InterSemiBold}
                      marginTop={normalize(4)}
                      disabled={isSubmittingSignup}
                      loading={isSubmittingSignup}
                    />
                  </View>
                </>
              )}
              {/* ── STEP 4: OPTIONAL VERIFY PHONE / CONFIRM EMAIL PROMPT ── */}
              {step === 'prompt' && (
                <>
                  <View style={styles.headerContainer}>
                    <Text style={styles.headerText}>{promptCopy.title}</Text>
                    <Text style={styles.subHeaderText}>{promptCopy.sub}</Text>
                  </View>

                  {promptPhase === 'code' ? (
                    <>
                      <View style={styles.sectionContainer}>
                        <Text style={styles.subHeaderText}>
                          {promptSentTo
                            ? promptCopy.codeSent(promptSentTo)
                            : 'Enter the code we sent you.'}
                        </Text>
                        {promptType === 'confirm_email' ? (
                          <Text style={styles.spamHintText}>
                            Can&apos;t find the email? Check your spam or junk
                            folder.
                          </Text>
                        ) : null}

                        <View style={styles.otpRow}>
                          {promptOtpDigits.map((digit, index) => {
                            const isBoxFocused =
                              focusedPromptOtpIndex === index;
                            const isFilled = Boolean(digit);
                            return (
                              <TextInput
                                key={`prompt-otp-box-${index}`}
                                ref={el => {
                                  promptOtpRefs.current[index] = el;
                                }}
                                value={digit}
                                onChangeText={text =>
                                  handlePromptOtpChange(text, index)
                                }
                                onKeyPress={e =>
                                  handlePromptOtpKeyPress(e, index)
                                }
                                onFocus={() => setFocusedPromptOtpIndex(index)}
                                keyboardType="number-pad"
                                returnKeyType={
                                  index === OTP_LENGTH - 1 ? 'done' : 'next'
                                }
                                maxLength={OTP_LENGTH}
                                textContentType="oneTimeCode"
                                autoComplete={
                                  Platform.OS === 'android'
                                    ? 'sms-otp'
                                    : 'one-time-code'
                                }
                                selectTextOnFocus
                                editable={!isConfirmVerifying}
                                accessibilityLabel={`Prompt OTP digit ${
                                  index + 1
                                }`}
                                style={[
                                  styles.otpSlot,
                                  isFilled && styles.otpSlotFilled,
                                  isBoxFocused && styles.otpSlotFocused,
                                  !!promptError && styles.otpSlotError,
                                ]}
                              />
                            );
                          })}
                        </View>

                        {promptError ? (
                          <View style={{ marginBottom: normalize(8) }}>
                            <Text style={styles.validationText}>
                              {promptError}
                            </Text>
                          </View>
                        ) : null}

                        <View style={styles.otpMetaRow}>
                          <Text style={styles.otpExpiryText}>
                            Code works for {promptMinutes} minute
                            {promptMinutes === 1 ? '' : 's'}.
                          </Text>
                          <TouchableOpacity
                            onPress={() => handlePromptSendCode('resend')}
                            disabled={
                              promptResendCooldown > 0 ||
                              isConfirmSending ||
                              isConfirmVerifying
                            }
                          >
                            {isConfirmSending ? (
                              <ActivityIndicator
                                size="small"
                                color={Colorpath.ButtonColr}
                              />
                            ) : (
                              <Text
                                style={[
                                  styles.resendText,
                                  promptResendCooldown > 0 &&
                                    styles.resendTextDisabled,
                                ]}
                              >
                                {promptResendCooldown > 0
                                  ? `Send a new code (${promptResendCooldown}s)`
                                  : 'Send a new code'}
                              </Text>
                            )}
                          </TouchableOpacity>
                        </View>

                        {promptInfo ? (
                          <Text style={styles.inlineInfoText}>
                            {promptInfo}
                          </Text>
                        ) : null}
                      </View>

                      <View style={styles.buttonWrapper}>
                        <Buttons
                          text="Verify & Continue"
                          onPress={() => handlePromptVerifyOtp()}
                          height={normalize(46)}
                          width="100%"
                          borderRadius={normalize(24)}
                          backgroundColor={
                            promptOtpDigits.join('').length === OTP_LENGTH
                              ? Colorpath.ButtonColr
                              : '#B8C4D6'
                          }
                          color={Colorpath.white}
                          fontSize={normalize(15)}
                          fontFamily={Fonts.InterSemiBold}
                          marginTop={normalize(4)}
                          disabled={isConfirmVerifying}
                          loading={isConfirmVerifying}
                        />
                        <TouchableOpacity
                          onPress={handleSkipPrompt}
                          disabled={isConfirmSending || isConfirmVerifying}
                          style={[
                            styles.skipButton,
                            (isConfirmSending || isConfirmVerifying) &&
                              styles.skipButtonDisabled,
                          ]}
                        >
                          <Text style={styles.skipButtonText}>Skip</Text>
                        </TouchableOpacity>
                      </View>
                    </>
                  ) : (
                    <>
                      <View style={styles.sectionContainer}>
                        {promptInfo ? (
                          <Text style={styles.inlineInfoText}>
                            {promptInfo}
                          </Text>
                        ) : null}

                        {promptPhase === 'number' ? (
                          <InputField
                            label="Cell Number*"
                            value={promptPhone}
                            onChangeText={val => {
                              setPromptPhone(formatSignupPhone(val, true));
                              if (promptError) setPromptError('');
                            }}
                            wrapperStyle={
                              promptError
                                ? styles.inputWrapperError
                                : styles.inputWrapperFlat
                            }
                            keyboardType="phone-pad"
                            showCountryCode={true}
                            countryCode="+1"
                            phoneCountry={{
                              callingcode: '+1',
                              country_code: 'US',
                              name: 'United States',
                            }}
                            maxlength={14}
                          />
                        ) : null}

                        {promptError ? (
                          <View
                            style={
                              promptPhase === 'number'
                                ? styles.validationContainer
                                : { marginBottom: normalize(8) }
                            }
                          >
                            <Text style={styles.validationText}>
                              {promptError}
                            </Text>
                          </View>
                        ) : null}
                      </View>

                      <View style={styles.buttonWrapper}>
                        <Buttons
                          text="Send code"
                          onPress={() => handlePromptSendCode('initial')}
                          height={normalize(46)}
                          width="100%"
                          borderRadius={normalize(24)}
                          backgroundColor={Colorpath.ButtonColr}
                          color={Colorpath.white}
                          fontSize={normalize(15)}
                          fontFamily={Fonts.InterSemiBold}
                          marginTop={normalize(4)}
                          disabled={isConfirmSending}
                          loading={isConfirmSending}
                        />
                        <TouchableOpacity
                          onPress={handleSkipPrompt}
                          disabled={isConfirmSending || isConfirmVerifying}
                          style={[
                            styles.skipButton,
                            (isConfirmSending || isConfirmVerifying) &&
                              styles.skipButtonDisabled,
                          ]}
                        >
                          <Text style={styles.skipButtonText}>Skip</Text>
                        </TouchableOpacity>
                      </View>
                    </>
                  )}
                </>
              )}
            </View>

            {step !== 'prompt' ? (
              <TouchableOpacity
                onPress={goToGuestPage}
                style={styles.guestButton}
              >
                <Text style={styles.guestButtonText}>Back to Guest Page</Text>
              </TouchableOpacity>
            ) : null}
          </ScrollView>
        </KeyboardAvoidingView>

        <Loader visible={isBusy} />

        {step === 'signup' && (
          <>
            <SearchableSelectModal
              visible={activePicker === 'country'}
              title="Select Country"
              options={countryOptions}
              selectedValue={countryId}
              loading={isCountriesLoading}
              searchPlaceholder="Search country..."
              onSelect={handleCountrySelect}
              onClose={() => setActivePicker(null)}
            />

            <SearchableSelectModal
              visible={activePicker === 'profession'}
              title="Select Profession"
              options={professionOptions}
              selectedValue={profession}
              loading={isProfessionsLoading}
              searchPlaceholder="Search profession..."
              onSelect={option => {
                setActivePicker(null);
                chooseProfession(option.value);
              }}
              onClose={() => setActivePicker(null)}
            />

            <SearchableSelectModal
              visible={activePicker === 'speciality'}
              title="Select Speciality"
              options={specialityOptions}
              selectedValue={specialityId}
              loading={isSpecialitiesLoading}
              searchPlaceholder="Search speciality..."
              onSelect={option => {
                setSpecialityId(String(option.value));
                setSignupErrors(prev => ({ ...prev, speciality: '' }));
                setActivePicker(null);
              }}
              onClose={() => setActivePicker(null)}
            />
          </>
        )}
      </SafeAreaView>
    </>
  );
};

export default EmailCodeAuthScreen;
