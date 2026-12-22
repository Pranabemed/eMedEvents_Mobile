import SeasonalLogo from '../../Components/SeasonalLogo';
/**
 * Create state infor screen module. Renders a React Native screen or a screen-scoped support component. Exported members: status, status1, CreateStateInfor, token_handle, removeLastWord, Praticing_State, searchCityHandle, splitFormattedDate, wrapDataInDoubleArray, fetchIdByName, cityTake, handleCityName, handleYearcust, handleStateInforSave, saveFlagsAndRequestDashboard, onBackPress, styles.
 */

import { View, Text, TouchableOpacity, StyleSheet, TextInput, ScrollView, KeyboardAvoidingView, Platform, FlatList, Animated, Easing, Image, BackHandler } from 'react-native';
import React, { useContext, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import MyStatusBar from '../../Utils/MyStatusBar';
import Colorpath from '../../Themes/Colorpath';
import Fonts from '../../Themes/Fonts';
import ArrowIcons from 'react-native-vector-icons/MaterialIcons';
import normalize from '../../Utils/Helpers/Dimen';
import CalenderIcon from 'react-native-vector-icons/Feather';
import moment from 'moment'
import DateTimePickerModal from 'react-native-modal-datetime-picker';
import CustomTextField from '../../Components/CustomTextfiled';
import Buttons from '../../Components/Button';
import { useDispatch, useSelector } from 'react-redux';
import connectionrequest from '../../Utils/Helpers/NetInfo';
import { cityWiseRequest, primeTrailRequest, stateInformSaveRequest, stateRequest } from '../../Redux/Reducers/AuthReducer';
import showErrorAlert from '../../Utils/Helpers/Toast';
import ArrowIcon from 'react-native-vector-icons/MaterialIcons';
import Modal from 'react-native-modal';
import TextFieldIn from '../../Components/Textfield';
import Loader from '../../Utils/Helpers/Loader';
import AsyncStorage from '@react-native-async-storage/async-storage';
import constants from '../../Utils/Helpers/constants';
import { useIsFocused, CommonActions } from '@react-navigation/native';
import { getCountryAndDialCode } from '../../Utils/Helpers/IPServer';
import DropdownInputs from '../../Components/DropDownSec';
import CityComponent from './CityComponent';
import PraticingStateComponent from '../Specialization/PraticingStateComponent';
import CustomizedYear from './CustomizedYear';
import Imagepath from '../../Themes/Imagepath';
import Header from '../../Components/Header';
import { dashMbRequest, mainprofileRequest, stateLicesenseRequest } from '../../Redux/Reducers/DashboardReducer';
import { AppContext } from '../GlobalSupport/AppContext';
import CustomInput from '../../Components/NewTextIn';
import CustomInputTouchable from '../../Components/IconTextIn';
import DropdownIcon from 'react-native-vector-icons/Entypo';
import InputField from '../../Components/CellInput';
import { markNonUsaStateLicenseFlowCompleted, readNonUsaPermanentFlags } from '../../Utils/Helpers/nonUsaFlow';
import { SafeAreaView } from 'react-native-safe-area-context'

/**
 * Reusable CreateStateInfor component.
 * 
 * @component
 * @param {Object} props - The component props.
 * @returns {JSX.Element}
 */
let status = "";
/**
 * Status1 string constant.
 * @returns {string}
 */
let status1 = "";

const isCheckMembershipEligible = async (dashboardReducer, authReducer) => {
    try {
        const dashboardProf = dashboardReducer?.mainprofileResponse?.professional_information;
        const authUser = authReducer?.loginResponse?.user || authReducer?.signupResponse?.user || authReducer?.againloginsiginResponse?.user || authReducer?.verifymobileResponse?.user || {};
        const profileUser = dashboardReducer?.mainprofileResponse || {};

        const profession = String(dashboardProf?.profession || authUser?.profession || profileUser?.profession || '').trim().toLowerCase();
        const professionType = String(dashboardProf?.profession_type || authUser?.profession_type || profileUser?.profession_type || '').trim().toUpperCase();

        const isPhysicianMDDODPM = (profession.includes('physician') || ['MD', 'DO', 'DPM'].includes(professionType)) && ['MD', 'DO', 'DPM'].includes(professionType);

        return Boolean(isPhysicianMDDODPM);
    } catch (e) {
        return false;
    }
};
const sanitizeStateName = (value) => {
    const trimmed = String(value || '').trim();
    if (!trimmed || /^(u\.?s\.?a\.?|united states)$/i.test(trimmed)) {
        return '';
    }
    return trimmed;
};

/**
 * Create state infor component.
 * @param {*} props - Input value.
 * @returns {JSX.Element}
 */
const CreateStateInfor = (props) => {
    const {
        setFulldashbaord,
        setGtprof
    } = useContext(AppContext);
    console.log(props?.route?.params, "props?.route?.params?.dataVerify")
    const [finalverify, setFinalverify] = useState(null);
    const [takestate, setTakestate] = useState([]);
    const [selectedStateId, setSelectedStateId] = useState("");
    const [selectedStateName, setSelectedStateName] = useState("");
    const [statePicker, setStatePicker] = useState(false);
    const [filteredStates, setFilteredStates] = useState([]);
    const [stateSearch, setStateSearch] = useState("");
    const [cityReq, setCityReq] = useState("");
    const [noloadnew, setNoloadnew] = useState(false);
    const pendingLicenseRef = useRef(null);
    const licenseSaveAttemptedRef = useRef(false);
    const hasSubmittedRef = useRef(false);
    const [thoun, setThoun] = useState("")
    const isFocus = useIsFocused();
    useEffect(() => {
        status1 = DashboardReducer.status;
        status = AuthReducer.status;
        hasSubmittedRef.current = false;
    }, []);
    useEffect(() => {
        /**
* Token handle utility.
* @returns {void}
*/
        const token_handle = () => {
            setTimeout(async () => {
                const loginHandle_verify = await AsyncStorage.getItem(constants.VERIFYSTATEDATA);
                console.log(loginHandle_verify, "statelicesene=================");
                const jsonObject = JSON.parse(loginHandle_verify);
                setFinalverify(jsonObject);
            }, 100);
        };

        try {
            token_handle();
        } catch (error) {
            console.log(error);
        }
    }, [props?.route?.params?.dataVerify]);
    useEffect(() => {
        if (props?.route?.params?.newData) {
            connectionrequest()
                .then(() => {
                    dispatch(mainprofileRequest({}))
                })
                .catch((err) => {
                    showErrorAlert("Please connect to internet", err);
                });
        }
    }, [props?.route?.params?.newData])
    const AuthReducer = useSelector(state => state.AuthReducer);
    const DashboardReducer = useSelector(state => state.DashboardReducer);
    const specialities = finalverify?.specialities || finalverify?.user?.specialities || AuthReducer?.verifymobileResponse?.user?.specialities || props?.route?.params?.dataVerify?.specialities || props?.route?.params?.dataVerify?.allDat?.specialities || props?.route?.params?.dataVerify?.allDat?.user?.specialities;
    const specialityValue = specialities ? Object.values(specialities)[0] : null;
    console.log(finalverify, "phonedata1111", finalverify?.renewal_date, "left", formattedDate?.dayMonth, AuthReducer?.verifymobileResponse?.user?.renewal_date);
    const currentYear = new Date().getFullYear();
    const yearRange = Array.from(
        { length: 11 },
        (_, index) => currentYear + index
    );
    console.log("Try programiz.pro", yearRange, cdate);
    const dispatch = useDispatch();
    const licenseStateId = useMemo(() => {
        return (
            finalverify?.license_state_id ||
            finalverify?.user?.license_state_id ||
            props?.route?.params?.dataVerify?.license_state_id ||
            props?.route?.params?.dataVerify?.allDat?.license_state_id ||
            AuthReducer?.verifymobileResponse?.user?.license_state_id
        );
    }, [
        finalverify,
        props?.route?.params,
        AuthReducer?.verifymobileResponse
    ]);
    useEffect(() => {
        const normalizeHandle = (value) => String(value || '').trim().toLowerCase().replace(/\s+/g, '').replace(/-/g, '');
        const validHandles = new Set([
            'physicianmd', 'physiciando', 'physiciandpm',
            'nursingrn', 'nursingaprn', 'nursingcna', 'nursinglpn'
        ]);
        const pi = DashboardReducer?.mainprofileResponse?.professional_information;
        const authUser = AuthReducer?.loginResponse?.user || AuthReducer?.signupResponse?.user || AuthReducer?.againloginsiginResponse?.user || {};
        const routeAllowStateInfoFlow = props?.route?.params?.allowStateInfoFlow === true;
        const userProf = pi?.profession && pi?.profession_type
            ? `${pi.profession} - ${pi.profession_type}`
            : (authUser?.profession && authUser?.profession_type
                ? `${authUser.profession} - ${authUser.profession_type}`
                : (authUser?.profession || ''));

        const isPhysicianUser = userProf ? validHandles.has(normalizeHandle(userProf)) : true;

        const primaryLic = DashboardReducer?.mainprofileResponse?.licensures?.[0] || AuthReducer?.verifymobileResponse?.user || finalverify || {};
        const licNum = String(primaryLic?.license_number || '').trim();
        const fromDt = String(primaryLic?.from_date || primaryLic?.renewal_date || '').trim();

        if (!routeAllowStateInfoFlow && (!isPhysicianUser || (licNum && (fromDt || primaryLic?.to_date) && fromDt !== '0000-00-00'))) {
            props.navigation.dispatch(
                CommonActions.reset({
                    index: 0,
                    routes: [{ name: "TabNav" }],
                })
            );
        }
    }, [DashboardReducer?.mainprofileResponse, AuthReducer, finalverify, props.navigation]);
    useEffect(() => {
        const initialStateId =
            selectedStateId ||
            licenseStateId ||
            DashboardReducer?.mainprofileResponse?.user_address?.state_id ||
            '';
        if (!initialStateId) return;
        connectionrequest()
            .then(() => {
                dispatch(cityWiseRequest(initialStateId));
            })
            .catch((err) => {
                showErrorAlert("Please connect to internet", err);
            });
    }, [selectedStateId, licenseStateId, DashboardReducer?.mainprofileResponse?.user_address?.state_id, isFocus]);
    const userLocation = AuthReducer?.verifymobileResponse?.user?.user_location || finalverify?.user_location || finalverify?.user?.user_location || props?.route?.params?.dataVerify?.user_location || props?.route?.params?.dataVerify?.allDat?.user_location || props?.route?.params?.dataVerify?.allDat?.user?.user_location;
    /**
* Remove last word utility.
* @param {*} text - Input value.
* @returns {*}
*/
    const removeLastWord = (text) => {
        const words = String(text || '').split(',')[0].trim();
        return sanitizeStateName(words);
    };
    const result = useMemo(() => {
        return userLocation ? removeLastWord(userLocation) : "";
    }, [userLocation]);
    const [opendatelic, setOpendatelic] = useState(false);
    const [rdate, setRdate] = useState("");
    const [opendatelicy, setOpendatelicy] = useState(false);
    const [cdate, setCdate] = useState(false);
    const [city, setCity] = useState("");
    const [zipcode, setZipcode] = useState("");
    const [npino, setNpino] = useState("");
    const [licno, setLicno] = useState("");
    const [cityId, setCityId] = useState("");
    const [citypicker, setCitypicker] = useState(false);
    const [cityallfetched, setCityallfetched] = useState([]);
    const [citywiseallow, setCitywiseallow] = useState([]);
    const [citysave, setCitysave] = useState([]);
    const [citypickeryear, setCitypickeryear] = useState(false);
    const [yearOnly, setYearOnly] = useState(false);
    console.log("final verify", finalverify)
    const shouldCallPracticeState = useMemo(() => {
        return (
            !AuthReducer?.verifymobileResponse?.user?.license_state_id ||
            !props?.route?.params?.dataVerify?.license_state_id ||
            !finalverify?.license_state_id ||
            !props?.route?.params?.dataVerify?.allDat?.license_state_id
        );
    }, [
        AuthReducer?.verifymobileResponse?.user?.license_state_id,
        props?.route?.params?.dataVerify?.license_state_id,
        finalverify?.license_state_id,
        finalverify?.user?.license_state_id,
        props?.route?.params?.dataVerify?.allDat?.license_state_id,
    ]);

    useEffect(() => {
        if (!Array.isArray(takestate) || takestate.length === 0) {
            Praticing_State();
        }
    }, [isFocus, takestate?.length]);
    /**
* Praticing state component.
* @returns {void}
*/
    const Praticing_State = () => {
        connectionrequest()
            .then(() => {
                dispatch(stateRequest(1));
            })
            .catch(err => {
                // console.log(err);
                showErrorAlert('Please connect to Internet', err);
            });
    }
    const activeStateId = useMemo(() => {
        return (
            selectedStateId ||
            licenseStateId ||
            DashboardReducer?.mainprofileResponse?.user_address?.state_id ||
            cityReq ||
            ''
        );
    }, [selectedStateId, licenseStateId, DashboardReducer?.mainprofileResponse?.user_address?.state_id, cityReq]);

    const displayLicensureState = useMemo(() => {
        return sanitizeStateName(
            selectedStateName ||
            result ||
            DashboardReducer?.mainprofileResponse?.user_address?.state_name ||
            '',
        );
    }, [selectedStateName, result, DashboardReducer?.mainprofileResponse?.user_address?.state_name]);

    const searchStateNamePratice = (text) => {
        const sourceList = Array.isArray(takestate) ? takestate : [];
        setStateSearch(text);
        if (text) {
            const needle = text.trim().toUpperCase();
            const matched = sourceList.filter((item) => {
                const label = String(item?.state_name || item?.name || '').toUpperCase();
                return label.indexOf(needle) > -1;
            });
            setFilteredStates(matched);
        } else {
            setFilteredStates(sourceList);
        }
    };

    const openStatePicker = () => {
        setFilteredStates(Array.isArray(takestate) ? takestate : []);
        setStateSearch('');
        setStatePicker(true);
    };

    const openCityPicker = () => {
        if (!activeStateId) {
            showErrorAlert("Select your licensure state");
            return;
        }
        setCitypicker(!citypicker);
    };

    useEffect(() => {
        const cachedStates = AuthReducer?.stateResponse?.states;
        if (Array.isArray(cachedStates) && cachedStates.length > 0 && takestate.length === 0) {
            setTakestate(cachedStates);
            setFilteredStates(cachedStates);
        }
    }, [AuthReducer?.stateResponse?.states, takestate.length]);

    const handleSelectState = (item) => {
        const nextId = item?.id ?? '';
        const nextName = sanitizeStateName(item?.state_name || item?.name || '');
        if (String(nextId) !== String(activeStateId)) {
            setCity('');
            setCityId('');
            setCitysave('');
            setCityallfetched([]);
            setCitywiseallow([]);
        }
        setSelectedStateId(nextId);
        setSelectedStateName(nextName);
        setCityReq(nextId);
        setStateSearch('');
        setFilteredStates(Array.isArray(takestate) ? takestate : []);
        setStatePicker(false);
        if (nextId) {
            cityTake(nextId);
        }
    };
    /**
* Search city handle utility.
* @param {*} text - Input value.
* @returns {void}
*/
    const searchCityHandle = text => {
        console.log(text, 'text12333');
        if (text) {
            const praticeState = cityallfetched?.filter(function (item) {
                console.log('item+++++++++++++++++++state', item);
                const itemData = item?.name
                    ? item?.name.toUpperCase() + item?.name.toUpperCase()
                    : ''.toUpperCase();
                const textDataPratice = text.trim().toUpperCase();
                const cityWiseTestData = itemData.indexOf(textDataPratice) > -1;
                console.log('cityWiseTestDataState', cityWiseTestData);
                return cityWiseTestData;
            });
            setCitywiseallow(praticeState);
            setCitysave(text);
        } else {
            setCitywiseallow(cityallfetched);
            setCitysave(text);
        }
    };
    /**
* Split formatted date helper.
* @param {*} dateString - Input value.
* @returns {Object}
*/
    function splitFormattedDate(dateString) {
        if (!dateString || isNaN(Date.parse(dateString))) {
            return {
                dayMonth: 'Date',
                year: 'Year'
            };
        }
        const date = new Date(dateString);
        const day = date.getDate();
        const month = date.toLocaleString('default', { month: 'long' });
        const year = date.getFullYear();
        const dayMonth = `${day} ${month}`;
        const yearStr = `${year}`;
        return {
            dayMonth,
            year: yearStr
        };
    }
    const dateStr = cdate ? cdate : "";
    const formattedDate = splitFormattedDate(dateStr);
    console.log(formattedDate?.dayMonth);
    console.log(formattedDate?.year);

    const finalShowDate = useMemo(() => {
        const renewalDate = AuthReducer?.verifymobileResponse?.user?.renewal_date || finalverify?.renewal_date || finalverify?.user?.renewal_date || props?.route?.params?.dataVerify?.allDat?.renewal_date || props?.route?.params?.dataVerify?.allDat?.user?.renewal_date;
        console.log(renewalDate, "renewalDate----------")
        if (renewalDate) {
            return splitFormattedDate(renewalDate).dayMonth;
        } else if (formattedDate?.dayMonth !== 'Date') {
            return formattedDate.dayMonth;
        } else {
            return "";
        }
    }, [AuthReducer?.verifymobileResponse?.user?.renewal_date, finalverify?.renewal_date, finalverify?.user?.renewal_date, formattedDate?.dayMonth, props?.route?.params?.dataVerify?.allDat]);

    /**
* Wrap data in double array utility.
* @returns {Array}
*/
    const wrapDataInDoubleArray = () => {
        const certificates = takestate;
        if (certificates) {
            return [certificates];
        }
        return [];
    };
    /**
* Fetch id by name utility.
* @param {*} data - Input value.
* @param {*} name - Input value.
* @returns {*}
*/
    const fetchIdByName = (data, name) => {
        if (!Array.isArray(data) || !name) return null;
        const foundItem = data.find(item => String(item?.state_name || item?.name || '').toLowerCase() === String(name).toLowerCase());
        return foundItem ? foundItem.id : null;
    };

    useEffect(() => {
        if (Array.isArray(takestate) && takestate.length > 0 && !selectedStateId) {
            const candidateStateName = sanitizeStateName(
                result || DashboardReducer?.mainprofileResponse?.user_address?.state_name || '',
            );
            const matchedById = licenseStateId || DashboardReducer?.mainprofileResponse?.user_address?.state_id;
            const matchedItem = matchedById
                ? takestate.find(item => String(item?.id) === String(matchedById))
                : candidateStateName
                    ? takestate.find(item => String(item?.state_name || item?.name || '').toLowerCase() === candidateStateName.toLowerCase())
                    : null;
            if (matchedItem) {
                setSelectedStateId(matchedItem.id);
                setSelectedStateName(sanitizeStateName(matchedItem.state_name || matchedItem.name));
                setCityReq(matchedItem.id);
            } else if (candidateStateName) {
                const stateId = fetchIdByName(takestate, candidateStateName);
                if (stateId) {
                    setSelectedStateId(stateId);
                    setSelectedStateName(candidateStateName);
                    setCityReq(stateId);
                }
            }
        }
    }, [takestate, selectedStateId, result, licenseStateId, DashboardReducer?.mainprofileResponse?.user_address?.state_id, DashboardReducer?.mainprofileResponse?.user_address?.state_name]);
    /**
* City take utility.
* @param {*} handletake - Input value.
* @returns {void}
*/
    const cityTake = (handletake) => {
        const handleID = handletake || selectedStateId || licenseStateId || DashboardReducer?.mainprofileResponse?.user_address?.state_id;
        if (!handleID) return;
        connectionrequest()
            .then(() => {
                dispatch(cityWiseRequest(handleID))
            })
            .catch((err) => {
                showErrorAlert("Please connect to internet", err)
            })
    }
    useEffect(() => {
        const handleIDs = selectedStateId || cityReq || licenseStateId || DashboardReducer?.mainprofileResponse?.user_address?.state_id;
        if (!handleIDs) return;
        connectionrequest()
            .then(() => {
                dispatch(cityWiseRequest(handleIDs))
            })
            .catch((err) => {
                showErrorAlert("Please connect to internet", err)
            })
    }, [selectedStateId, cityReq, licenseStateId, DashboardReducer?.mainprofileResponse?.user_address?.state_id])
    console.log(finalShowDate, "finaldatae");
    /**
* Handles city name.
* @param {*} did - Input value.
* @returns {void}
*/
    const handleCityName = (did) => {
        setCity(did?.name);
        setCityId(did.id)
        setCitypicker(false);
    }
    useEffect(() => {
        if (city) {
            setCitysave("");
        }
    }, [city])
    useEffect(() => {
        if (!citysave && AuthReducer?.cityWiseResponse?.cities) {
            setCitywiseallow(AuthReducer?.cityWiseResponse?.cities)
        }
    }, [citysave])
    const animatedValuespass = useRef(new Animated.Value(1)).current;
    const scaleValuesespass = useRef(new Animated.Value(0)).current;
    const animatedValuesemail = useRef(new Animated.Value(1)).current;
    const scaleValuesemail = useRef(new Animated.Value(0)).current;
    const animatedValueslic = useRef(new Animated.Value(1)).current;
    const scaleValueselic = useRef(new Animated.Value(0)).current;
    const animatedValuesnpi = useRef(new Animated.Value(1)).current;
    const scaleValuesnpi = useRef(new Animated.Value(0)).current;
    const animatedValuesdate = useRef(new Animated.Value(1)).current;
    const scaleValuesesdate = useRef(new Animated.Value(0)).current;
    const animatedValuesyear = useRef(new Animated.Value(1)).current;
    const scaleValuesesyear = useRef(new Animated.Value(0)).current;
    useEffect(() => {
        const targetScaleprof = city ? 1 : 0.8;
        Animated.parallel([
            Animated.timing(animatedValuespass, {
                toValue: city ? 1 : 0,
                duration: 600,
                easing: Easing.out(Easing.quad),
                useNativeDriver: true,
            }),
            Animated.timing(scaleValuesespass, {
                toValue: targetScaleprof,
                duration: 600,
                easing: Easing.out(Easing.quad),
                useNativeDriver: true,
            }),
        ]).start();
    }, [city]);
    useEffect(() => {
        const targetyear = cdate ? 1 : 0.8;
        Animated.parallel([
            Animated.timing(animatedValuesyear, {
                toValue: cdate ? 1 : 0,
                duration: 600,
                easing: Easing.out(Easing.quad),
                useNativeDriver: true,
            }),
            Animated.timing(scaleValuesesyear, {
                toValue: targetyear,
                duration: 600,
                easing: Easing.out(Easing.quad),
                useNativeDriver: true,
            }),
        ]).start();
    }, [cdate]);
    useEffect(() => {
        const targetDate = AuthReducer?.verifymobileResponse?.user?.renewal_date
            || finalverify?.renewal_date || finalverify?.user?.renewal_date || props?.route?.params?.dataVerify?.allDat?.renewal_date || props?.route?.params?.dataVerify?.allDat?.user?.renewal_date
            || formattedDate?.dayMonth ? 1 : 0.8;
        Animated.parallel([
            Animated.timing(animatedValuesdate, {
                toValue: AuthReducer?.verifymobileResponse?.user?.renewal_date
                    || finalverify?.renewal_date || finalverify?.user?.renewal_date || props?.route?.params?.dataVerify?.allDat?.renewal_date || props?.route?.params?.dataVerify?.allDat?.user?.renewal_date
                    || (formattedDate?.dayMonth && formattedDate?.dayMonth !== 'Date') ? 1 : 0,
                duration: 600,
                easing: Easing.out(Easing.quad),
                useNativeDriver: true,
            }),
            Animated.timing(scaleValuesesdate, {
                toValue: targetDate,
                duration: 600,
                easing: Easing.out(Easing.quad),
                useNativeDriver: true,
            }),
        ]).start();
    }, [AuthReducer?.verifymobileResponse?.user?.renewal_date
        || finalverify?.renewal_date || finalverify?.user?.renewal_date || props?.route?.params?.dataVerify?.allDat?.renewal_date
        || formattedDate?.dayMonth]);
    useEffect(() => {
        const targetlicno = licno ? 1 : 0.8;
        Animated.parallel([
            Animated.timing(animatedValueslic, {
                toValue: licno ? 1 : 0,
                duration: 600,
                easing: Easing.out(Easing.quad),
                useNativeDriver: true,
            }),
            Animated.timing(scaleValueselic, {
                toValue: targetlicno,
                duration: 600,
                easing: Easing.out(Easing.quad),
                useNativeDriver: true,
            }),
        ]).start();
    }, [licno]);
    useEffect(() => {
        const targetnpino = npino ? 1 : 0.8;
        Animated.parallel([
            Animated.timing(animatedValuesnpi, {
                toValue: npino ? 1 : 0,
                duration: 600,
                easing: Easing.out(Easing.quad),
                useNativeDriver: true,
            }),
            Animated.timing(scaleValuesnpi, {
                toValue: targetnpino,
                duration: 600,
                easing: Easing.out(Easing.quad),
                useNativeDriver: true,
            }),
        ]).start();
    }, [npino]);
    useEffect(() => {
        const targetScaleprofZipcode = zipcode ? 1 : 0.8;
        Animated.parallel([
            Animated.timing(animatedValuesemail, {
                toValue: zipcode ? 1 : 0,
                duration: 600,
                easing: Easing.out(Easing.quad),
                useNativeDriver: true,
            }),
            Animated.timing(scaleValuesemail, {
                toValue: targetScaleprofZipcode,
                duration: 600,
                easing: Easing.out(Easing.quad),
                useNativeDriver: true,
            }),
        ]).start();
    }, [zipcode]);
    /**
* Handles yearcust.
* @param {*} don - Input value.
* @returns {void}
*/
    const handleYearcust = (don) => {
        setCdate(don);
        setCitypickeryear(false);
    }
    const cellNoRegexwpdd = /^\d{10}$/;
    const isValidWhatsappNodd = npino?.length > 0 && !cellNoRegexwpdd.test(npino);
    /**
* Handles state infor save.
* @returns {void}
*/
    const handleStateInforSave = () => {
        const renewalDate =
            AuthReducer?.verifymobileResponse?.user?.renewal_date ||
            finalverify?.renewal_date ||
            finalverify?.user?.renewal_date ||
            props?.route?.params?.dataVerify?.allDat?.renewal_date ||
            props?.route?.params?.dataVerify?.allDat?.user?.renewal_date;
        if (!activeStateId) {
            showErrorAlert("Select your licensure state");
        } else if (!city) {
            showErrorAlert("Select your city");
        } else if (!zipcode) {
            showErrorAlert("Enter your zipcode")
        } else if (isValidWhatsappNodd) {
            showErrorAlert("NPI must be 10 digits only")
        } else if (!licno) {
            showErrorAlert("Enter your license number")
        } else if (!cdate) {
            if (!renewalDate) {
                showErrorAlert("Select your licensure renewal date and year");
            } else {
                showErrorAlert("Select your licensure renewal year");
            }
        } else {
            let obj = {
                "state_id": activeStateId,
                "license_state_id": activeStateId,
                "license_number": licno,
                "license_expiry_date": AuthReducer?.verifymobileResponse?.user?.renewal_date
                    ? `${moment(AuthReducer?.verifymobileResponse?.user?.renewal_date, "MMM DD").format("DD-MM")}-${cdate}`
                    : finalverify?.renewal_date
                        ? `${moment(finalverify?.renewal_date, "MMM DD").format("DD-MM")}-${cdate}`
                        : finalverify?.user?.renewal_date
                            ? `${moment(finalverify.user.renewal_date, "MMM DD").format("DD-MM")}-${cdate}`
                            : props?.route?.params?.dataVerify?.allDat?.renewal_date
                                ? `${moment(props?.route?.params?.dataVerify?.allDat?.renewal_date, "MMM DD").format("DD-MM")}-${cdate}`
                                : cdate,
                "zip_code": zipcode,
                "city_id": cityId,
                "npi_number": npino ? npino : ""
            }
            connectionrequest()
                .then(() => {
                    if (props?.route?.params?.allowStateInfoFlow === true) {
                        const stateId = activeStateId;
                        const expiryDate = moment(obj.license_expiry_date, ['DD-MM-YYYY', moment.ISO_8601], true);
                        if (!stateId || !expiryDate.isValid()) {
                            showErrorAlert('Please check your state and license expiry date');
                            return;
                        }
                        pendingLicenseRef.current = {
                            stateId,
                            licenseNumber: licno.trim(),
                            expiryDate: expiryDate.format('YYYY-MM-DD'),
                        };
                        licenseSaveAttemptedRef.current = false;
                    }
                    hasSubmittedRef.current = true;
                    dispatch(stateInformSaveRequest(obj))
                })
                .catch((err) => { showErrorAlert("Please connect to internet", err) })
        }
    }
    if (status == '' || AuthReducer.status != status) {
        switch (AuthReducer.status) {
            case 'Auth/stateRequest':
                status = AuthReducer.status;
                break;
            case 'Auth/stateSuccess': {
                status = AuthReducer.status;
                const nextStates = Array.isArray(AuthReducer?.stateResponse?.states) ? AuthReducer.stateResponse.states : [];
                setTakestate(nextStates);
                setFilteredStates(nextStates);
                // Output: The ID for "Alabama" is: 2
                break;
            }
            case 'Auth/stateFailure':
                status = AuthReducer.status;
                break;
            case 'Auth/cityWiseRequest':
                status = AuthReducer.status;
                break;
            case 'Auth/cityWiseSuccess':
                status = AuthReducer.status;
                setCityallfetched(AuthReducer?.cityWiseResponse?.cities);
                setCitywiseallow(AuthReducer?.cityWiseResponse?.cities);
                break;
            case 'Auth/cityWiseFailure':
                status = AuthReducer.status;
                break;
            case 'Auth/stateInformSaveRequest':
                status = AuthReducer.status;
                break;
            case 'Auth/stateInformSaveSuccess': {
                status = AuthReducer.status;
                setGtprof(true);
                setNoloadnew(true);
                /**
* Save flags and request dashboard utility.
*
* @async
* @returns {Promise<*>}
*/
                const saveFlagsAndRequestDashboard = async () => {
                    try {
                        const flags = await readNonUsaPermanentFlags();
                        if (flags?.professionUpdateRequired) {
                            await markNonUsaStateLicenseFlowCompleted();
                        }
                    } catch (err) {
                        console.log("Error checking/updating permanent flags on save state:", err);
                    }
                    try {
                        const loginHandleProccess = await AsyncStorage.getItem(constants.TOKEN);
                        let objToken = { "token": loginHandleProccess || AuthReducer?.loginsiginResponse?.token, "key": {} }
                        dispatch(dashMbRequest(objToken));
                    } catch (err) {
                        console.log("Error dispatching dashMbRequest:", err);
                    }
                };
                saveFlagsAndRequestDashboard();
                break;
            }
            case 'Auth/stateInformSaveFailure':
                status = AuthReducer.status;
                hasSubmittedRef.current = false;
                setNoloadnew(false);
                break;
        }
    }
    if (status1 == '' || DashboardReducer.status != status1) {
        switch (DashboardReducer.status) {
            case 'Dashboard/dashMbRequest':
                status1 = DashboardReducer.status;
                break;
            case 'Dashboard/dashMbSuccess':
                status1 = DashboardReducer.status;
                if (!hasSubmittedRef.current) {
                    break;
                }
                if (pendingLicenseRef.current) {
                    const pendingLicense = pendingLicenseRef.current;
                    const savedLicenses = DashboardReducer?.dashMbResponse?.data?.licensures;
                    const hasSavedLicense = Array.isArray(savedLicenses) && savedLicenses.some(license =>
                        String(license.state_id) === String(pendingLicense.stateId) &&
                        String(license.license_number || '').trim() === pendingLicense.licenseNumber
                    );
                    if (!hasSavedLicense && !licenseSaveAttemptedRef.current) {
                        licenseSaveAttemptedRef.current = true;
                        const licenseData = new FormData();
                        licenseData.append('id', 0);
                        licenseData.append('state_id', pendingLicense.stateId);
                        licenseData.append('from_date', '');
                        licenseData.append('to_date', pendingLicense.expiryDate);
                        licenseData.append('license_number', pendingLicense.licenseNumber);
                        licenseData.append('delete_file', 1);
                        dispatch(stateLicesenseRequest(licenseData));
                        break;
                    }
                    pendingLicenseRef.current = null;
                }
                hasSubmittedRef.current = false;
                console.log("DashboardReducer999912222", DashboardReducer.dashMbResponse.data?.licensures);
                const uniqueStates = DashboardReducer?.dashMbResponse?.data?.licensures?.filter((state, index, self) => {
                    return index === self.findIndex((s) =>
                        s.state_id === state.state_id &&
                        s.board_id === state.board_id
                    );
                });
                setNoloadnew(false);
                dispatch(mainprofileRequest({}))
                setFulldashbaord(uniqueStates);
                (async () => {
                    const eligible = await isCheckMembershipEligible(DashboardReducer, AuthReducer);
                    if (eligible) {
                        props.navigation.navigate("CheckMembership", { isEligible: true });
                    } else {
                        props.navigation.dispatch(
                            CommonActions.reset({
                                index: 0,
                                routes: [{ name: "TabNav", params: { initialRoute: "Home", detectmain: "newadd" } }],
                            })
                        );
                    }
                })();
                break;
            case 'Dashboard/dashMbFailure':
                status1 = DashboardReducer.status;
                hasSubmittedRef.current = false;
                setNoloadnew(false);
                break;
            case 'Dashboard/stateLicesenseSuccess':
                status1 = DashboardReducer.status;
                if (pendingLicenseRef.current && licenseSaveAttemptedRef.current) {
                    (async () => {
                        const token = await AsyncStorage.getItem(constants.TOKEN);
                        dispatch(dashMbRequest({ token: token || AuthReducer?.loginsiginResponse?.token, key: {} }));
                    })().catch(() => {
                        hasSubmittedRef.current = false;
                        setNoloadnew(false);
                        showErrorAlert('Unable to refresh your state license. Please try again.');
                    });
                }
                break;
            case 'Dashboard/stateLicesenseFailure':
                status1 = DashboardReducer.status;
                if (pendingLicenseRef.current) {
                    hasSubmittedRef.current = false;
                    setNoloadnew(false);
                    showErrorAlert('Unable to save your state license. Please try again.');
                }
                break;
        }
    }
    useEffect(() => {
        /**
* On back press utility.
* @returns {boolean}
*/
        const onBackPress = () => {
            return true;
        };
        const backHandler = BackHandler.addEventListener(
            'hardwareBackPress',
            onBackPress
        );
        return () => backHandler.remove();
    }, []);
    const displayCity = city && city.length > 14
        ? `${city.substring(0, 10).trimEnd()}..`
        : city;
    useEffect(() => {
        const specialtyData = DashboardReducer?.mainprofileResponse?.specialities;

        if (specialtyData && typeof specialtyData == "object") {
            const finalDate = Object.values(specialtyData)?.[0];
            setThoun(finalDate);
        } else {
            setThoun(null);
        }
    }, [DashboardReducer?.mainprofileResponse?.specialities]);
    const selectedDate = useMemo(() => {
        if (!cdate) return new Date();
        const d = new Date(cdate);
        return isNaN(d) ? new Date() : d;
    }, [cdate]);
    useLayoutEffect(() => {
        props.navigation.setOptions({ gestureEnabled: false });
    }, []);
    return (
        <>
            <MyStatusBar barStyle={'light-content'} backgroundColor={Colorpath.Pagebg} />
            <SafeAreaView style={{ flex: 1, backgroundColor: Colorpath.Pagebg }}>
                {statePicker ? (
                    <PraticingStateComponent
                        handlePratcing={handleSelectState}
                        slistpratice={filteredStates}
                        setPratice={setStatePicker}
                        searchpratice={stateSearch}
                        searchStateNamePratice={searchStateNamePratice}
                        setSearchpratice={setStateSearch}
                    />
                ) : citypicker ? (<CityComponent
                    handleCityName={handleCityName}
                    setCitypicker={setCitypicker}
                    citysave={citysave}
                    searchCityHandle={searchCityHandle}
                    citywiseallow={citywiseallow} />) : citypickeryear ? (
                        <CustomizedYear yearRange={yearRange} setCitypickeryear={setCitypickeryear} handleYearcust={handleYearcust} />
                    ) : <>
                    <Loader
                        visible={AuthReducer?.status == 'Auth/stateInformSaveRequest' || noloadnew} />
                    <View style={Platform?.OS === 'ios' ? { flexDirection: "row", marginBottom: normalize(35) } : { marginTop: normalize(10) }}>
                        {/* <Header
                            onPress={() => props.navigation.goBack()}
                            tintColor={Colorpath.black}
                        /> */}
                        {/* <View style={{ top: normalize(18), marginRight: normalize(20), justifyContent: "center", alignContent: "center" }}>
                            <SeasonalLogo
                                source={Imagepath.eMedfulllogo}
                                style={{ alignSelf: "center", height: normalize(40), width: normalize(212), resizeMode: "contain" }}
                            />
                        </View> */}

                        {/* <View style={{ width: normalize(260) }} /> */}
                    </View>
                    <KeyboardAvoidingView
                        style={{ flex: 1 }}
                        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
                    >
                        <ScrollView contentContainerStyle={{ paddingBottom: normalize(120) }}>
                            <View style={{ paddingHorizontal: normalize(14), paddingVertical: normalize(10) }}>
                                <Text style={{ fontFamily: Fonts.InterSemiBold, fontWeight: "bold", fontSize: 22, color: '#000000' }}>
                                    {"License Information"}
                                </Text>
                            </View>
                            <View style={{ paddingHorizontal: normalize(18) }}>
                                <Text style={{ fontFamily: Fonts.InterMedium, fontSize: 13, color: '#666666' }}>
                                    {"Fill the remaining fields to complete the signup process"}
                                </Text>
                            </View>
                            <View style={{ justifyContent: "center", alignItems: "center", paddingVertical: normalize(10) }}>
                                <View
                                    style={{
                                        width: normalize(290),
                                        borderRadius: normalize(10),
                                        backgroundColor: "#FFFFFF",
                                        paddingHorizontal: normalize(10),
                                        paddingVertical: normalize(10),
                                    }}
                                >
                                    <View style={{ width: normalize(230) }}>
                                        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingVertical: normalize(2) }}>
                                            <Text style={{ fontFamily: Fonts.InterMedium, fontSize: 14, color: "#999999" }}>
                                                {"First Name"}
                                            </Text>
                                            <Text style={{ fontFamily: Fonts.InterMedium, fontSize: 14, color: "#999999" }}>
                                                {"Last Name"}
                                            </Text>
                                        </View>
                                        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingVertical: normalize(2) }}>
                                            <Text style={{ fontFamily: Fonts.InterSemiBold, fontWeight: "bold", fontSize: 16, color: "#000000" }}>
                                                {AuthReducer?.verifymobileResponse?.user?.firstname || finalverify?.firstname || finalverify?.user?.firstname || props?.route?.params?.dataVerify?.firstname || props?.route?.params?.dataVerify?.allDat?.firstname || props?.route?.params?.dataVerify?.allDat?.user?.firstname || DashboardReducer?.mainprofileResponse?.personal_information?.firstname}
                                            </Text>
                                            <Text style={{ fontFamily: Fonts.InterSemiBold, fontWeight: "bold", fontSize: 16, color: "#000000", width: Platform.OS === 'ios' ? normalize(50) : normalize(60) }}>
                                                {AuthReducer?.verifymobileResponse?.user?.lastname || finalverify?.lastname || finalverify?.user?.lastname || props?.route?.params?.dataVerify?.lastname || props?.route?.params?.dataVerify?.allDat?.lastname || props?.route?.params?.dataVerify?.allDat?.user?.lastname || DashboardReducer?.mainprofileResponse?.personal_information?.lastname}
                                            </Text>
                                        </View>
                                    </View>
                                    <View style={{ width: normalize(230) }}>
                                        <View style={{ paddingHorizontal: normalize(0), paddingVertical: normalize(10) }}>
                                            {/* Header Row */}
                                            <View style={{
                                                flexDirection: "row",
                                                justifyContent: "space-between",
                                                alignItems: "center",
                                                paddingVertical: normalize(2)
                                            }}>
                                                <Text style={{
                                                    fontFamily: Fonts.InterMedium,
                                                    fontSize: 14,
                                                    color: "#999999",
                                                    flex: 1
                                                }}>
                                                    {"Profession"}
                                                </Text>
                                                <Text style={{
                                                    fontFamily: Fonts.InterMedium,
                                                    fontSize: 14,
                                                    color: "#999999",
                                                    textAlign: "right",
                                                    marginRight: normalize(7)
                                                    // width: normalize(90) // Fixed width for proper alignment
                                                }}>
                                                    {"Specialty"}
                                                </Text>
                                            </View>
                                            <View style={{
                                                flexDirection: "row",
                                                justifyContent: "space-between",
                                                alignItems: "center",
                                                paddingVertical: normalize(2)
                                            }}>
                                                <View style={{ flex: 0.8 }}>
                                                    <Text style={{
                                                        fontFamily: Fonts.InterSemiBold,
                                                        fontWeight: "bold",
                                                        fontSize: 16,
                                                        color: "#000000",
                                                    }}>
                                                        {(() => {
                                                            const prof = AuthReducer?.verifymobileResponse?.user?.profession ||
                                                                finalverify?.profession ||
                                                                finalverify?.user?.profession ||
                                                                props?.route?.params?.dataVerify?.profession ||
                                                                props?.route?.params?.dataVerify?.allDat?.profession || props?.route?.params?.dataVerify?.allDat?.user?.profession || DashboardReducer?.mainprofileResponse?.professional_information?.profession;
                                                            const type = AuthReducer?.verifymobileResponse?.user?.profession_type ||
                                                                finalverify?.profession_type ||
                                                                finalverify?.user?.profession_type ||
                                                                props?.route?.params?.dataVerify?.profession_type ||
                                                                props?.route?.params?.dataVerify?.allDat?.profession_type || props?.route?.params?.dataVerify?.allDat?.user?.profession_type || DashboardReducer?.mainprofileResponse?.professional_information?.profession_type;

                                                            const profession = String(prof || '').trim();
                                                            const professionType = String(type || '').trim();
                                                            const existingType = profession.split(/[\s-]+/).pop();
                                                            return profession && professionType && existingType.toLowerCase() !== professionType.toLowerCase()
                                                                ? `${profession}-${professionType}`
                                                                : profession || professionType;
                                                        })()}
                                                    </Text>
                                                </View>
                                                <View style={{ width: Platform.OS === 'ios' ? normalize(52) : normalize(60) }}>
                                                    <Text style={{
                                                        fontFamily: Fonts.InterSemiBold,
                                                        fontWeight: "bold",
                                                        fontSize: 16,
                                                        color: "#000000",
                                                        width: normalize(105),
                                                        // backgroundColor:"yellow"
                                                        // textAlign: "right",
                                                    }}>
                                                        {specialityValue ? specialityValue : thoun || ""}
                                                    </Text>
                                                </View>
                                            </View>
                                        </View>
                                    </View>
                                    <View style={{ paddingHorizontal: normalize(0), paddingVertical: normalize(0) }}>
                                        <TouchableOpacity
                                            onPress={openStatePicker}
                                            style={styles.formContainer}
                                        >
                                            <InputField
                                                dropdownPresentation
                                                label="Licensure State*"
                                                value={displayLicensureState}
                                                placeholder=""
                                                placeholderTextColor="#949494"
                                                keyboardType="default"
                                                showCountryCode={false}
                                                maxLength={50}
                                                editable={false}
                                                leftIcon={<DropdownIcon name="chevron-small-down" size={25} color="#949494" />}
                                                onLeftIconPress={openStatePicker}
                                                marginleft={normalize(250)}
                                                onwholePress={openStatePicker}
                                                spaceneeded={true}
                                            />
                                        </TouchableOpacity>
                                    </View>
                                    <View style={{ flexDirection: "row" }}>
                                        <View style={{ flex: 1, paddingHorizontal: normalize(0), paddingVertical: normalize(0), marginRight: 8 }}>
                                            <View>
                                                <TouchableOpacity
                                                    onPress={openCityPicker}
                                                    style={[styles.formContainerrow]}
                                                >
                                                    {/* <CustomInputTouchable
                                                        label="City*"
                                                        value={city ? `${city.split(' ')[0]}...` : ''}
                                                        placeholder=""
                                                        placeholderTextColor="#949494"
                                                        rightIcon={<DropdownIcon name="chevron-small-down" size={25} color="#949494" />}
                                                        onPress={() => setCitypicker(!citypicker)}
                                                        onIconpres={() => setCitypicker(!citypicker)}
                                                    /> */}
                                                    <InputField dropdownPresentation
                                                        label="City*"
                                                        value={displayCity}
                                                        placeholder=""
                                                        placeholderTextColor="#949494"
                                                        keyboardType="default"
                                                        showCountryCode={false}
                                                        maxLength={15}
                                                        editable={false}
                                                        leftIcon={<DropdownIcon name="chevron-small-down" size={25} color="#949494" />}
                                                        onLeftIconPress={openCityPicker}
                                                        marginleft={normalize(105)}
                                                        onwholePress={openCityPicker}
                                                        spaceneeded={true}
                                                    />
                                                </TouchableOpacity>
                                            </View>
                                        </View>

                                        <View style={{ flex: 1, paddingHorizontal: normalize(0), paddingVertical: normalize(0), marginLeft: 8 }}>
                                            <View>
                                                <View style={{
                                                    flex: 0.5,
                                                    top: normalize(0)
                                                }}>
                                                    <InputField
                                                        label="Zipcode*"
                                                        value={zipcode}
                                                        onChangeText={setZipcode}
                                                        placeholder=""
                                                        placeholderTextColor="#949494"
                                                        keyboardType="default"
                                                        showCountryCode={false}
                                                        maxLength={6}
                                                    />
                                                </View>
                                            </View>
                                        </View>
                                    </View>
                                    {/* <View style={{ paddingHorizontal: normalize(0), paddingVertical: normalize(5) }}>
                                        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingVertical: normalize(2) }}>
                                            <TouchableOpacity onPress={() => { setCitypicker(!citypicker) }}>
                                                <DropdownInputs
                                                    label={city ? "City*" : null}
                                                    placeholder="Select city*"
                                                    value={city ? `${city.split(' ')[0]}...` : ''}
                                                    editable={false}
                                                    style={{ height: normalize(40), width: normalize(130), paddingVertical: 0, fontSize: 12, color: "#000000", fontFamily: Fonts.InterSemiBold, fontWeight: "bold" }}
                                                    dropdownIcon={true}
                                                    animatedValue={animatedValuespass}
                                                    scaleValue={scaleValuesespass}
                                                    dropdisable={false}
                                                    onDropdownPress={() => {
                                                        setCitypicker(!citypicker);
                                                    }}
                                                    isDatachange={city ? 'arrow-drop-up' : 'arrow-drop-down'}
                                                />
                                            </TouchableOpacity>
                                            <View style={{ flexDirection: "column" }}>
                                                <Animated.View style={{ opacity: animatedValuesemail, transform: [{ scale: scaleValuesemail }] }}>
                                                    {zipcode ? (
                                                        <View>
                                                            <Text style={{ fontFamily: Fonts.InterMedium, fontSize: 14, color: "#999999" }}>
                                                                {"Zipcode*"}
                                                            </Text>
                                                        </View>
                                                    ) : null}
                                                </Animated.View>
                                                <View
                                                    style={{
                                                        borderBottomColor: '#000000',
                                                        borderBottomWidth: 0.5,
                                                        marginTop: zipcode ? normalize(0) : normalize(8)
                                                    }}>
                                                    <TextInput
                                                        editable
                                                        maxLength={6}
                                                        onChangeText={(val) => { setZipcode(val) }}
                                                        value={zipcode}
                                                        style={{ height: normalize(40), width: normalize(120), paddingVertical: 0, fontSize: 12, color: "#000000", fontFamily: Fonts.InterMedium }}
                                                        placeholder="Zipcode*"
                                                        placeholderTextColor={"RGB(170, 170, 170)"}
                                                        keyboardType="default"
                                                    />
                                                </View>
                                            </View>
                                        </View>
                                    </View> */}
                                    <View>
                                        <View style={{ paddingHorizontal: normalize(0), paddingVertical: normalize(0) }}>
                                            <View style={{
                                                flexDirection: 'row',
                                                flex: 1
                                            }}>
                                                <View style={{
                                                    flex: 1,
                                                    paddingRight: normalize(0)
                                                }}>
                                                    <InputField
                                                        label="NPI Number"
                                                        value={npino}
                                                        onChangeText={setNpino}
                                                        placeholder=""
                                                        placeholderTextColor="#949494"
                                                        keyboardType="default"
                                                        showCountryCode={false}
                                                        maxLength={10}
                                                    />
                                                </View>
                                            </View>
                                        </View>
                                        {isValidWhatsappNodd && (
                                            <View style={{ bottom: normalize(5) }}>
                                                <Text
                                                    style={{
                                                        fontFamily: Fonts.InterSemiBold,
                                                        fontSize: 12,
                                                        color: 'red',
                                                        fontWeight: "bold"
                                                    }}>
                                                    {"Please enter valid npi number"}
                                                </Text>
                                            </View>
                                        )}
                                    </View>
                                    {/* <View style={{ paddingHorizontal: normalize(0), paddingVertical: normalize(0) }}>
                                        <Animated.View style={{ opacity: animatedValuesnpi, transform: [{ scale: scaleValuesnpi }] }}>
                                            {npino ? (
                                                <View>
                                                    <Text style={{ fontFamily: Fonts.InterMedium, fontSize: 14, color: "#999999" }}>
                                                        {"NPI Number"}
                                                    </Text>
                                                </View>
                                            ) : null}
                                        </Animated.View>
                                        <View
                                            style={{
                                                borderBottomColor: '#000000',
                                                borderBottomWidth: 0.5,
                                                // marginTop: normalize(5)
                                            }}>
                                            <TextInput
                                                editable
                                                maxLength={10}
                                                onChangeText={(val) => { setNpino(val) }}
                                                value={npino}
                                                style={{ height: normalize(40), width: normalize(270), paddingVertical: 0, fontSize: 12, color: "#000000", fontFamily: Fonts.InterMedium }}
                                                placeholder="NPI Number"
                                                placeholderTextColor={"RGB(170, 170, 170)"}
                                                keyboardType="number-pad"
                                            />
                                        </View>

                                    </View> */}
                                    {/* <View style={{ paddingHorizontal: normalize(0), paddingVertical: normalize(10) }}>
                                        <Animated.View style={{ opacity: animatedValueslic, transform: [{ scale: scaleValueselic }] }}>
                                            {licno ? (
                                                <View>
                                                    <Text style={{ fontFamily: Fonts.InterMedium, fontSize: 14, color: "#999999" }}>
                                                        {"Licensure Number*"}
                                                    </Text>
                                                </View>
                                            ) : null}
                                        </Animated.View>
                                        <View
                                            style={{
                                                borderBottomColor: '#000000',
                                                borderBottomWidth: 0.5,
                                                // marginTop: normalize(5)
                                            }}>
                                            <TextInput
                                                editable
                                                onChangeText={(val) => { setLicno(val) }}
                                                value={licno}
                                                style={{ height: normalize(40), width: normalize(270), paddingHorizontal: 5, top: 5, fontSize: 12, color: "#000000", fontFamily: Fonts.InterMedium, }}
                                                placeholder="Licensure Number*"
                                                placeholderTextColor={"RGB(170, 170, 170)"}
                                                keyboardType="default"
                                            />
                                        </View>
                                    </View> */}
                                    <View style={{ paddingHorizontal: normalize(0), paddingVertical: normalize(0) }}>
                                        <View style={{
                                            flexDirection: 'row',
                                            flex: 1
                                        }}>
                                            <View style={{
                                                flex: 1,
                                                paddingRight: normalize(0)
                                            }}>
                                                <InputField
                                                    label="Licensure Number*"
                                                    value={licno}
                                                    onChangeText={setLicno}
                                                    placeholder=""
                                                    placeholderTextColor="#949494"
                                                    keyboardType="default"
                                                    showCountryCode={false}
                                                />
                                            </View>
                                        </View>
                                    </View>
                                    {finalShowDate && !yearOnly ? <View style={{ flexDirection: "row" }}>
                                        <View style={{ flex: 1, paddingHorizontal: normalize(0), paddingVertical: normalize(0) }}>
                                            <View>
                                                <View style={[styles.formContainerrow]}>
                                                    {/* <CustomInput
                                                        label={AuthReducer?.verifymobileResponse?.user?.renewal_date
                                                            || finalverify?.renewal_date || props?.route?.params?.dataVerify?.allDat?.renewal_date
                                                            || formattedDate?.dayMonth ? "Date*" : "Date*"}
                                                        value={AuthReducer?.verifymobileResponse?.user?.renewal_date
                                                            || finalverify?.renewal_date || props?.route?.params?.dataVerify?.allDat?.renewal_date
                                                            || formattedDate?.dayMonth}
                                                        placeholder={""}
                                                        placeholderTextColor="#949494"
                                                        maxlength={100}
                                                        editab={false}
                                                    // rightIcon={<Icon name="visibility" size={20} color="#000" />}
                                                    // onRightIconPress={() => console.log('Icon pressed')}
                                                    /> */}
                                                    <InputField
                                                        label={AuthReducer?.verifymobileResponse?.user?.renewal_date
                                                            || finalverify?.renewal_date || props?.route?.params?.dataVerify?.allDat?.renewal_date
                                                            || formattedDate?.dayMonth ? "Renewal Date*" : "Renewal Date*"}
                                                        value={AuthReducer?.verifymobileResponse?.user?.renewal_date
                                                            || finalverify?.renewal_date || props?.route?.params?.dataVerify?.allDat?.renewal_date
                                                            || formattedDate?.dayMonth}
                                                        placeholder=""
                                                        placeholderTextColor="#949494"
                                                        keyboardType="default"
                                                        showCountryCode={false}
                                                        maxLength={100}
                                                        editable={false}
                                                    />
                                                </View>
                                            </View>
                                        </View>
                                        <View style={{ flex: 1, paddingHorizontal: normalize(0), paddingVertical: normalize(0), marginLeft: 10 }}>
                                            <View>
                                                <TouchableOpacity onPress={() => setCitypickeryear(!citypickeryear)}>
                                                    <View style={{
                                                        flex: 0.5,
                                                    }}>
                                                        <InputField dropdownPresentation
                                                            label={cdate ? "Renewal Year*" : "Renewal Year*"}
                                                            value={cdate ? cdate.toString() : ""}
                                                            placeholder=""
                                                            placeholderTextColor="#949494"
                                                            keyboardType="default"
                                                            showCountryCode={false}
                                                            maxLength={100}
                                                            editable={false}
                                                            leftIcon={<DropdownIcon name="chevron-small-down" size={25} color="#949494" />}
                                                            onLeftIconPress={() => setCitypickeryear(!citypickeryear)}
                                                            marginleft={normalize(105)}
                                                            onwholePress={() => setCitypickeryear(!citypickeryear)}
                                                            spaceneeded={true}
                                                        />
                                                        {/* <CustomInputTouchable
                                                        label={cdate ? "Year*" : "Year*"}
                                                        value={cdate ? cdate.toString() : ""}
                                                        placeholder={""}
                                                        placeholderTextColor="#949494"
                                                        rightIcon={<DropdownIcon name="chevron-small-down" size={25} color="#949494" />}
                                                        onPress={() => setCitypickeryear(!citypickeryear)}
                                                        onIconpres={() => setCitypickeryear(!citypickeryear)}
                                                    /> */}
                                                    </View>
                                                </TouchableOpacity>
                                            </View>
                                        </View>
                                    </View> : <View style={{ paddingHorizontal: normalize(0), paddingVertical: normalize(0) }}>
                                        <View style={styles.content}>
                                            <View style={styles.formContainer}>
                                                <TouchableOpacity onPress={() => {
                                                    setOpendatelicy(true);
                                                    setYearOnly(true);
                                                }}>
                                                    <InputField
                                                        label={cdate ? "Licensure Renewal Date & Year*" : "Licensure Renewal Date & Year*"}
                                                        value={(() => {
                                                            const rawDate = cdate || "";
                                                            if (moment(rawDate, moment.ISO_8601, true).isValid() ||
                                                                moment(rawDate, "YYYY-MM-DD", true).isValid()) {
                                                                return moment(rawDate).format("MMM DD, YYYY");
                                                            }
                                                            return rawDate;
                                                        })()}
                                                        placeholder=""
                                                        placeholderTextColor="#949494"
                                                        keyboardType="default"
                                                        showCountryCode={false}
                                                        maxLength={100}
                                                        editable={false}
                                                        leftIcon={<DropdownIcon name="chevron-small-down" size={25} color="#949494" />}
                                                        onLeftIconPress={() => {
                                                            setOpendatelicy(true);
                                                            setYearOnly(true);
                                                        }}
                                                        onwholePress={() => {
                                                            setOpendatelicy(true);
                                                            setYearOnly(true);
                                                        }}
                                                        marginleft={normalize(250)}
                                                        spaceneeded={true}
                                                    />
                                                </TouchableOpacity>
                                                {/* <CustomInputTouchable
                                                    label={cdate ? "Licensure Renewal Year*" : "Licensure Renewal Year*"}
                                                    value={cdate ? cdate.toString() : ""}
                                                    placeholder={""}
                                                    placeholderTextColor="#949494"
                                                    rightIcon={<DropdownIcon name="chevron-small-down" size={25} color="#949494" />}
                                                    onPress={() => {
                                                        setOpendatelicy(true);
                                                        setYearOnly(true);
                                                    }}
                                                    onIconpres={() => {
                                                        setOpendatelicy(true);
                                                        setYearOnly(true);
                                                    }}
                                                /> */}
                                            </View>
                                        </View>
                                    </View>}
                                    {/* {finalShowDate && !yearOnly ? (<View style={{ paddingHorizontal: normalize(0), paddingVertical: normalize(5) }}>
                                        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingVertical: normalize(2) }}>
                                            <DropdownInputs
                                                label={AuthReducer?.verifymobileResponse?.user?.renewal_date
                                                    || finalverify?.renewal_date || props?.route?.params?.dataVerify?.allDat?.renewal_date
                                                    || formattedDate?.dayMonth ? "Licensure Renewal Date*" : null}
                                                placeholder="Date*"
                                                value={AuthReducer?.verifymobileResponse?.user?.renewal_date
                                                    || finalverify?.renewal_date || props?.route?.params?.dataVerify?.allDat?.renewal_date
                                                    || formattedDate?.dayMonth}
                                                editable={false}
                                                style={{ height: normalize(40), width: normalize(130), paddingVertical: 0, fontSize: 12, color: "#000", fontFamily: Fonts.InterSemiBold, fontWeight: "bold" }}
                                                dropdownIcon={true}
                                                animatedValue={animatedValuesdate}
                                                scaleValue={scaleValuesesdate}
                                                dropdisable={false}
                                                onDropdownPress={() => {
                                                    console.log("Hello");
                                                }}
                                                isDatachange={null}
                                            />
                                            <TouchableOpacity onPress={() => {
                                                setCitypickeryear(!citypickeryear);
                                            }}>
                                                <DropdownInputs
                                                    label={cdate ? "Licensure Renewal Year*" : null}
                                                    placeholder="Year*"
                                                    value={cdate ? cdate.toString() : ""}
                                                    editable={false}
                                                    style={{ height: normalize(40), width: normalize(130), paddingVertical: 0, fontSize: 12, color: "#000", fontFamily: Fonts.InterSemiBold, fontWeight: "bold" }}
                                                    dropdownIcons={true}
                                                    animatedValue={animatedValuesyear}
                                                    scaleValue={scaleValuesesyear}
                                                    dropdisable={false}
                                                    onDropdownPress={() => {
                                                        setCitypickeryear(!citypickeryear);
                                                    }}
                                                    isDatachange={cdate ? "calendar" : "calendar"}
                                                />
                                            </TouchableOpacity>
                                        </View>
                                    </View>) : (
                                        <>
                                            <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
                                                <Text style={{ fontFamily: Fonts.InterMedium, fontSize: 14, color: "#999999" }}>
                                                    {"Licensure Renewal Date & Year *"}
                                                </Text>
                                            </View>
                                            <View style={{ justifyContent: "center", alignItems: "center" }}>
                                                <View
                                                    style={{
                                                        borderBottomColor: '#000000',
                                                        borderBottomWidth: 0.5,
                                                    }}>
                                                    <TouchableOpacity onPress={() => {
                                                        setOpendatelicy(true);
                                                        setYearOnly(true);
                                                    }}>
                                                        <CustomTextField
                                                            value={cdate ? cdate.toString() : ""}
                                                            onChangeText={(val) => setCdate(val)}
                                                            height={normalize(50)}
                                                            width={normalize(280)}
                                                            backgroundColor={Colorpath.white}
                                                            alignSelf={'center'}
                                                            color={"#000000"}
                                                            borderRadius={normalize(9)}
                                                            placeholder={'Date & Year*'}
                                                            placeholderTextColor={"RGB( 170, 170, 170 )"}
                                                            fontSize={normalize(12)}
                                                            fontFamily={Fonts.InterSemiBold}
                                                            autoCapitalize="none"
                                                            keyboardType='default'
                                                            paddingHorizontal={normalize(1)}
                                                            // borderWidth={1}
                                                            borderColor={"#DDDDDD"}
                                                            rightIcon={CalenderIcon}
                                                            rightIconName={"calendar"}
                                                            rightIconSize={25}
                                                            rightIconColor="#63748b"
                                                            editable={false}
                                                            onRightIconPress={() => { setOpendatelicy(true) }}
                                                        />
                                                    </TouchableOpacity>
                                                </View>
                                            </View>
                                        </>)} */}
                                </View>
                            </View>
                            <View>
                                <Buttons
                                    onPress={handleStateInforSave}
                                    height={normalize(45)}
                                    width={normalize(300)}
                                    backgroundColor={Colorpath.ButtonColr}
                                    borderRadius={normalize(9)}
                                    text={"Submit"}
                                    color={Colorpath.white}
                                    fontSize={18}
                                    fontFamily={Fonts.InterSemiBold}
                                    marginTop={normalize(30)}
                                    disabled={false}
                                />
                            </View>
                        </ScrollView>
                    </KeyboardAvoidingView>
                </>}

                <DateTimePickerModal
                    isVisible={opendatelicy}
                    mode="date"
                    minimumDate={new Date()}
                    date={selectedDate}
                    onConfirm={(val) => {
                        setCdate(val.toISOString()); // safest format
                        setOpendatelicy(false);
                    }}
                    onCancel={() => setOpendatelicy(false)}
                    textColor="black"
                />
            </SafeAreaView>
        </>
    );
};

/**
 * Create state infor default export.
 *
 * @returns {*}
 */
export default CreateStateInfor;
/**
 * Styles value.
 * @returns {*}
 */
const styles = StyleSheet.create({
    input: {
        height: normalize(50),
        width: normalize(130), padding: 10,
        backgroundColor: Colorpath.white,
        borderRadius: normalize(9),
        fontFamily: Fonts.InterMedium,
        fontSize: 15,
        color: "#000",
        borderWidth: 0.5,
        borderColor: "#999999"
    },
    inputbig: {
        height: normalize(50),
        width: normalize(280), padding: 10,
        backgroundColor: Colorpath.white,
        borderRadius: normalize(9),
        fontFamily: Fonts.InterMedium,
        fontSize: 15,
        color: "#000",
        borderWidth: 0.5,
        borderColor: "#999999"
    },
    dropDownItem: {
        borderWidth: 1,
        marginTop: normalize(10),
        justifyContent: 'center',
        alignItems: 'center',
        height: normalize(40),
        width: '85%',
        alignSelf: 'center',
    },
    dropDownItemText: {
        fontSize: normalize(14),
        lineHeight: normalize(14),
        textAlign: 'center',
        color: Colorpath.black,
        textTransform: 'capitalize'
    },
    dropdown: {
        height: normalize(45),
        width: normalize(280),
        alignSelf: 'center',
        backgroundColor: Colorpath.textField,
        // borderBottomColor: 'gray',
        // borderBottomWidth: 0.5,
        marginTop: normalize(9),
        borderRadius: normalize(8),
    },
    content: {
        flexDirection: 'row',
        flex: 1,
    },
    formContainer: {
        flex: 1,
        paddingRight: normalize(0),
    },
    formContainerrow: {
        flex: 0.5,
        paddingRight: normalize(0),
    },
    inputGroup: {
        marginBottom: 10,
    },
    label: {
        fontSize: 14,
        fontFamily: Fonts.InterRegular,
        color: '#999999',
        // marginBottom: 8,
    },
    inputWrapper: {
        borderBottomWidth: 0.5,
        borderBottomColor: '#000000',
    },
    inputd: {
        padding: 12,
        fontSize: 16,
        fontFamily: Fonts.InterRegular,
        color: '#000000',
        paddingHorizontal: -10
    },
})
