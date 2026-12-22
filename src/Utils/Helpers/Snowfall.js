import React, {memo, useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {Animated, Easing, StyleSheet, View} from 'react-native';
import Svg, {Path} from 'react-native-svg';

const SNOW_COLOR = '#f7f7f7';
const MAX_DEPTH = 10;
const CYCLE_MS = 13000;
const EMPTY_GROUND = Array(81).fill(0);

// A small height map rather than one sample per physical pixel keeps landing
// updates inexpensive. Five smoothing passes reproduce the canvas snow bank.
export function addSnow(heights, position, radius) {
  const next = [...heights];
  const center = Math.round(Math.max(0, Math.min(1, position)) * (next.length - 1));
  for (let offset = -2; offset <= 2; offset++) {
    const index = center + offset;
    if (index >= 0 && index < next.length) {
      next[index] = Math.min(MAX_DEPTH, next[index] + radius * (1 - Math.abs(offset) / 3));
    }
  }
  return next;
}

export function snowGroundPath(heights, width) {
  let smooth = heights;
  for (let pass = 0; pass < 5; pass++) {
    smooth = smooth.map((value, index, values) =>
      ((values[index - 1] ?? value) + value + (values[index + 1] ?? value)) / 3);
  }
  const step = width / (smooth.length - 1);
  let path = `M0 ${MAX_DEPTH} L0 ${MAX_DEPTH - smooth[0]}`;
  for (let index = 1; index < smooth.length - 1; index++) {
    path += ` Q${index * step} ${MAX_DEPTH - smooth[index]} ${(index + 0.5) * step} ${MAX_DEPTH - (smooth[index] + smooth[index + 1]) / 2}`;
  }
  return `${path} L${width} ${MAX_DEPTH - smooth[smooth.length - 1]} L${width} ${MAX_DEPTH} Z`;
}

const Snowflake = memo(function Snowflake({width, height, onLand}) {
  const [flake] = useState(() => ({
    diameter: 4 + Math.random() * 8,
    speed: 30 + Math.random() * 60,
    opacity: 0.7 + Math.random() * 0.3,
    start: Math.random(),
  }));
  const x = useRef(new Animated.Value(0)).current;
  const y = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    let stopped = false;
    let animation;
    const fall = initial => {
      const left = Math.random() * Math.max(0, width - flake.diameter);
      const top = initial ? flake.start * height : -flake.diameter;
      x.setValue(left);
      y.setValue(top);
      animation = Animated.timing(y, {
        toValue: height - flake.diameter,
        duration: Math.max(100, (height - flake.diameter - top) / flake.speed * 1000),
        easing: Easing.linear, useNativeDriver: true, isInteraction: false,
      });
      animation.start(({finished}) => {
        if (!finished || stopped) { return; }
        onLand((left + flake.diameter / 2) / Math.max(1, width), flake.diameter / 2);
        fall(false);
      });
    };
    fall(true);
    return () => { stopped = true; animation?.stop(); };
  }, [width, height, flake, x, y, onLand]);

  return <Animated.View testID="snowflake" style={[styles.flake, {
    width: flake.diameter, height: flake.diameter,
    borderRadius: flake.diameter / 2, opacity: flake.opacity,
    transform: [{translateX: x}, {translateY: y}],
  }]} />;
});

function Snowfall({width, height}) {
  const [ground, setGround] = useState(EMPTY_GROUND);
  const cycle = useRef(new Animated.Value(0)).current;
  const melting = useRef(false);
  const count = Math.min(100, Math.max(40, Math.round(width * height / 7500)));
  const path = useMemo(() => snowGroundPath(ground, width), [ground, width]);
  const onLand = useCallback((position, radius) => {
    if (!melting.current) {
      setGround(previous => addSnow(previous, position, radius));
    }
  }, []);

  useEffect(() => {
    let stopped = false;
    let animation;
    let meltTimer;
    const repeat = () => {
      clearTimeout(meltTimer);
      melting.current = false;
      setGround(EMPTY_GROUND);
      cycle.setValue(0);
      // Stop adding new deposits during the last three seconds as the bank melts.
      meltTimer = setTimeout(() => { melting.current = true; }, CYCLE_MS - 3000);
      animation = Animated.timing(cycle, {
        toValue: 1, duration: CYCLE_MS, easing: Easing.linear,
        useNativeDriver: true, isInteraction: false,
      });
      animation.start(({finished}) => {
        if (finished && !stopped) { repeat(); }
      });
    };
    repeat();
    return () => { stopped = true; clearTimeout(meltTimer); animation?.stop(); };
  }, [cycle, width, height]);

  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      {Array.from({length: count}, (_, index) => (
        <Snowflake key={index} width={width} height={height} onLand={onLand} />
      ))}
      <Animated.View testID="snow-deposit" style={[styles.ground, {
        opacity: cycle.interpolate({inputRange: [0, 10 / 13, 1], outputRange: [1, 1, 0]}),
        transform: [{translateY: cycle.interpolate({inputRange: [0, 10 / 13, 1], outputRange: [0, 0, MAX_DEPTH]})}],
      }]}>
        <Svg width={width} height={MAX_DEPTH} viewBox={`0 0 ${width} ${MAX_DEPTH}`}>
          <Path d={path} fill={SNOW_COLOR} />
        </Svg>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  flake: {position: 'absolute', top: 0, left: 0, backgroundColor: SNOW_COLOR},
  ground: {position: 'absolute', bottom: 0, left: 0, right: 0, height: MAX_DEPTH},
});
export default memo(Snowfall);
