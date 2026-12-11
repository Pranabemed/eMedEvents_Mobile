/**
 * Pre test screen module. Renders a React Native screen or a screen-scoped support component. Exported members: status, status1, PreTest, PrePress, takeCoursepre, handleOptionSelect, handleMultipleOptionSelect, allquestionHandle, goBackToVideoWithNextActivity, handleTextChange, estimatedTime, cleanHTML, renderGroup, renderItem, onBackPress, CustomRadioButton, styles.
 */

import React, { useContext, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { View, Text, FlatList, TouchableOpacity, StyleSheet, Platform, ScrollView, ImageBackground, TextInput, BackHandler, ActivityIndicator } from 'react-native';
import cleanHTML from './cleanAssessmentText';
import Colorpath from '../../Themes/Colorpath';
import PageHeader from '../../Components/PageHeader';
import normalize from '../../Utils/Helpers/Dimen';
import Imagepath from '../../Themes/Imagepath';
import Fonts from '../../Themes/Fonts';
import MyStatusBar from '../../Utils/MyStatusBar';
import connectionrequest from '../../Utils/Helpers/NetInfo';
import { useDispatch, useSelector } from 'react-redux';
import { cmedulicateRequest, cmenextactionRequest, evaulateexamRequest, nextactionagainRequest, startTestRequest } from '../../Redux/Reducers/CMEReducer';
import showErrorAlert from '../../Utils/Helpers/Toast';
import Buttons from '../../Components/Button';
import Loader from '../../Utils/Helpers/Loader';
import { useIsFocused } from '@react-navigation/native';
import CustomCheckBox from './CheckBox';
import { AppContext } from '../GlobalSupport/AppContext';
import { stateDashboardRequest } from '../../Redux/Reducers/DashboardReducer';
import NetInfo from '@react-native-community/netinfo';
import IntOff from '../../Utils/Helpers/IntOff';
import { SafeAreaView } from 'react-native-safe-area-context'

/**
 * Reusable PreTest component.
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
/**
 * Pre test component.
 * @param {*} props - Input value.
 * @returns {JSX.Element}
 */
const PreTest = (props) => {
  const {
    statepush,
    setStatepush,
    setFinddata,
    isConnected,
    setAddit
  } = useContext(AppContext);
  const CMEReducer = useSelector(state => state.CMEReducer);
  const DashboardReducer = useSelector(state => state.DashboardReducer);
  const dispatch = useDispatch();
  /**
* Pre press component.
* @returns {void}
*/
  const PrePress = () => {
    setAddit(statepush);
    takeCoursepre();
    props.navigation.reset({ index: 0, routes: [{ name: 'TabNav' }] });
  };
  const [conn, setConn] = useState("")
  useEffect(() => {
    const unsubscribe = NetInfo.addEventListener(state => {
      setConn(state.isConnected);
    });
    return () => unsubscribe();
  }, [isConnected]);
  const [selectedOptions, setSelectedOptions] = useState({});
  const [testData, setTestData] = useState(null);
  const [isSubmitEnabled, setIsSubmitEnabled] = useState(false);
  const [timeflex, setTimeflex] = useState(0);
  const [lengthCheck, setLengthCheck] = useState(0);
  const [headerText, setHeaderText] = useState("");
  const [headerTexts, setHeaderTexts] = useState("");
  const [answers, setAnswers] = useState({});
  const isFocus = useIsFocused();
  const redirectedToVideoRef = useRef(false);
  const pendingSubmissionRef = useRef(null);
  const testFlowType = String(props?.route?.params?.testFlowType || '').trim().toLowerCase();
  const routeActivityText = String(
    props?.route?.params?.activityID?.text ||
    props?.route?.params?.FullID?.Wktext ||
    ''
  ).trim().toLowerCase();
  const isSurveyFlow = testFlowType === 'survey' || /survey|feedback|evaluation/.test(
    routeActivityText || String(headerText || CMEReducer?.cmedulicateResponse?.current_activity_text || '').toLowerCase()
  );
  const isPreTestFlow =
    !isSurveyFlow && (testFlowType === 'pre' || (testFlowType !== 'post' && (
    routeActivityText.includes('pre') ||
    String(headerText || '').toLowerCase().includes('pre') ||
    String(CMEReducer?.cmedulicateResponse?.current_activity_text || '').toLowerCase().includes('pre') ||
    String(props?.route?.params?.FullID?.Wktext || '').toLowerCase().includes('pre'))));
  const isPostTestFlow =
    !isSurveyFlow && !isPreTestFlow && (
      testFlowType === 'post' ||
      Boolean(props?.route?.params?.nodata) ||
      routeActivityText.includes('post') ||
      String(headerText || '').toLowerCase().includes('post') ||
      String(CMEReducer?.cmedulicateResponse?.current_activity_text || '').toLowerCase().includes('post')
    );
  const shouldOpenVideoFirst =
    !isPreTestFlow &&
    !isPostTestFlow &&
    props?.route?.params?.FullID?.startTest !== 'startTest' &&
    (routeActivityText.includes('course') ||
     routeActivityText.includes('video') ||
     routeActivityText.includes('session'));
  const shouldHidePreTestView = shouldOpenVideoFirst && !redirectedToVideoRef.current;

  useEffect(() => {
    if (!isFocus || redirectedToVideoRef.current || !shouldOpenVideoFirst) {
      return;
    }

    redirectedToVideoRef.current = true;
    props.navigation.replace("VideoComponent", {
      ...props?.route?.params,
      webcastDetails: props?.route?.params?.webcastDetails || props?.route?.params?.maindata?.webcastDetails,
      activityID: props?.route?.params?.activityID,
      FullID: props?.route?.params?.FullID,
      postdata: props?.route?.params?.nodata || props?.route?.params?.postdata,
      RoleData: props?.route?.params?.RoleData || props?.route?.params?.activityID?.webcastdeatils || props?.route?.params?.webcastDetails || props?.route?.params?.maindata?.webcastDetails,
    });
  }, [isFocus, shouldOpenVideoFirst, props.navigation, props?.route?.params]);

  useEffect(() => {
    if (statepush) {
      const takeIDS = statepush?.state_id || statepush?.creditID?.state_id;
      connectionrequest()
        .then(() => {
          dispatch(stateDashboardRequest({ "state_id": takeIDS }))
        })
        .catch((err) => { showErrorAlert("Please connect to internet", err) })
    }
  }, [statepush])
  /**
* Take coursepre utility.
* @returns {void}
*/
  const takeCoursepre = () => {
    if (statepush) {
      const takeIDST = statepush?.state_id || statepush?.creditID?.state_id;
      connectionrequest()
        .then(() => {
          dispatch(stateDashboardRequest({ "state_id": takeIDST }))
        })
        .catch((err) => { showErrorAlert("Please connect to internet", err) })
    }
  }
  /**
* Handles option select.
* @param {*} questionId - Input value.
* @param {*} optionId - Input value.
* @returns {void}
*/
  const handleOptionSelect = (questionId, optionId) => {
    setSelectedOptions(prev => {
      const updatedOptions = { ...prev, [questionId]: optionId };
      return updatedOptions;
    });
  };
  /**
* Handles multiple option select.
* @param {*} questionId - Input value.
* @param {*} optionId - Input value.
* @returns {void}
*/
  const handleMultipleOptionSelect = (questionId, optionId) => {
    setSelectedOptions((prev) => {
      const currentSelections = prev[questionId] || [];
      const updatedSelections = currentSelections.includes(optionId)
        ? currentSelections.filter((id) => id !== optionId) // Deselect the option
        : [...currentSelections, optionId]; // Select the option
      return { ...prev, [questionId]: updatedSelections };
    });
  };

  const scrollViewRef = useRef(null);

  useEffect(() => {
    // Scroll to the top when the page is loaded or when coming back to this page
    scrollViewRef.current?.scrollTo({ y: 0, animated: true });
  }, [isFocus]);
  /**
* Allquestion handle utility.
* @returns {void}
*/
  const allquestionHandle = () => {
    if (!isFocus || pendingSubmissionRef.current) return;
    pendingSubmissionRef.current = { response: CMEReducer.evaulateexamResponse };
    const normalizedExamAnswers = Object.fromEntries(
      Object.entries(selectedOptions || {}).map(([key, value]) => {
        // If the value is an array → keep it as is
        if (Array.isArray(value)) {
          return [key, value];
        }
        // If the value is numeric (string or number) → wrap it in an array
        else if (!isNaN(value)) {
          return [key, [String(value)]];
        }
        // Otherwise (for text answers) → keep as plain string
        else {
          return [key, String(value)];
        }
      })
    );
    let obj = {
      "AssessmentId": testData?.testData && testData?.testData?.[0]?.assessment_id,
      "ExamAnswersData": normalizedExamAnswers
    }
    connectionrequest()
      .then(() => {
        dispatch(evaulateexamRequest(obj));
      })
      .catch((err) => {
        pendingSubmissionRef.current = null;
        showErrorAlert("Please connect to internet", err);
      })
  }

  const assessmentActivityId = props?.route?.params?.activityID?.activityID ||
    props?.route?.params?.FullID?.FullID || props?.route?.params?.nodata?.activityId ||
    (typeof props?.route?.params?.activityID !== 'object' ? props?.route?.params?.activityID : null);

  const awaitingNextAfterTestRef = useRef(false);
  const handledNextAfterTestRef = useRef(false);

  /**
* Go back to video with next activity utility.
* @returns {void}
*/
  const goBackToVideoWithNextActivity = () => {
    const nextActivityText = String(
      CMEReducer?.cmedulicateResponse?.next_activity_text ||
      props?.route?.params?.FullID?.wholedata?.next_activity_text ||
      ''
    ).trim();
    const nextActivityId =
      CMEReducer?.cmedulicateResponse?.next_activity_id ||
      props?.route?.params?.FullID?.wholedata?.next_activity_id ||
      props?.route?.params?.activityID?.next_activity_id;

    const conferenceId =
      CMEReducer?.cmedulicateResponse?.conferenceId ||
      props?.route?.params?.activityID?.conference_id ||
      props?.route?.params?.FullID?.wholedata?.conferenceId ||
      props?.route?.params?.nodata?.conferenceId;

    const nextActivityPayload = {
      conference_id: conferenceId,
      ActivityId: nextActivityId,
    };

    if (nextActivityId) {
      awaitingNextAfterTestRef.current = true;
      handledNextAfterTestRef.current = false;
      connectionrequest()
        .then(() => {
          dispatch(cmenextactionRequest(nextActivityPayload));
        })
        .catch((err) => { showErrorAlert("Please connect to internet", err) });
      return;
    }

    const isSurveyOrAssessment =
      !isPreTestFlow && (
        nextActivityText === "Survey & Feedback" ||
        nextActivityText === "Pre Assessment" ||
        nextActivityText === "Post Assessment"
      );

    if (isSurveyOrAssessment) {
      props.navigation.navigate("PreTest", {
        videoData: props?.route?.params?.videoData || props?.route?.params?.RoleData,
        activityID: {
          activityID: nextActivityId,
          conference_id: conferenceId,
          text: nextActivityText,
        },
      });
      return;
    }

    props.navigation.navigate("VideoComponent", {
      ...(props?.route?.params || {}),
      testFlowType: 'video',
      webcastDetails: props?.route?.params?.webcastDetails || props?.route?.params?.maindata?.webcastDetails,
      RoleData: props?.route?.params?.webcastDetails || props?.route?.params?.maindata?.webcastDetails || props?.route?.params?.videoContentData || props?.route?.params?.RoleData || props?.route?.params?.activityID?.webcastdeatils,
    });
  };

  const [assessmentLoad, setAssessmentLoad] = useState(null);
  const [loadError, setLoadError] = useState(false);
  const emptyPostTransitionRef = useRef(null);
  useEffect(() => {
    setAssessmentLoad(null);
    emptyPostTransitionRef.current = null;
    setLoadError(false);
    setTestData(null);
    setHeaderText('');
    setSelectedOptions({});
    setLengthCheck(0);
    setTimeflex(0);
    if (!isFocus || !assessmentActivityId) return;
    let cancelled = false;
    setAssessmentLoad({
      id: assessmentActivityId,
      questions: CMEReducer.startTestResponse,
      metadata: CMEReducer.cmedulicateResponse,
    });
    connectionrequest().then(() => {
      if (cancelled) return;
      dispatch(startTestRequest({ ActivityId: assessmentActivityId }));
      dispatch(cmedulicateRequest({
        conference_id: props?.route?.params?.FullID?.wholedata?.conferenceId || props?.route?.params?.activityID?.conference_id || props?.route?.params?.FullID?.conferenceId || props?.route?.params?.conference || props?.route?.params?.conferenceId || props?.route?.params?.nodata?.conferenceId,
        ActivityId: assessmentActivityId,
      }));
    }).catch((err) => {
      if (!cancelled) {
        setLoadError(true);
        showErrorAlert('Please connect to internet', err);
      }
    });
    return () => { cancelled = true; emptyPostTransitionRef.current = null; };
  }, [isFocus, assessmentActivityId]);

  const hasFreshAssessment = isFocus && Boolean(assessmentLoad) && assessmentLoad.id === assessmentActivityId &&
    CMEReducer.startTestResponse !== assessmentLoad?.questions &&
    CMEReducer.cmedulicateResponse !== assessmentLoad?.metadata;
  const freshTests = CMEReducer.startTestResponse?.testData;
  const emptyPostTest = hasFreshAssessment && isPostTestFlow && Array.isArray(freshTests) &&
    (freshTests.length === 0 || freshTests.every(test => {
      const groups = test?.questions;
      return groups && typeof groups === 'object' &&
        Object.values(groups).every(questions => Array.isArray(questions) && questions.length === 0);
    }));
  const showLoader = !hasFreshAssessment || testData !== CMEReducer.startTestResponse || emptyPostTest;

  useEffect(() => {
    if (!emptyPostTest || loadError || emptyPostTransitionRef.current) return;
    const metadata = CMEReducer.cmedulicateResponse;
    const conferenceId = metadata?.conferenceId || metadata?.conference_id ||
      props?.route?.params?.activityID?.conference_id || props?.route?.params?.FullID?.conferenceId;
    const nextId = metadata?.next_activity_id;
    const pending = { response: CMEReducer.cmenextactionResponse, conferenceId, dispatched: false };
    emptyPostTransitionRef.current = pending;
    if (!conferenceId) {
      setLoadError(true);
      return;
    }
    connectionrequest().then(() => {
      if (emptyPostTransitionRef.current !== pending) return;
      pending.dispatched = true;
      dispatch(cmenextactionRequest({
        conference_id: conferenceId,
        ActivityId: nextId || assessmentActivityId,
      }));
    }).catch(() => {
      if (emptyPostTransitionRef.current === pending) setLoadError(true);
    });
  }, [emptyPostTest, loadError, assessmentActivityId]);

  useEffect(() => {
    const pending = emptyPostTransitionRef.current;
    if (!isFocus || !pending?.dispatched) return;
    if (CMEReducer.status === 'CME/cmenextactionFailure') {
      setLoadError(true);
      return;
    }
    const next = CMEReducer.cmenextactionResponse;
    if (!next || next === pending.response || pending.handled) return;
    const responseConferenceId = next.conferenceId || next.conference_id;
    if (responseConferenceId && String(responseConferenceId) !== String(pending.conferenceId)) return;
    pending.handled = true;
    const nextId = next.next_activity_id;
    const text = String(next.next_activity_text || '');
    const conferenceId = next.conferenceId || next.conference_id || CMEReducer.cmedulicateResponse?.conferenceId;
    // Do not loop into the same empty test or manufacture completion locally.
    if (!nextId || String(nextId) === String(assessmentActivityId)) {
      setLoadError(true);
      return;
    }
    if (/certificate/i.test(text)) {
      props.navigation.navigate('DownloadCertificate', {
        examID: { examID: props?.route?.params?.examID, CertificateActivityId: next },
      });
    } else if (/survey|feedback|evaluation|assessment|test/i.test(text)) {
      props.navigation.navigate('PreTest', {
        ...(props?.route?.params || {}),
        nodata: undefined,
        testFlowType: /survey|feedback|evaluation/i.test(text) ? 'survey' : /pre/i.test(text) ? 'pre' : 'post',
        activityID: { activityID: nextId, conference_id: conferenceId, text },
        FullID: { FullID: nextId, startTest: 'startTest', wholedata: next, Wktext: text, conferenceId },
      });
    } else {
      props.navigation.navigate('VideoComponent', {
        ...(props?.route?.params || {}), testFlowType: 'video', preserveVideoContent: false,
        activityID: { ...next, activityID: nextId, conference_id: conferenceId, text },
        postdata: next,
      });
    }
  }, [isFocus, CMEReducer.status, CMEReducer.cmenextactionResponse, assessmentActivityId]);
  useEffect(() => {
    if (!hasFreshAssessment) return;
    setTestData(CMEReducer.startTestResponse);
    setHeaderText(CMEReducer.cmedulicateResponse?.current_activity_text);
  }, [hasFreshAssessment, CMEReducer.startTestResponse, CMEReducer.cmedulicateResponse]);
  useEffect(() => {
    if (isFocus && ['CME/startTestRequest', 'CME/cmedulicateRequest'].includes(CMEReducer.status)) {
      setLoadError(false);
    }
    if (isFocus && ['CME/startTestFailure', 'CME/cmedulicateFailure'].includes(CMEReducer.status)) {
      setLoadError(true);
    }
  }, [isFocus, CMEReducer.status]);

  useEffect(() => {
    if (!isFocus) return;
    if (!awaitingNextAfterTestRef.current) return;
    if (handledNextAfterTestRef.current) return;
    if (CMEReducer.status !== 'CME/cmenextactionSuccess') return;

    handledNextAfterTestRef.current = true;
    awaitingNextAfterTestRef.current = false;

    const nextResponse = CMEReducer.cmenextactionResponse;
    const courseModules = Array.isArray(nextResponse?.courseModule)
      ? nextResponse.courseModule
      : Array.isArray(nextResponse?.courseModules)
        ? nextResponse.courseModules
        : [];
    const nextIncompleteModule = courseModules.find(
      (item) => Number(item?.completedSection) === 0
    ) || null;
    const nextModuleActivityId =
      nextIncompleteModule?.activity_id ||
      nextIncompleteModule?.current_activity_id ||
      nextIncompleteModule?.next_activity_id ||
      nextIncompleteModule?.id ||
      nextResponse?.next_activity_id;
    const nextModuleConferenceId =
      nextIncompleteModule?.conference_id ||
      nextResponse?.conferenceId ||
      nextResponse?.conference_id;

    if (isPreTestFlow) {
      props.navigation.navigate("VideoComponent", {
        ...(props?.route?.params || {}),
        testFlowType: 'video',
        webcastDetails: props?.route?.params?.webcastDetails || props?.route?.params?.maindata?.webcastDetails,
        activityID: {
          ...(props?.route?.params?.activityID || {}),
          activityID: nextModuleActivityId,
          conference_id: nextModuleConferenceId,
          text: nextIncompleteModule?.name || nextResponse?.next_activity_text || "Online Course",
          courseModule: courseModules,
        },
        RoleData: {
          ...props?.route?.params?.webcastDetails,
          ...props?.route?.params?.maindata?.webcastDetails,
          ...props?.route?.params?.videoContentData,
          ...props?.route?.params?.RoleData,
          ...props?.route?.params?.activityID?.webcastdeatils,
          ...nextResponse,
          current_activity_id: nextModuleActivityId,
          conferenceId: nextModuleConferenceId,
          next_activity_id: nextModuleActivityId,
          next_activity_text: nextIncompleteModule?.name || nextResponse?.next_activity_text || "Online Course",
          courseModule: courseModules,
        },
        FullID: {
          ...nextResponse,
          conferenceId: nextModuleConferenceId,
          previous_activity_id: nextModuleActivityId,
        },
        postdata: {
          ...nextResponse,
          conferenceId: nextModuleConferenceId,
          next_activity_id: nextModuleActivityId,
          next_activity_text: nextIncompleteModule?.name || nextResponse?.next_activity_text || "Online Course",
          courseModule: courseModules,
        },
        preserveVideoContent: false,
      });
      return;
    }

    if (isPostTestFlow || props?.route?.params?.fromNotification) {
      props.navigation.navigate("PostTestFail", {
        ...(props?.route?.params || {}),
        testFlowType: 'post',
        examID: CMEReducer?.evaulateexamResponse?.examId,
      });
      return;
    }

    props.navigation.navigate("VideoComponent", {
      ...(props?.route?.params || {}),
      testFlowType: 'video',
      webcastDetails: props?.route?.params?.webcastDetails || props?.route?.params?.maindata?.webcastDetails,
      activityID: {
        ...(props?.route?.params?.activityID || {}),
        activityID: nextModuleActivityId,
        conference_id: nextModuleConferenceId,
        text: nextIncompleteModule?.name || nextResponse?.next_activity_text,
        courseModule: courseModules,
      },
      RoleData: {
        ...props?.route?.params?.webcastDetails,
        ...props?.route?.params?.maindata?.webcastDetails,
        ...props?.route?.params?.videoContentData,
        ...props?.route?.params?.RoleData,
        ...props?.route?.params?.activityID?.webcastdeatils,
        ...nextResponse,
        current_activity_id: nextModuleActivityId,
        conferenceId: nextModuleConferenceId,
        next_activity_id: nextModuleActivityId,
        next_activity_text: nextIncompleteModule?.name || nextResponse?.next_activity_text,
        courseModule: courseModules,
      },
      FullID: {
        ...nextResponse,
        conferenceId: nextModuleConferenceId,
        previous_activity_id: nextModuleActivityId,
      },
      postdata: {
        ...nextResponse,
        conferenceId: nextModuleConferenceId,
        next_activity_id: nextModuleActivityId,
        next_activity_text: nextIncompleteModule?.name || nextResponse?.next_activity_text,
        courseModule: courseModules,
      },
      preserveVideoContent: false,
    });
  }, [CMEReducer.status, CMEReducer.cmenextactionResponse, isFocus, props.navigation, props.route.params, isPreTestFlow, isPostTestFlow]);
  // Only the focused screen that submitted this attempt may consume its result.
  useEffect(() => {
    if (!isFocus) {
      pendingSubmissionRef.current = null;
      return;
    }
    const pending = pendingSubmissionRef.current;
    if (!pending) return;
    if (CMEReducer.status === 'CME/evaulateexamFailure') {
      pendingSubmissionRef.current = null;
      return;
    }
    if (CMEReducer.evaulateexamResponse === pending.response) return;
    pendingSubmissionRef.current = null;
        if (isSurveyFlow) {
          props.navigation.navigate("DownloadCertificate", {
            examID: {
              examID: CMEReducer?.evaulateexamResponse?.examId,
              CertificateActivityId: CMEReducer?.cmedulicateResponse,
            },
          });
        } else if (isPreTestFlow) {
          goBackToVideoWithNextActivity();
        } else if (isPostTestFlow || props?.route?.params?.fromNotification) {
          props.navigation.navigate("PostTestFail", { ...(props?.route?.params || {}), testFlowType: 'post', examID: CMEReducer?.evaulateexamResponse?.examId });
        } else if (CMEReducer?.cmedulicateResponse?.next_activity_text === "Certificate") {
          props.navigation.navigate("DownloadCertificate", { examID: { examID: CMEReducer?.evaulateexamResponse?.examId, CertificateActivityId: CMEReducer?.cmedulicateResponse } })
        } else {
          goBackToVideoWithNextActivity();
        }
  }, [isFocus, CMEReducer.status, CMEReducer.evaulateexamResponse, isSurveyFlow, isPreTestFlow, isPostTestFlow]);

  if (status === '' || CMEReducer.status !== status) {
    switch (CMEReducer.status) {
      case 'CME/startTestRequest':
        status = CMEReducer.status;
        break;
      case 'CME/startTestSuccess':
        status = CMEReducer.status;
        break;
      case 'CME/startTestFailure':
        status = CMEReducer.status;
        break;
      case 'CME/evaulateexamRequest':
        status = CMEReducer.status;
        break;
      case 'CME/evaulateexamSuccess':
        status = CMEReducer.status;

        break;
      case 'CME/evaulateexamFailure':
        status = CMEReducer.status;
        break;
      case 'CME/cmedulicateRequest':
        status = CMEReducer.status;
        break;
      case 'CME/cmedulicateSuccess':
        status = CMEReducer.status;
        break;

      case 'CME/cmedulicateFailure':
        status = CMEReducer.status;
        break;
      case 'CME/nextactionagainRequest':
        status = CMEReducer.status;
        break;
      case 'CME/nextactionagainSuccess':
        status = CMEReducer.status;
        if (props?.route?.params?.FullID?.startTest) {
          setHeaderTexts(CMEReducer?.nextactionagainResponse?.current_activity_text);
          setLengthCheck(0);
          setSelectedOptions({});
          setTimeflex(0)
        }
      case 'CME/nextactionagainFailure':
        status = CMEReducer.status;
        break;
      case 'CME/cmenextactionRequest':
      case 'CME/cmenextactionSuccess':
      case 'CME/cmenextactionFailure':
        status = CMEReducer.status;
        break;
    }
  }
  if (status1 == '' || DashboardReducer.status != status1) {
    switch (DashboardReducer.status) {
      case 'Dashboard/stateDashboardRequest':
        status1 = DashboardReducer.status;
        break;
      case 'Dashboard/stateDashboardSuccess':
        status1 = DashboardReducer.status;
        setFinddata(DashboardReducer?.stateDashboardResponse?.data);
        break;
      case 'Dashboard/stateDashboardFailure':
        status1 = DashboardReducer.status;
        break;
    }
  }
  /**
* Handles text change.
* @param {*} questionId - Input value.
* @param {*} text - Input value.
* @returns {void}
*/
  const handleTextChange = (questionId, text) => {
    setSelectedOptions(prev => {
      const updatedOptions = { ...prev, [questionId]: text };
      // checkIfAllAnswered(updatedOptions);
      return updatedOptions;
    });
  };
  useEffect(() => {
    if (Object.keys(selectedOptions)?.length > 0) {
      const otpions_id = Object.keys(selectedOptions);
      const allQuestions = [];
      const questionsObj = testData?.testData?.[0]?.questions || {};
      Object.entries(questionsObj).forEach(([key, questions]) => {
        if (key == "no_heading") {
          // Directly push these questions
          questions.forEach(q => {
            allQuestions.push({
              heading: null,
              ...q
            });
          });
        } else {
          // For other keys, add heading before questions
          questions.forEach(q => {
            allQuestions.push({
              heading: key,
              ...q
            });
          });
        }
      });

      // Now filter mandatory ones if needed
      const mandatoryQuestions = allQuestions.filter(q => q.mandatory == 1);
      const totalMandatoryQuestions = mandatoryQuestions?.length;
      const answeredMandatoryCount = mandatoryQuestions.filter(q => {
        return otpions_id.includes(q.question_id);
      }).length;
      const allMandatoryAnswered = answeredMandatoryCount == totalMandatoryQuestions;
      setIsSubmitEnabled(allMandatoryAnswered);
      setLengthCheck(otpions_id?.length);
    }
  }, [selectedOptions])
  useEffect(() => {
    const unsubscribe = props.navigation.addListener('focus', () => {
      setSelectedOptions({});
      setIsSubmitEnabled(false);
      setLengthCheck(0);
    });
    return unsubscribe;
  }, [props?.navigation]);
  /**
* Estimated time utility.
* @param {*} val - Input value.
* @returns {void}
*/
  const estimatedTime = (val) => {
    if (val) {
      const convertedVal = val * 1000;
      setTimeflex(convertedVal);
    }
  }
  let questionCounter = 0;
  const totalQuestionsCount = testData && testData?.testData?.[0]?.total_questions || "";
  /**
* Render group utility.
* @param {Object} props - Input object.
* @param {*} props.item - Nested property value.
* @param {*} props.index - Nested property value.
* @returns {JSX.Element}
*/
  const renderGroup = ({ item, index: groupIndex }) => {
    return (
      <View>
        {item.heading && (
          <>
            <Text
              style={{
                fontFamily: Fonts.InterSemiBold,
                fontSize: 20,
                color: Colorpath.ButtonColr,
                marginBottom: normalize(4),
                marginTop: normalize(5),
                marginLeft: normalize(10),
                fontWeight: '500',
              }}
            >
              {cleanHTML(item.heading)}
            </Text>
            <View
              style={{
                height: 1,
                width: '90%',
                backgroundColor: '#DDDDDD',
                marginLeft: normalize(10),
              }}
            />
          </>
        )}
        {item.questions.map((q, qIndex) => {
          questionCounter += 1;
          let currentGlobalIndex = 0;
          for (let i = 0; i < groupIndex; i++) {
            currentGlobalIndex += allQuestions[i].questions.length;
          }
          currentGlobalIndex += qIndex + 1;
          const isLastInGroup = qIndex === item.questions.length - 1;
          const isLastInEntireData = currentGlobalIndex === totalQuestionsCount;
          const isHeaderActive = !!item.heading;

          return (
            <View key={q.question_id}>
              {renderItem({
                item: {
                  ...q,
                  questionNumber: questionCounter,
                  isLastInGroup,
                  isHeaderActive,
                },
              })}
              {!isLastInEntireData && (isLastInGroup || (!isHeaderActive && !isLastInGroup)) && (
                <View style={styles.groupSeparator}>
                  {Array.from({ length: 34 }).map((_, idx) => (
                    <View key={idx} style={styles.dot} />
                  ))}
                </View>
              )}
            </View>
          );
        })}
      </View>
    );
  };

  /**
* Render item utility.
* @param {Object} props - Input object.
* @param {*} props.item - Nested property value.
* @param {*} props.index - Nested property value.
* @returns {JSX.Element}
*/
  const renderItem = ({ item, index }) => {
    estimatedTime((item?.estimated_time || 0) * (item?.question_options?.length + 1 || 0));
    const cleanStatement = cleanHTML(item?.statement);
    return (
      <View style={styles.questionContainer}>
        <Text style={styles.questionText}>
          {item?.mandatory == 1 ? (
            <>
              <Text style={{ color: 'red' }}>*</Text>
              {`${item?.questionNumber}. ${cleanStatement}`}
            </>
          ) : (
            `${item?.questionNumber}. ${cleanStatement}`
          )}
        </Text>

        {item?.question_type_id_text === "Single Choice" ? (
          item?.question_options?.map((option) => (
            <TouchableOpacity
              onPress={() => handleOptionSelect(option.question_id, option.id)}
              key={option.id}
              style={styles.optionContainer}
              activeOpacity={0.7}
              hitSlop={{ top: 10, bottom: 10, left: 5, right: 5 }}
            >
              <CustomRadioButton
                onPress={() => handleOptionSelect(option.question_id, option.id)}
                selected={selectedOptions[option.question_id] === option.id}
              />
              <Text style={styles.optionText}>
                {cleanHTML(option?.statement)}
              </Text>
            </TouchableOpacity>
          ))
        ) : item?.question_type_id_text === "Multiple Choice" ? (
          item?.question_options?.map((option) => (
            <TouchableOpacity
              onPress={() => handleMultipleOptionSelect(option.question_id, option.id)}
              key={option.id}
              style={styles.optionContainer}
              activeOpacity={0.7}
              hitSlop={{ top: 10, bottom: 10, left: 5, right: 5 }}
            >
              <CustomCheckBox
                selected={selectedOptions[option.question_id]?.includes(option.id)}
                onPress={() => handleMultipleOptionSelect(option.question_id, option.id)}
              />
              <Text style={styles.optionText}>
                {cleanHTML(option?.statement)}
              </Text>
            </TouchableOpacity>
          ))
        ) : (
          <TextInput
            style={styles.textArea}
            multiline
            value={selectedOptions[item?.question_id] || ''}
            onChangeText={(text) => handleTextChange(item?.question_id, text)}
            placeholder="Enter your answer"
          />
        )}
      </View>
    );
  };
  useEffect(() => {
        if (!isFocus) return;
    /**
* On back press utility.
* @returns {boolean}
*/
    const onBackPress = () => {
      PrePress();
      return true;
    };

    const backHandler = BackHandler.addEventListener(
      'hardwareBackPress',
      onBackPress
    );

    return () => backHandler.remove();
  }, [isFocus, statepush]);
  const allQuestions = useMemo(() => {
    const questionGroups = testData?.testData?.[0]?.questions;

    if (!questionGroups || typeof questionGroups !== 'object') return [];

    return Object.entries(questionGroups).map(([heading, questions]) => ({
      heading: heading == 'no_heading' ? null : heading,
      questions: Array.isArray(questions) ? questions : [],
    }));
  }, [testData]);
  const wholeTitle = useMemo(() => {
    const title = CMEReducer?.startTestResponse?.testData?.[0]?.title;
    const duplicateName = CMEReducer?.cmedulicateResponse?.conferenceName;
    const nextName = CMEReducer?.nextactionagainResponse?.conferenceName;

    return title || duplicateName || nextName;
  }, [
    CMEReducer?.startTestResponse?.testData?.[0]?.title,
    CMEReducer?.cmedulicateResponse?.conferenceName,
    CMEReducer?.nextactionagainResponse?.conferenceName
  ]);
  useLayoutEffect(() => {
    props.navigation.setOptions({ gestureEnabled: false });
  }, []);

  return (
    shouldHidePreTestView ? null : (
      <>
        <MyStatusBar
          barStyle={'light-content'}
          backgroundColor={Colorpath.Pagebg}
        />
        <SafeAreaView style={{ flex: 1, backgroundColor: Colorpath.white }}>
          <Loader
            visible={CMEReducer?.status == 'CME/startTestRequest' || CMEReducer?.status == 'CME/evaulateexamRequest'} />
          {Platform.OS === 'ios' ? (
            <PageHeader
              title={showLoader ? "Loading assessment..." : wholeTitle || headerText || props?.route?.params?.FullID?.Wktext || props?.route?.params?.activityID?.text || headerTexts}
              onBackPress={PrePress}
              nol={"yes"}
            />
          ) : (
            <View>
              <PageHeader
                title={showLoader ? "Loading assessment..." : wholeTitle || headerText || props?.route?.params?.FullID?.Wktext || props?.route?.params?.activityID?.text || headerTexts}
                onBackPress={PrePress}
                nol={"yes"}
              />
            </View>
          )}
          {conn == false ? <IntOff /> : loadError ? <Text style={{ padding: 20, textAlign: 'center' }}>Unable to load assessment. Please return to the dashboard and try again.</Text> : showLoader ? <ActivityIndicator style={{ flex: 1 }} size="large" color={Colorpath.ButtonColr} /> : <ScrollView ref={scrollViewRef} contentContainerStyle={{ paddingBottom: normalize(120) }}>
            <View>
              <View style={styles.container}>
                {showLoader ? <ActivityIndicator style={{ paddingVertical: normalize(10) }} size={"small"} color={Colorpath.green} /> : <ImageBackground source={Imagepath.BannerBig} style={styles.imageBackground}>
                  <View>
                    <View style={styles.headerRow}>
                      <View style={styles.headerContent}>
                        <Text style={styles.subText}>{headerText || CMEReducer?.cmedulicateResponse?.current_activity_text || CMEReducer?.nextactionagainResponse?.current_activity_text || props?.route?.params?.FullID?.Wktext || props?.route?.params?.activityID?.text}</Text>
                        <Text style={{ fontFamily: Fonts.InterMedium, fontSize: 12, color: "#999" }}>{"Question"}</Text>
                        <View style={styles.scoreContainer}>
                          <Text style={styles.scoreText}>{lengthCheck}</Text>
                          <Text style={{ fontFamily: Fonts.InterSemiBold, fontSize: 24, color: "#999" }}>{"/"}</Text>
                          <Text style={styles.scoreText}>{`${""}${testData?.testData && testData?.testData?.[0]?.total_questions || 0}`}</Text>
                        </View>
                      </View>
                      {/* <View style={styles.progressContainer}>
                      <ProgressBarCircle
                        key={timeflex}
                        duration={timeflex}
                        size={65}
                        strokeWidth={2}
                        backgroundColor="#e0e0e0"
                        fillColor={Colorpath.green}
                      />
                    </View> */}
                    </View>
                  </View>
                </ImageBackground>}

              </View>
            </View>
            {allQuestions && allQuestions?.length > 0 ? (
              <FlatList
                data={allQuestions}
                renderItem={renderGroup}
                keyExtractor={(item) => item.id}
                ListEmptyComponent={showLoader ? <ActivityIndicator size={"small"} color={Colorpath.green} /> :
                  <Text
                    style={{
                      alignContent: 'center',
                      alignItems: 'center',
                      alignSelf: 'center',
                      color: Colorpath.grey,
                      fontWeight: 'bold',
                      fontFamily: Fonts.InterMedium,
                      fontSize: normalize(20),
                      paddingTop: normalize(30),
                    }}>
                    No data found
                  </Text>
                }
              />
            ) : showLoader ? <ActivityIndicator style={{ paddingVertical: normalize(10) }} size={"small"} color={Colorpath.green} /> : (
              <Text style={{ padding: 20, textAlign: 'center' }}>Loading questions...</Text>
            )}
            <View style={styles.buttonContainer}>
              <Buttons
                onPress={() => {
                  allquestionHandle();
                  takeCoursepre();
                }}
                height={normalize(45)}
                width={normalize(288)}
                backgroundColor={isSubmitEnabled ? Colorpath.ButtonColr : Colorpath.grey}
                borderRadius={normalize(5)}
                text="Submit"
                color={Colorpath.white}
                fontSize={16}
                fontFamily={Fonts.InterSemiBold}
                marginTop={normalize(-15)}
                disabled={!isSubmitEnabled}
              />
            </View>
          </ScrollView>}
        </SafeAreaView>
      </>
    )
  );
};

/**
 * Custom radio button component.
 * @param {Object} props - Input object.
 * @param {*} props.selected - Nested property value.
 * @param {*} props.onPress - Nested property value.
 * @returns {JSX.Element}
 */
const CustomRadioButton = ({ selected, onPress }) => (
  <TouchableOpacity onPress={onPress} style={{
    height: 20,
    width: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: selected ? Colorpath.green : '#000',
    alignItems: 'center',
    justifyContent: 'center'
  }} >
    {selected ? (
      <View style={styles.radioButtonSelected} />
    ) : (
      <View style={styles.radioButtonUnselected} />
    )}
  </TouchableOpacity>
);

/**
 * Styles value.
 * @returns {*}
 */
const styles = StyleSheet.create({
  questionContainer: {
    paddingHorizontal: normalize(10),
    paddingVertical: normalize(10),
    // borderBottomWidth: 1,
    // borderBottomColor: "#DDDDDD",
  },
  questionContainer1: {
    borderStyle: 'dashed',
    borderWidth: 1,
    borderColor: '#DDDDDD',
    margin: 0,
    marginBottom: 0,
    paddingHorizontal: normalize(10),
    paddingVertical: normalize(10),

  },
  questionContainer2: {
    paddingHorizontal: normalize(10),
    paddingVertical: normalize(10),
    borderBottomWidth: 1,
    borderBottomColor: "yellow",
  },
  questionText: {
    fontFamily: Fonts.InterSemiBold,
    fontSize: 16,
    color: "#000000",
    // fontWeight: "bold",
    marginBottom: normalize(5),
  },
  optionContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: normalize(5),
    paddingHorizontal: normalize(12),
  },
  optionText: {
    marginLeft: 8,
    fontSize: 14,
    color: "#000000",
    fontFamily: Fonts.InterRegular
  },
  divider: {
    height: 1,
    backgroundColor: "#DDDDDD",
    marginTop: normalize(10),
  },
  headerContent: {
    paddingVertical: normalize(5),
    paddingHorizontal: normalize(5),
  },
  scoreContainer: {
    flexDirection: "row",
  },
  scoreText: {
    fontFamily: Fonts.InterSemiBold,
    fontSize: 24,
    color: Colorpath.ButtonColr,
  },
  progressContainer: {
    paddingVertical: normalize(5),
  },
  container: {
    justifyContent: 'center',
    alignSelf: 'center',
    paddingVertical: normalize(0),
  },
  imageBackground: {
    paddingHorizontal: normalize(10),
    paddingVertical: normalize(10),
    width: normalize(330),
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  subText: {
    fontFamily: Fonts.InterSemiBold,
    fontSize: 16,
    color: '#000000',
  },
  radioButtonSelected: {
    height: 10,
    width: 10,
    borderRadius: 5,
    backgroundColor: Colorpath.green,
  },
  radioButtonUnselected: {
    height: 10,
    width: 10,
    backgroundColor: 'transparent',
  },
  buttonContainer: {
    position: 'absolute',
    height: normalize(100),
    bottom: -40,
    left: 0,
    right: 0,
    backgroundColor: Colorpath.white,
    borderColor: "#DDDDDD",
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingBottom: normalize(20),
  },
  textArea: {
    borderColor: '#ccc',
    borderWidth: 1,
    borderRadius: 8,
    padding: 10,
    fontSize: 16,
    color: '#333',
    backgroundColor: '#fff',
    marginTop: 10,
    textAlignVertical: 'top'
  },
  groupSeparator: {
    flexDirection: "row",
    flexWrap: "nowrap",
    gap: 5,
    paddingHorizontal: normalize(10),
    paddingVertical: normalize(5)
  },
  dot: {
    height: 1,
    flex: 1,
    backgroundColor: '#DDDDDD',
  },
});

/**
 * Pre test default export.
 *
 * @returns {*}
 */
export default PreTest;
