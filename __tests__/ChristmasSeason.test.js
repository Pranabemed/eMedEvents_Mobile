import React from 'react';
import {act, cleanup, render} from '@testing-library/react-native';
import {AppState, StyleSheet} from 'react-native';
import SeasonalLogo from '../src/Components/SeasonalLogo';
import Imagepath from '../src/Themes/Imagepath';
import {isChristmasSeason, nextChristmasBoundary} from '../src/Utils/Helpers/ChristmasSeason';

// Calendar constructors deliberately use device-local dates, including DST rules.
describe.each([2026, 2027, 2028])('Annual Christmas schedule in %s', year => {
  it('includes December 15 midnight and stops exactly at December 26 at 6 AM', () => {
    expect(isChristmasSeason(new Date(year, 11, 14, 23, 59, 59, 999))).toBe(false);
    expect(isChristmasSeason(new Date(year, 11, 15))).toBe(true);
    expect(isChristmasSeason(new Date(year, 11, 26, 5, 59, 59, 999))).toBe(true);
    expect(isChristmasSeason(new Date(year, 11, 26, 6))).toBe(false);
    expect(isChristmasSeason(new Date(year, 0, 1))).toBe(false);
    expect(nextChristmasBoundary(new Date(year, 11, 26, 6))).toEqual(new Date(year + 1, 11, 15));
  });
});

describe('Live festive logos', () => {
  let onAppState;
  let remove;
  const originalState = AppState.currentState;
  beforeEach(() => {
    jest.useFakeTimers();
    AppState.currentState = 'active';
    remove = jest.fn();
    jest.spyOn(AppState, 'addEventListener').mockImplementation((_, callback) => {
      onAppState = callback;
      return {remove};
    });
  });
  afterEach(() => {
    cleanup();
    AppState.currentState = originalState;
    jest.restoreAllMocks();
    jest.useRealTimers();
  });
  function renderLogos() {
    return render(<>
      <SeasonalLogo testID="small" variant="small" source={Imagepath.Logo} style={{width: 40, height: 40}} />
      <SeasonalLogo testID="big" source={Imagepath.eMedfulllogo} />
    </>);
  }
  it('switches both logos at midnight without remounting and uses one shared timer', () => {
    jest.setSystemTime(new Date(2026, 11, 14, 23, 59, 59));
    const screen = renderLogos();
    expect(screen.getByTestId('small').props.source).toEqual(Imagepath.Logo);
    expect(screen.getByTestId('big').props.source).toEqual(Imagepath.eMedfulllogo);
    expect(AppState.addEventListener).toHaveBeenCalledTimes(1);
    expect(jest.getTimerCount()).toBe(1);
    act(() => jest.advanceTimersByTime(1000));
    expect(screen.getByTestId('small').props.source).toEqual(Imagepath.Logo);
    expect(screen.getByTestId('seasonal-small-cap', {includeHiddenElements: true})).toBeTruthy();
    expect(screen.getByTestId('big').props.source).toEqual(Imagepath.BigLogo);
    expect(StyleSheet.flatten(screen.getByTestId('small').props.style)).toEqual(StyleSheet.absoluteFillObject);
    screen.unmount();
    expect(remove).toHaveBeenCalledTimes(1);
    expect(jest.getTimerCount()).toBe(0);
  });
  it('restores normal logos exactly at the 6 AM cutoff', () => {
    jest.setSystemTime(new Date(2027, 11, 26, 5, 59, 59));
    const screen = renderLogos();
    expect(screen.getByTestId('big').props.source).toEqual(Imagepath.BigLogo);
    act(() => jest.advanceTimersByTime(1000));
    expect(screen.getByTestId('small').props.source).toEqual(Imagepath.Logo);
    expect(screen.getByTestId('big').props.source).toEqual(Imagepath.eMedfulllogo);
  });
  it('rechecks on foreground after the cutoff passes in the background', () => {
    jest.setSystemTime(new Date(2026, 11, 25));
    const screen = renderLogos();
    act(() => { AppState.currentState = 'background'; onAppState(); });
    expect(jest.getTimerCount()).toBe(0);
    jest.setSystemTime(new Date(2026, 11, 26, 7));
    act(() => { AppState.currentState = 'active'; onAppState(); });
    expect(screen.getByTestId('big').props.source).toEqual(Imagepath.eMedfulllogo);
  });
  it('fits BigLogo cleanly with modest Santa cap allowance instead of oversizing', () => {
    jest.setSystemTime(new Date(2026, 11, 20));
    const screen = render(<>
      <SeasonalLogo testID="auth" source={Imagepath.eMedfulllogo} style={{width: 178, height: 34}} />
      <SeasonalLogo testID="onboard" source={Imagepath.eMedfulllogo} style={{width: 260, height: 40}} />
      <SeasonalLogo testID="splash" source={Imagepath.NewLogo} style={{width: 250, height: 50}} />
    </>);
    expect(StyleSheet.flatten(screen.getByTestId('auth').props.style)).toMatchObject({width: 146, height: 40});
    expect(StyleSheet.flatten(screen.getByTestId('onboard').props.style)).toMatchObject({width: 172, height: 47});
    expect(StyleSheet.flatten(screen.getByTestId('splash').props.style)).toMatchObject({width: 215, height: 59});
  });
});
