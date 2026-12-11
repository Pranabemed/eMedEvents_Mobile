import React from 'react';
import {act, fireEvent, render} from '@testing-library/react-native';
import VideoComponent from '../src/Components/Video';
import {AppContext} from '../src/Screen/GlobalSupport/AppContext';

const mockDispatch = jest.fn();
let mockCme = {};
jest.mock('react-redux', () => ({useDispatch: () => mockDispatch, useSelector: fn => fn({CMEReducer: mockCme, DashboardReducer: {}})}));
jest.mock('../src/Screen/GlobalSupport/AppContext', () => ({AppContext: require('react').createContext({})}));
jest.mock('../src/Utils/Helpers/NetInfo', () => jest.fn(() => Promise.resolve()));
jest.mock('../src/Utils/Helpers/Toast', () => jest.fn());
jest.mock('@react-native-community/netinfo', () => ({addEventListener: callback => { callback({isConnected: true}); return () => {}; }}));
jest.mock('react-native-video', () => 'Video');
jest.mock('react-native-orientation-locker', () => ({lockToPortrait: jest.fn(), lockToLandscape: jest.fn()}));
jest.mock('react-native-fs', () => ({}));
jest.mock('react-native-file-viewer', () => ({}));
jest.mock('react-native-webview', () => ({WebView: 'WebView'}));
jest.mock('react-native-render-html', () => 'RenderHTML');
jest.mock('react-native-safe-area-context', () => ({SafeAreaView: 'SafeAreaView'}));
jest.mock('../src/Components/SliderRef', () => 'Slider');
jest.mock('../src/Components/FlipbookComponent', () => 'Flipbook');
jest.mock('../src/Components/PageHeader', () => 'PageHeader');
jest.mock('../src/Utils/MyStatusBar', () => 'MyStatusBar');
jest.mock('../src/Utils/Helpers/IntOff', () => 'Offline');
jest.mock('../src/Utils/Helpers/Dimen', () => n => n);
jest.mock('react-native-vector-icons/AntDesign', () => 'Icon');
jest.mock('react-native-vector-icons/Feather', () => 'Icon');
const next = {conferenceId: 42, next_activity_id: 22, next_activity_text: 'Post Assessment', next_activity_button_text: 'Post Test', courseModule: [{name: 'Course', activity_id: 11, completedSection: 1}, {name: 'Post Assessment', activity_id: 22, completedSection: 0}]};
const content = {activityId: 11, activityData: [{description: '<p>Course content</p>'}]};
const navigation = {navigate: jest.fn(), setOptions: jest.fn(), addListener: () => () => {}};
const element = () => <AppContext.Provider value={{setFinddata: jest.fn()}}><VideoComponent navigation={navigation} route={{params: {RoleData: {id: 42}}}} /></AppContext.Provider>;
const flush = async () => { await act(async () => { await Promise.resolve(); }); };
beforeEach(() => { jest.useFakeTimers(); mockDispatch.mockClear(); navigation.navigate.mockClear(); mockCme = {}; });
afterEach(() => jest.useRealTimers());
test('ignores cached course/feedback and waits beyond two seconds for both fresh responses', async () => {
  mockCme = {cmeactivityResponse: content, cmenextactionResponse: {...next, conferenceId: 99, next_activity_button_text: 'Survey & Feedback'}, evaulatecalculateResponse: {conferenceId: 99, evaluationStatus: 1}};
  const screen = render(element());
  await flush();
  act(() => jest.advanceTimersByTime(3000));
  expect(screen.getByLabelText('Loading course')).toBeTruthy();
  expect(screen.queryByText('No content available')).toBeNull();
  expect(screen.queryByText('Proceed to Feedback / Evaluation')).toBeNull();
  mockCme = {...mockCme, cmenextactionResponse: next};
  screen.rerender(element());
  await flush();
  expect(screen.getByLabelText('Loading course')).toBeTruthy();
  expect(mockDispatch.mock.calls.filter(([a]) => a.type === 'CME/cmeactivityRequest')).toHaveLength(1);
  mockCme = {...mockCme, cmeactivityResponse: {...content}};
  screen.rerender(element());
  await flush();
  expect(screen.getByText('Post Test')).toBeTruthy();
  expect(screen.queryByText('Proceed to Feedback / Evaluation')).toBeNull();
  fireEvent.press(screen.getByText('Post Test'));
  fireEvent.press(screen.getByText('Post Test'));
  expect(navigation.navigate).toHaveBeenCalledTimes(1);
  expect(navigation.navigate.mock.calls[0][0]).toBe('PreTest');
  expect(navigation.navigate.mock.calls[0][1].activityID.activityID).toBe(22);
});
test('shows a load error without exposing actions after request failure', async () => {
  const screen = render(element());
  await flush();
  mockCme = {status: 'CME/cmenextactionFailure'};
  screen.rerender(element());
  expect(screen.getByText('Unable to load this course. Please go back and try again.')).toBeTruthy();
  expect(screen.queryByText('Post Test')).toBeNull();
});
test('does not request an assessment as video content when no content module exists', async () => {
  const screen = render(element());
  await flush();
  mockCme = {cmenextactionResponse: {...next, courseModule: [{name: 'Post Assessment', activity_id: 22, completedSection: 0}]}};
  screen.rerender(element());
  await flush();
  expect(screen.getByText('Course content is not available. Please go back and try again.')).toBeTruthy();
  expect(mockDispatch.mock.calls.filter(([a]) => a.type === 'CME/cmeactivityRequest')).toHaveLength(0);
});
test('rejects another conference response while the current course loads', async () => {
  const screen = render(element());
  await flush();
  mockCme = {cmenextactionResponse: {...next, conferenceId: 99}};
  screen.rerender(element());
  await flush();
  expect(screen.getByLabelText('Loading course')).toBeTruthy();
  expect(mockDispatch.mock.calls.filter(([a]) => a.type === 'CME/cmeactivityRequest')).toHaveLength(0);
});
test.each([
  {activityID: {conference_id: 42, current_activity_id: 11, text: 'Online Course'}},
  {conference: 42, ActivityId: 11},
  {webcastDetails: {id: 42}, ActivityId: 11},
  {RoleData: {id: 999, conference_id: 42, current_activity_id: 11}},
])('preserves conference and activity IDs from existing entry routes: %j', async params => {
  const screen = render(<AppContext.Provider value={{}}><VideoComponent navigation={navigation} route={{params}} /></AppContext.Provider>);
  await flush();
  expect(mockDispatch).toHaveBeenCalledWith(expect.objectContaining({
    type: 'CME/cmenextactionRequest', payload: {conference_id: 42, ActivityId: 11},
  }));
  expect(screen.queryByText('Unable to load this course. Please go back and try again.')).toBeNull();
});
test('retries a failed request and resumes after fresh data', async () => {
  const screen = render(element());
  await flush();
  mockCme = {status: 'CME/cmenextactionFailure'};
  screen.rerender(element());
  fireEvent.press(screen.getByLabelText('Retry loading course'));
  await flush();
  expect(screen.getByLabelText('Loading course')).toBeTruthy();
  mockCme = {status: 'CME/cmenextactionSuccess', cmenextactionResponse: {...next}};
  screen.rerender(element());
  await flush();
  mockCme = {...mockCme, status: 'CME/cmeactivitySuccess', cmeactivityResponse: {...content}};
  screen.rerender(element());
  await flush();
  expect(screen.getByText('Post Test')).toBeTruthy();
  expect(screen.queryByText('Unable to load this course. Please go back and try again.')).toBeNull();
});
jest.mock('../src/Utils/Helpers/Loader', () => 'Loader');
jest.mock('../src/Screen/CMECourse/CheckBox', () => 'CheckBox');
const PreTest = require('../src/Screen/CMECourse/PreTest').default;
const assessmentElement = () => <AppContext.Provider value={{}}><PreTest navigation={navigation} route={{params: {testFlowType: 'post', activityID: {activityID: 22, conference_id: 42, text: 'Post Assessment'}}}} /></AppContext.Provider>;
test('empty post-test waits for backend next step and opens feedback once without submitting answers', async () => {
  const screen = render(assessmentElement());
  await flush();
  mockCme = {startTestResponse: {testData: []}, cmedulicateResponse: {conferenceId: 42, current_activity_text: 'Post Assessment', next_activity_id: 33}};
  screen.rerender(assessmentElement());
  await flush();
  expect(screen.queryByText('Submit')).toBeNull();
  expect(mockDispatch.mock.calls.filter(([a]) => a.type === 'CME/cmenextactionRequest')).toHaveLength(1);
  expect(mockDispatch.mock.calls.filter(([a]) => a.type === 'CME/evaulateexamRequest')).toHaveLength(0);
  expect(navigation.navigate).not.toHaveBeenCalled();
  mockCme = {...mockCme, status: 'CME/cmenextactionSuccess', cmenextactionResponse: {conferenceId: 42, next_activity_id: 33, next_activity_text: 'Survey & Feedback'}};
  screen.rerender(assessmentElement());
  await flush();
  expect(navigation.navigate).toHaveBeenCalledTimes(1);
  expect(navigation.navigate).toHaveBeenCalledWith('PreTest', expect.objectContaining({testFlowType: 'survey', activityID: {activityID: 33, conference_id: 42, text: 'Survey & Feedback'}}));
});

test('allows proceeding to Survey & Feedback from VideoComponent when course has no PostTest module', async () => {
  const showErrorAlert = require('../src/Utils/Helpers/Toast');
  showErrorAlert.mockClear();
  const feedbackNext = {
    conferenceId: 42,
    next_activity_id: 33,
    next_activity_text: 'Survey & Feedback',
    next_activity_button_text: 'Proceed to Feedback / Evaluation',
    courseModule: [
      {name: 'Course', activity_id: 11, completedSection: 1},
      {name: 'Survey & Feedback', activity_id: 33, completedSection: 0},
    ],
  };
  const screen = render(element());
  await flush();
  mockCme = {
    status: 'CME/cmenextactionSuccess',
    cmenextactionResponse: feedbackNext,
  };
  screen.rerender(element());
  await flush();
  mockCme = {
    ...mockCme,
    status: 'CME/cmeactivitySuccess',
    cmeactivityResponse: {...content},
  };
  screen.rerender(element());
  await flush();

  expect(screen.getByText('Proceed to Feedback / Evaluation')).toBeTruthy();
  fireEvent.press(screen.getByText('Proceed to Feedback / Evaluation'));

  expect(showErrorAlert).not.toHaveBeenCalled();
  expect(navigation.navigate).toHaveBeenCalledWith(
    'PreTest',
    expect.objectContaining({
      activityID: expect.objectContaining({
        activityID: 33,
        conference_id: 42,
        text: 'Survey & Feedback',
      }),
    }),
  );
});

test('allows proceeding to View Certificate from VideoComponent when course has no PostTest module', async () => {
  const showErrorAlert = require('../src/Utils/Helpers/Toast');
  showErrorAlert.mockClear();
  const certNext = {
    conferenceId: 42,
    next_activity_id: 44,
    next_activity_text: 'Certificate',
    next_activity_button_text: 'View Certificate',
    courseModule: [{name: 'Course', activity_id: 11, completedSection: 1}],
  };
  const screen = render(element());
  await flush();
  mockCme = {
    status: 'CME/cmenextactionSuccess',
    cmenextactionResponse: certNext,
  };
  screen.rerender(element());
  await flush();
  mockCme = {
    ...mockCme,
    status: 'CME/cmeactivitySuccess',
    cmeactivityResponse: {...content},
  };
  screen.rerender(element());
  await flush();

  expect(screen.getByText('View Certificate')).toBeTruthy();
  fireEvent.press(screen.getByText('View Certificate'));

  expect(showErrorAlert).not.toHaveBeenCalled();
  expect(navigation.navigate).toHaveBeenCalledWith(
    'DownloadCertificate',
    expect.any(Object),
  );
});
