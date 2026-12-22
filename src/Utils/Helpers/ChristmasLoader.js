import React, {memo, useEffect, useRef, useState} from 'react';
import {
  AccessibilityInfo, Animated, AppState, Easing, StyleSheet,
  useColorScheme, useWindowDimensions, View,
} from 'react-native';
import Svg, {Circle, Path, Rect} from 'react-native-svg';
import Colorpath from '../../Themes/Colorpath';
import Snowfall from './Snowfall';
import {CHRISTMAS_ENABLED, useChristmasSeason} from './ChristmasSeason';

// Shared manual override lives in ChristmasSeason.js; dates are automatic.
export const CHRISTMAS_LOADER_ENABLED = CHRISTMAS_ENABLED;
const FLAKES = Array.from({length: 20}, (_, index) => ({
  x: ((index * 37 + 11) % 100) / 100,
  size: 5 + (index % 4) * 3,
  opacity: 0.3 + (index % 5) * 0.12,
  duration: 5200 + (index % 6) * 850,
  drift: (index % 2 ? 1 : -1) * (12 + (index % 4) * 7),
  phase: ((index * 17) % 100) / 100,
}));

/** Native-driven loader or non-interactive ambient snow, owned by the visible screen. */
function ChristmasLoader({pointerEvents = 'auto', ambient = false}) {
  const {width, height} = useWindowDimensions();
  const dark = useColorScheme() === 'dark';
  const [size, setSize] = useState(null);
  const [reduceMotion, setReduceMotion] = useState(true);
  const [active, setActive] = useState(!AppState.currentState || AppState.currentState === 'active');
  const [fall] = useState(() => FLAKES.map(() => new Animated.Value(0)));
  const bounce = useRef(new Animated.Value(0)).current;
  const areaWidth = size?.width || width;
  const areaHeight = size?.height || height;

  useEffect(() => {
    let mounted = true;
    let changed = false;
    const motion = AccessibilityInfo.addEventListener('reduceMotionChanged', value => {
      changed = true;
      setReduceMotion(value);
    });
    AccessibilityInfo.isReduceMotionEnabled().then(value => {
      if (mounted && !changed) { setReduceMotion(value); }
    }).catch(() => {});
    const app = AppState.addEventListener('change', value => setActive(value === 'active'));
    return () => { mounted = false; motion.remove(); app.remove(); };
  }, []);

  useEffect(() => {
    if (ambient || !active || reduceMotion) { return undefined; }
    let stopped = false;
    const loops = [];
    const initial = fall.map((value, index) => {
      const flake = FLAKES[index];
      value.setValue(flake.phase);
      const timing = duration => Animated.timing(value, {
        toValue: 1, duration, easing: Easing.linear,
        useNativeDriver: true, isInteraction: false,
      });
      const first = timing(flake.duration * (1 - flake.phase));
      first.start(({finished}) => {
        if (!finished || stopped) { return; }
        value.setValue(0);
        const loop = Animated.loop(timing(flake.duration));
        loops.push(loop);
        loop.start();
      });
      return first;
    });
    const cap = Animated.loop(Animated.sequence([
      Animated.timing(bounce, {toValue: 1, duration: 950, easing: Easing.inOut(Easing.sin), useNativeDriver: true, isInteraction: false}),
      Animated.timing(bounce, {toValue: 0, duration: 950, easing: Easing.inOut(Easing.sin), useNativeDriver: true, isInteraction: false}),
    ]));
    cap.start();
    return () => {
      stopped = true;
      initial.forEach(animation => animation.stop());
      loops.forEach(animation => animation.stop());
      cap.stop();
      bounce.setValue(0);
    };
  }, [active, reduceMotion, fall, bounce, ambient]);

  return (
    <View
      testID={ambient ? 'snowfall-overlay' : 'christmas-loader'}
      pointerEvents={ambient ? 'none' : pointerEvents}
      accessible={!ambient}
      accessibilityElementsHidden={ambient}
      importantForAccessibility={ambient ? 'no-hide-descendants' : 'auto'}
      accessibilityRole={ambient ? undefined : 'progressbar'}
      accessibilityLabel={ambient ? undefined : 'Loading'}
      accessibilityState={ambient ? undefined : {busy: true}}
      onLayout={({nativeEvent: {layout}}) => setSize(previous =>
        previous?.width === layout.width && previous?.height === layout.height
          ? previous : {width: layout.width, height: layout.height})}
      style={[styles.overlay, !ambient && (dark ? styles.dark : styles.light)]}>
      <View pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={StyleSheet.absoluteFill}>
        {!ambient && !reduceMotion && FLAKES.map((flake, index) => (
          <Animated.View key={index} style={{
            position: 'absolute', left: flake.x * Math.max(0, areaWidth - 48) + 12,
            width: flake.size,
            height: flake.size,
            opacity: flake.opacity,
            transform: [
              {translateY: fall[index].interpolate({inputRange: [0, 1], outputRange: [-24, areaHeight + 24]})},
              {translateX: fall[index].interpolate({inputRange: [0, 0.25, 0.5, 0.75, 1], outputRange: [0, flake.drift, 0, -flake.drift, 0]})},
              {rotate: fall[index].interpolate({inputRange: [0, 1], outputRange: ['0deg', index % 2 ? '100deg' : '-100deg']})},
            ],
          }}>
            <Svg width="100%" height="100%" viewBox="0 0 20 20">
              <Path d="M10 1v18M2.2 5.5l15.6 9M2.2 14.5l15.6-9M7 3l3 3 3-3M7 17l3-3 3 3" stroke={dark ? Colorpath.white : Colorpath.ButtonColr} strokeWidth="1.4" strokeLinecap="round" />
            </Svg>
          </Animated.View>
        ))}
      </View>
      {ambient && active && !reduceMotion && (
        <Snowfall width={areaWidth} height={areaHeight} />
      )}
      {!ambient && <Animated.View pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={{transform: [{translateY: bounce.interpolate({inputRange: [0, 1], outputRange: [0, -7]})}]}}>
        <Svg width={Math.min(108, areaWidth * 0.3)} height={100} viewBox="0 0 120 110">
          <Path d="M24 77C27 49 40 20 66 18c22-2 32 14 33 35L82 57c1-17-3-21-8-21 4 14 11 25 13 41Z" fill={Colorpath.ButtonColr} />
          <Path d="M31 70c7-24 15-38 29-43-11 13-13 30-12 43Z" fill={Colorpath.SkyBG} opacity="0.28" />
          <Rect x="18" y="70" width="77" height="22" rx="11" fill={Colorpath.white} stroke={Colorpath.SkyBG} strokeWidth="2" />
          <Circle cx="94" cy="57" r="13" fill={Colorpath.white} stroke={Colorpath.SkyBG} strokeWidth="2" />
        </Svg>
      </Animated.View>}
    </View>
  );
}
const styles = StyleSheet.create({
  overlay: {...StyleSheet.absoluteFillObject, zIndex: 1000001, overflow: 'hidden', alignItems: 'center', justifyContent: 'center'},
  light: {backgroundColor: 'rgba(234,245,255,0.68)'},
  dark: {backgroundColor: 'rgba(3,30,29,0.68)'},
});
export default memo(ChristmasLoader);

// Ambient snow never dims the screen or announces a loading state.
export const SnowfallOverlay = memo(function SnowfallOverlay() {
  const inSeason = useChristmasSeason();
  return CHRISTMAS_LOADER_ENABLED && inSeason ? <ChristmasLoader ambient /> : null;
});
