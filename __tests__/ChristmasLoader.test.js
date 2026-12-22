import React from 'react';
import {act, render} from '@testing-library/react-native';
import {AccessibilityInfo, Animated, AppState, Platform, StyleSheet} from 'react-native';
import Loader from '../src/Utils/Helpers/Loader';
import {addSnow, snowGroundPath} from '../src/Utils/Helpers/Snowfall';
import * as Festive from '../src/Utils/Helpers/ChristmasLoader';

jest.mock('../src/Utils/Helpers/ChristmasSeason', () => ({
  CHRISTMAS_ENABLED: true,
  useChristmasSeason: () => true,
}));

jest.mock('react-native-svg', () => ({
  __esModule: true, default: 'Svg', Circle: 'Circle', Path: 'Path', Rect: 'Rect',
}));

describe.each(['android', 'ios'])('Christmas loader (%s)', platform => {
  let animations;
  let appChanged;
  let motionChanged;
  let removeApp;
  let removeMotion;
  const originalPlatform = Platform.OS;
  const originalState = AppState.currentState;
  beforeEach(() => {
    Platform.OS = platform;
    AppState.currentState = 'active';
    animations = [];
    removeApp = jest.fn();
    removeMotion = jest.fn();
    jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(false);
    jest.spyOn(AccessibilityInfo, 'addEventListener').mockImplementation((_, callback) => {
      motionChanged = callback;
      return {remove: removeMotion};
    });
    jest.spyOn(AppState, 'addEventListener').mockImplementation((_, callback) => {
      appChanged = callback;
      return {remove: removeApp};
    });
    for (const method of ['timing', 'loop', 'sequence']) {
      jest.spyOn(Animated, method).mockImplementation(() => {
        const animation = {start: jest.fn(), stop: jest.fn()};
        animations.push(animation);
        return animation;
      });
    }
  });
  afterEach(() => {
    Platform.OS = originalPlatform;
    AppState.currentState = originalState;
    jest.restoreAllMocks();
    jest.useRealTimers();
  });
  const flush = async () => { await act(async () => {}); };

  it('only opts in selected loaders and removes the overlay immediately when loading ends', async () => {
    const screen = render(<Loader visible />);
    expect(screen.queryByTestId('christmas-loader')).toBeNull();
    screen.rerender(<Loader visible festive />);
    await flush();
    expect(screen.getByRole('progressbar')).toBeTruthy();
    expect(Animated.timing).toHaveBeenCalledWith(expect.anything(), expect.objectContaining({useNativeDriver: true, isInteraction: false}));
    const count = animations.length;
    screen.rerender(<Loader visible festive />);
    expect(animations).toHaveLength(count);
    screen.rerender(<Loader visible={false} festive />);
    expect(screen.queryByTestId('christmas-loader')).toBeNull();
    expect(animations.filter(item => item.start.mock.calls.length).every(item => item.stop.mock.calls.length)).toBe(true);
    expect(removeApp).toHaveBeenCalledTimes(1);
    expect(removeMotion).toHaveBeenCalledTimes(1);
  });

  it('stops in the background and on Reduce Motion changes, then cleans up on unmount', async () => {
    const screen = render(<Loader visible festive />);
    await flush();
    const started = animations.filter(item => item.start.mock.calls.length);
    expect(started.length).toBe(21);
    act(() => appChanged('background'));
    expect(started.every(item => item.stop.mock.calls.length)).toBe(true);
    act(() => appChanged('active'));
    const resumed = animations.filter(item => item.start.mock.calls.length);
    act(() => motionChanged(true));
    expect(resumed.every(item => item.stop.mock.calls.length)).toBe(true);
    expect(screen.getByRole('progressbar')).toBeTruthy();
    screen.unmount();
    expect(removeApp).toHaveBeenCalledTimes(1);
  });

  it('keeps white ambient snow touch-through and restarts the melting cycle every 13 seconds', async () => {
    jest.useFakeTimers();
    const screen = render(<Festive.SnowfallOverlay />);
    await flush();
    const overlay = screen.getByTestId('snowfall-overlay', {includeHiddenElements: true});
    expect(overlay.props.pointerEvents).toBe('none');
    expect(overlay.props.accessibilityElementsHidden).toBe(true);
    expect(StyleSheet.flatten(overlay.props.style).backgroundColor).toBeUndefined();
    expect(screen.queryByRole('progressbar')).toBeNull();
    expect(screen.queryByTestId('christmas-loader')).toBeNull();
    expect(StyleSheet.flatten(screen.getByTestId('snow-deposit', {includeHiddenElements: true}).props.style).height).toBe(10);
    const index = Animated.timing.mock.calls.findIndex(([, config]) => config.duration === 13000);
    expect(index).toBeGreaterThan(-1);
    expect(Animated.timing.mock.calls[index][1]).toEqual(expect.objectContaining({useNativeDriver: true, isInteraction: false}));
    const depositAnimation = Animated.timing.mock.results[index].value;
    const flakes = screen.getAllByTestId('snowflake', {includeHiddenElements: true});
    expect(flakes.length).toBeGreaterThanOrEqual(40);
    expect(flakes.length).toBeLessThanOrEqual(100);
    flakes.forEach(flake => {
      const style = StyleSheet.flatten(flake.props.style);
      expect(style.width).toBeGreaterThanOrEqual(4);
      expect(style.width).toBeLessThanOrEqual(12);
      expect(style.backgroundColor).toBe('#f7f7f7');
    });
    const before = Animated.timing.mock.calls.length;
    act(() => depositAnimation.start.mock.calls[0][0]({finished: true}));
    expect(Animated.timing.mock.calls.length).toBe(before + 1);
    const started = animations.filter(item => item !== depositAnimation && item.start.mock.calls.length);
    screen.unmount();
    act(() => jest.runOnlyPendingTimers());
    expect(jest.getTimerCount()).toBe(0);
    expect(started.every(item => item.stop.mock.calls.length)).toBe(true);
  });

  it('hides the ambient snow and deposit when Reduce Motion is enabled', async () => {
    AccessibilityInfo.isReduceMotionEnabled.mockResolvedValue(true);
    const screen = render(<Festive.SnowfallOverlay />);
    await flush();
    expect(screen.queryByTestId('snow-deposit', {includeHiddenElements: true})).toBeNull();
    expect(Animated.timing).not.toHaveBeenCalled();
  });

  it('restores the original loader when the seasonal flag is disabled', () => {
    const enabled = Festive.CHRISTMAS_LOADER_ENABLED;
    Festive.CHRISTMAS_LOADER_ENABLED = false;
    try {
      const screen = render(<Loader visible festive />);
      expect(screen.queryByTestId('christmas-loader')).toBeNull();
      expect(Animated.timing).not.toHaveBeenCalled();
    } finally {
      Festive.CHRISTMAS_LOADER_ENABLED = enabled;
    }
  });
});

describe('Snow accumulation', () => {
  it('deposits only around the landing point without mutating the previous heights', () => {
    const empty = Array(81).fill(0);
    const deposited = addSnow(empty, 0.5, 5);
    expect(empty.every(height => height === 0)).toBe(true);
    expect(deposited[40]).toBeGreaterThan(deposited[39]);
    expect(deposited[0]).toBe(0);
    expect(snowGroundPath(deposited, 390)).not.toEqual(snowGroundPath(empty, 390));
  });

  it('bounds repeated deposits and handles both screen edges', () => {
    let heights = Array(81).fill(0);
    for (let index = 0; index < 100; index++) {
      heights = addSnow(addSnow(heights, 0, 6), 1, 6);
    }
    expect(Math.max(...heights)).toBeLessThanOrEqual(10);
    expect(heights[0]).toBe(10);
    expect(heights[80]).toBe(10);
    expect(snowGroundPath(heights, 1024)).not.toMatch(/NaN|Infinity/);
  });
});
