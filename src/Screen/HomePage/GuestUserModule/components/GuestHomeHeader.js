import SeasonalLogo from '../../../../Components/SeasonalLogo';
import DropDownHeader, { DropdownSearch, DropdownOption, DropdownList, dropdownStyles } from '../../../../Components/DropDownHeader';
/**
 * Guest home header reusable component module. Provides a React Native UI building block used across screens. Exported members: GuestHomeHeaderComponent, fetchStates, handleStateSelect, handleSignInPress, modalStyles, GuestHomeHeader.
 */

import React, { memo, useState, useEffect, useMemo } from 'react';
import { Image, Pressable, ScrollView, Text, TouchableOpacity, View, Modal, FlatList, TextInput, StyleSheet } from 'react-native';
import Icon from 'react-native-vector-icons/MaterialIcons';
import SearchIcon from 'react-native-vector-icons/Ionicons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Colorpath from '../../../../Themes/Colorpath';
import Imagepath from '../../../../Themes/Imagepath';
import Fonts from '../../../../Themes/Fonts';
import styles from '../../GuestUser.styles';
import { scale, getStateSlug, getStateName } from '../utils/guestUserCore';
import normalize from '../../../../Utils/Helpers/Dimen';
import { getApi } from '../../../../Utils/Helpers/ApiRequest';
import getUserAgentJSON from '../../../../Utils/Helpers/UserAgent';
import { SafeAreaView } from 'react-native-safe-area-context';

/**
 * Description: Guest home header component.
 * Purpose: Displays logo, state selector, sign-in action, and search CTA.
 */
const GuestHomeHeaderComponent = ({ width, navigation, selectedState, stateCode, onOpenStatePicker, isUsaUser, isSignedIn = false, renderTopOnly, renderSearchOnly }) => {
  const [stateModalVisible, setStateModalVisible] = useState(false);
  const [stateSearch, setStateSearch] = useState('');
  const [statesList, setStatesList] = useState([]);

  const placeholders = useMemo(() => [
    "Search for CME/CE courses",
    "Search for your state required courses ",
    "Search for topic",
    "Search for specialty",
    "Search for medical conferences",
    "Search for conferences by location "
  ], []);
  const [placeholderIndex, setPlaceholderIndex] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setPlaceholderIndex(prevIndex => (prevIndex + 1) % placeholders.length);
    }, 3000);
    return () => clearInterval(interval);
  }, [placeholders]);

  useEffect(() => {
    if (isUsaUser === false) return;
        /**
 * Fetch states utility.
 *
 * @async
 * @returns {Promise<*>}
 */
const fetchStates = async () => {
      try {
        getUserAgentJSON();
        const response = await getApi('master/states?country_id=1');
        if (response?.data?.states) {
          setStatesList(response.data.states);
        }
      } catch (err) {
        console.warn('Failed to fetch states list:', err);
      }
    };
    fetchStates();
  }, [isUsaUser]);

  const filteredStates = useMemo(() => {
    const query = stateSearch.toLowerCase().trim();
    return (statesList || []).filter(item => {
      const name = String(item?.name || item?.state_name || item?.title || '').toLowerCase();
      return name.includes(query);
    });
  }, [statesList, stateSearch]);

    /**
 * Handles state select.
 * @param {*} stateObj - Input value.
 * @returns {void}
 */
const handleStateSelect = (stateObj) => {
    setStateModalVisible(false);
    setStateSearch('');

    const stateName = getStateName(stateObj).toLowerCase().trim().replace(/\s+/g, '-');

    navigation.navigate('Globalresult', {
      trig: {
        "pageno": 1,
        "limit": 9,
        "search_speciality": "",
        "conference_type_text": "",
        "cme_from": "",
        "cme_to": "",
        "organization": "",
        "price_from": "",
        "price_to": "",
        "startdate": "",
        "location": "",
        "free_conf": "",
        "noncme": "",
        "speaker": "",
        "search_mandate_states": [],
        "search_topic": "",
        "search_profession": "",
        "credittype": "",
        "sort_type": "",
        "searchKeyword": "",
        "request_type": "stateconferences",
        "country": "usa-medical-conferences",
        "state": stateName,
        "": ""
      }
    });
  };

    /**
 * Handles sign in press.
 *
 * @async
 * @returns {Promise<*>}
 */
const handleSignInPress = async () => {
    try {
      await Promise.all([
        AsyncStorage.removeItem('GUEST_REGISTRATION_FLOW'),
        AsyncStorage.removeItem('GUEST_PRIME_VERIFICATION_PENDING'),
        AsyncStorage.removeItem('CHECK_MEMBERSHIP_FORCE_NEW_PROFESSION'),
      ]);
    } catch (err) {
      console.warn('Failed to clear guest sign-in flags:', err);
    }

    navigation.reset({
      index: 1,
      routes: [{ name: 'GuestUser' }, { name: 'Login' }],
    });
  };

  if (renderTopOnly) {
    return (
      <>
        <View style={styles.topBar}>
          <SeasonalLogo variant="small"
            source={Imagepath.Logo}
            style={[styles.logo, { width: scale(width, 40), height: scale(width, 40) }]}
            resizeMode="contain"
          />
          <View style={styles.topActions}>
            {isUsaUser !== false && (
              <TouchableOpacity style={styles.langPill} onPress={() => setStateModalVisible(true)}>
                <Text style={styles.langText}>{stateCode || 'State'}</Text>
                <Icon name="keyboard-arrow-down" size={20} color={Colorpath.black} />
              </TouchableOpacity>
            )}
            {isSignedIn != null && (
              <TouchableOpacity accessibilityRole="button" accessibilityLabel={isSignedIn ? 'Dashboard' : 'Sign in'} style={[styles.signInButton, isSignedIn && { flexDirection: 'row', alignItems: 'center', gap: normalize(6) }]} onPress={isSignedIn ? () => navigation.navigate('TabNav', { initialRoute: 'Home', screen: 'Home' }) : handleSignInPress}>
                {isSignedIn ? <><Icon name="dashboard" size={20} color="#FFFFFF" /><Text style={styles.signInText}>Dashboard</Text></> : <Text style={styles.signInText}>SIGN IN</Text>}
              </TouchableOpacity>
            )}
          </View>
        </View>

        <Modal visible={stateModalVisible} transparent animationType="slide">
          <SafeAreaView style={modalStyles.stateModalContainer}>
            <DropDownHeader standardized title="Select State" onClosePress={() => {
                  setStateModalVisible(false);
                  setStateSearch('');
                }} />

            <DropdownSearch placeholder="Search State" value={stateSearch} onChangeText={setStateSearch} />

            <DropdownList
              data={filteredStates}
              keyExtractor={(item, index) => String(item?.id ?? item?.state_id ?? index)}
              contentContainerStyle={modalStyles.stateList}
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
              ListEmptyComponent={<Text style={modalStyles.emptyText}>No states found</Text>}
              renderItem={({ item }) => {
                const name = getStateName(item);
                return (
                  <DropdownOption

                    onPress={() => handleStateSelect(item)}
                  >
                    <Text style={dropdownStyles.optionText}>{name}</Text>
                  </DropdownOption>
                );
              }}
            />
          </SafeAreaView>
        </Modal>
      </>
    );
  }

  if (renderSearchOnly) {
    return (
      <Pressable
        style={styles.searchBar}
        onPress={() =>
          navigation.navigate('GuestSpecialitySearch', {
            taskData: {
              statid: selectedState?.id ?? '',
              creditID: selectedState ?? null,
              isGuest: true,
            },
          })
        }
      >
        <SearchIcon name="search" size={20} color="#9CA3AF" />
        <View style={styles.searchTextScroll}>
          <Text numberOfLines={1} ellipsizeMode="tail" style={styles.searchText}>
            {placeholders[placeholderIndex]}
          </Text>
        </View>
        <Icon name="mic-none" size={20} color="#9CA3AF" />
      </Pressable>
    );
  }

  return (
    <>
      <View style={styles.topBar}>
        <SeasonalLogo variant="small"
          source={Imagepath.Logo}
          style={[styles.logo, { width: scale(width, 40), height: scale(width, 40) }]}
          resizeMode="contain"
        />
        <View style={styles.topActions}>
          {isUsaUser !== false && (
            <TouchableOpacity style={styles.langPill} onPress={() => setStateModalVisible(true)}>
              <Text style={styles.langText}>{stateCode || 'State'}</Text>
              <Icon name="keyboard-arrow-down" size={20} color={Colorpath.black} />
            </TouchableOpacity>
          )}
          {isSignedIn != null && (
            <TouchableOpacity accessibilityRole="button" accessibilityLabel={isSignedIn ? 'Dashboard' : 'Sign in'} style={[styles.signInButton, isSignedIn && { flexDirection: 'row', alignItems: 'center', gap: normalize(6) }]} onPress={isSignedIn ? () => navigation.navigate('TabNav', { initialRoute: 'Home', screen: 'Home' }) : handleSignInPress}>
              {isSignedIn ? <><Icon name="dashboard" size={20} color="#FFFFFF" /><Text style={styles.signInText}>Dashboard</Text></> : <Text style={styles.signInText}>SIGN IN</Text>}
            </TouchableOpacity>
          )}
        </View>
      </View>

      <Pressable
        style={styles.searchBar}
        onPress={() =>
          navigation.navigate('GuestSpecialitySearch', {
            taskData: {
              statid: selectedState?.id ?? '',
              creditID: selectedState ?? null,
              isGuest: true,
            },
          })
        }
      >
        <SearchIcon name="search" size={20} color="#9CA3AF" />
        <View style={styles.searchTextScroll}>
          <Text numberOfLines={1} ellipsizeMode="tail" style={styles.searchText}>
            {placeholders[placeholderIndex]}
          </Text>
        </View>
        <Icon name="mic-none" size={20} color="#9CA3AF" />
      </Pressable>

      <Modal visible={stateModalVisible} transparent animationType="slide">
        <SafeAreaView style={modalStyles.stateModalContainer}>
          <DropDownHeader standardized title="Select State" onClosePress={() => {
                setStateModalVisible(false);
                setStateSearch('');
              }} />

          <DropdownSearch placeholder="Search State" value={stateSearch} onChangeText={setStateSearch} />

          <DropdownList
            data={filteredStates}
            keyExtractor={(item, index) => String(item?.id ?? item?.state_id ?? index)}
            contentContainerStyle={modalStyles.stateList}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            ListEmptyComponent={<Text style={modalStyles.emptyText}>No states found</Text>}
            renderItem={({ item }) => {
              const name = getStateName(item);
              return (
                <DropdownOption

                  onPress={() => handleStateSelect(item)}
                >
                  <Text style={dropdownStyles.optionText}>{name}</Text>
                </DropdownOption>
              );
            }}
          />
        </SafeAreaView>
      </Modal>
    </>
  );
};

/**
 * Modal styles value.
 * @returns {*}
 */
const modalStyles = StyleSheet.create({
  stateModalContainer: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  stateModalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: normalize(16),
    paddingVertical: normalize(14),
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  backButton: {
    padding: normalize(4),
  },
  stateModalTitle: {
    fontFamily: Fonts.InterSemiBold,
    fontSize: normalize(18),
    color: '#111827',
    fontWeight: 'bold',
  },
  searchBarContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F3F4F6',
    borderRadius: normalize(8),
    marginHorizontal: normalize(16),
    marginVertical: normalize(12),
    paddingHorizontal: normalize(12),
    height: normalize(44),
  },
  searchIcon: {
    marginRight: normalize(8),
  },
  searchInput: {
    flex: 1,
    fontFamily: Fonts.InterRegular,
    fontSize: normalize(14),
    color: '#111827',
    padding: 0,
  },
  stateList: {
    paddingHorizontal: normalize(16),
    paddingBottom: normalize(20),
  },
  stateItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: normalize(14),
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  stateItemText: {
    fontFamily: Fonts.InterRegular,
    fontSize: 16,
    color: '#374151',
  },
  emptyText: {
    fontFamily: Fonts.InterRegular,
    fontSize: normalize(14),
    color: '#9CA3AF',
    textAlign: 'center',
    marginTop: normalize(20),
  },
});

/**
 * Guest home header value.
 * @returns {*}
 */
/**
 * Guest home header value.
 * @returns {*}
 */
export const GuestHomeHeader = memo(GuestHomeHeaderComponent);
