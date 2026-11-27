import React from 'react';
import { render, fireEvent } from '@testing-library/react-native';
import GuestSpecialitySearch from '../src/Screen/HomePage/GuestSpecialitySearch';
import HeaderSearch from '../src/Screen/DetailsPageWebcast/HeaderSearch';

jest.mock('../src/Utils/Helpers/NetInfo', () => jest.fn(() => Promise.resolve()));
jest.mock('../src/Utils/Helpers/Toast', () => jest.fn());
jest.mock('../src/Utils/Helpers/Analytics', () => ({
  trackScreen: jest.fn(),
  trackEvent: jest.fn(),
}));

const mockTopBanners = [
  {
    id: 101,
    title: 'Featured Annual Cardiology Congress 2027',
    banner_url: 'https://www.emedevents.com/c/conferences/annual-cardiology-congress-2027',
    html_content: '<a href="https://www.emedevents.com/c/conferences/annual-cardiology-congress-2027"><h2>Featured Annual Cardiology Congress 2027</h2></a>',
  },
];

let mockState = {};
const mockDispatch = jest.fn();

jest.mock('react-redux', () => ({
  useDispatch: () => mockDispatch,
  useSelector: selector => selector(mockState),
}));

jest.mock('@react-navigation/native', () => ({
  useIsFocused: () => true,
  CommonActions: { reset: jest.fn() },
}));

jest.mock('react-native-safe-area-context', () => ({
  SafeAreaView: ({ children }) => children,
}));

jest.mock('../src/Screen/GlobalSupport/GlobalSearchAll', () => {
  return function MockGlobalSearchAll({ handleUrl, data }) {
    const React = require('react');
    const { View, TouchableOpacity, Text } = require('react-native');
    const items = data?.data || [];
    return (
      <View testID="search-results-list">
        {items.map((item, index) => (
          <TouchableOpacity
            key={item.id || index}
            testID={`search-item-${item.id || index}`}
            onPress={() => handleUrl(item)}
          >
            <Text>{item.event_name || item.name || item.title}</Text>
          </TouchableOpacity>
        ))}
      </View>
    );
  };
});

jest.mock('../src/Screen/GlobalSupport/Voice', () => () => null);
jest.mock('../src/Screen/GlobalSupport/WrongGlobalData', () => () => null);

describe('Search Conference Navigation (GuestSpecialitySearch & HeaderSearch)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockState = {
      BrowsReducer: {},
      WebcastReducer: {
        webcastsearchResponse: {
          data: [
            {
              id: 101,
              event_name: 'Featured Annual Cardiology Congress 2027',
              detailpage_url: 'https://www.emedevents.com/c/conferences/annual-cardiology-congress-2027',
              url: 'https://www.emedevents.com/c/conferences/annual-cardiology-congress-2027',
            },
            {
              id: 202,
              event_name: 'General Medical CME Conference 2027',
              detailpage_url: 'https://www.emedevents.com/cme/general-medical-cme-2027',
              url: 'https://www.emedevents.com/cme/general-medical-cme-2027',
            },
            {
              id: 303,
              event_name: 'Pediatrics Live In-Person Meeting',
              detailpage_url: 'https://www.emedevents.com/events/pediatrics-live-meeting',
              url: 'https://www.emedevents.com/events/pediatrics-live-meeting',
            },
          ],
        },
      },
      GuestReducer: {
        HomelistResponse: {
          data: {
            mobile_top_banners: mockTopBanners,
          },
        },
      },
    };
  });

  test('GuestSpecialitySearch: navigates to GuestUser (WebView) when matching GuestHeroSection top banner', () => {
    const navigation = { navigate: jest.fn(), goBack: jest.fn() };
    const { getByPlaceholderText, getByTestId } = render(<GuestSpecialitySearch navigation={navigation} route={{ params: {} }} />);

    fireEvent.changeText(getByPlaceholderText('Search for CME/CE courses'), 'Cardiology');
    fireEvent.press(getByTestId('search-item-101'));

    expect(navigation.navigate).toHaveBeenCalledWith('GuestUser', {
      deepLinkUrl: 'https://www.emedevents.com/c/conferences/annual-cardiology-congress-2027',
      url: 'https://www.emedevents.com/c/conferences/annual-cardiology-congress-2027',
      title: 'Featured Annual Cardiology Congress 2027',
    });
  });

  test('GuestSpecialitySearch: navigates to Statewebcast for non-banner conference even with /cme/ or /events/ in url', () => {
    const navigation = { navigate: jest.fn(), goBack: jest.fn() };
    const { getByPlaceholderText, getByTestId } = render(<GuestSpecialitySearch navigation={navigation} route={{ params: {} }} />);

    fireEvent.changeText(getByPlaceholderText('Search for CME/CE courses'), 'General');
    fireEvent.press(getByTestId('search-item-202'));

    expect(navigation.navigate).toHaveBeenCalledWith('Statewebcast', {
      webCastURL: expect.objectContaining({
        shareUrl: 'https://www.emedevents.com/cme/general-medical-cme-2027',
        webCastURL: 'general-medical-cme-2027',
      }),
    });
  });

  test('HeaderSearch: navigates to GuestUser (WebView) when matching GuestHeroSection top banner', () => {
    const navigation = { navigate: jest.fn(), goBack: jest.fn(), setOptions: jest.fn() };
    const { getByPlaceholderText, getByTestId } = render(<HeaderSearch navigation={navigation} route={{ params: {} }} />);

    fireEvent.changeText(getByPlaceholderText('Search for CME/CE courses'), 'Cardiology');
    fireEvent.press(getByTestId('search-item-101'));

    expect(navigation.navigate).toHaveBeenCalledWith('GuestUser', {
      deepLinkUrl: 'https://www.emedevents.com/c/conferences/annual-cardiology-congress-2027',
      url: 'https://www.emedevents.com/c/conferences/annual-cardiology-congress-2027',
      title: 'Featured Annual Cardiology Congress 2027',
    });
  });

  test('HeaderSearch: navigates to Statewebcast for non-banner conference even with /cme/ or /events/ in url', () => {
    const navigation = { navigate: jest.fn(), goBack: jest.fn(), setOptions: jest.fn() };
    const { getByPlaceholderText, getByTestId } = render(<HeaderSearch navigation={navigation} route={{ params: {} }} />);

    fireEvent.changeText(getByPlaceholderText('Search for CME/CE courses'), 'General');
    fireEvent.press(getByTestId('search-item-202'));

    expect(navigation.navigate).toHaveBeenCalledWith('Statewebcast', {
      webCastURL: expect.objectContaining({
        shareUrl: 'https://www.emedevents.com/cme/general-medical-cme-2027',
        webCastURL: 'general-medical-cme-2027',
      }),
    });
  });
});
