import React, { useEffect, useRef } from 'react';
import { Animated, Dimensions, StyleSheet, View, Easing } from 'react-native';
import { useReduceMotion } from '../hooks/useReduceMotion';

const { width, height } = Dimensions.get('window');
const COLORS = ['#A78EE6', '#A7C7F2', '#9FE6C9', '#FFC9A8', '#FFB3C6', '#FFE08A'];

function Piece({ delay }) {
  const fall = useRef(new Animated.Value(0)).current;
  const rotate = useRef(new Animated.Value(0)).current;
  const startX = useRef(Math.random() * width).current;
  const drift = useRef((Math.random() - 0.5) * 120).current;
  const size = useRef(6 + Math.random() * 9).current;
  const color = useRef(COLORS[Math.floor(Math.random() * COLORS.length)]).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fall, {
        toValue: 1,
        duration: 2200 + Math.random() * 1400,
        delay,
        easing: Easing.linear,
        useNativeDriver: true,
      }),
      Animated.loop(
        Animated.timing(rotate, { toValue: 1, duration: 500 + Math.random() * 400, easing: Easing.linear, useNativeDriver: true })
      ),
    ]).start();
  }, []);

  const translateY = fall.interpolate({ inputRange: [0, 1], outputRange: [-50, height + 50] });
  const translateX = fall.interpolate({ inputRange: [0, 1], outputRange: [0, drift] });
  const opacity = fall.interpolate({ inputRange: [0, 0.8, 1], outputRange: [1, 1, 0] });
  const spin = rotate.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] });

  return (
    <Animated.View
      style={{
        position: 'absolute',
        left: startX,
        top: 0,
        width: size,
        height: size * 0.55,
        backgroundColor: color,
        borderRadius: 2,
        opacity,
        transform: [{ translateY }, { translateX }, { rotate: spin }],
      }}
    />
  );
}

export default function Confetti({ count = 90 }) {
  const reduce = useReduceMotion();
  const pieces = useRef(Array.from({ length: count }, (_, i) => i)).current;
  if (reduce) return null;
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      {pieces.map((i) => (
        <Piece key={i} delay={Math.random() * 500} />
      ))}
    </View>
  );
}
