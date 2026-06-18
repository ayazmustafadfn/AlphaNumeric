import React, { useRef, useEffect } from 'react';
import { Text, Pressable, View, StyleSheet, Animated } from 'react-native';
import { useTheme, radius } from '../theme';
import { tapLight } from '../haptics';

export function Button({ title, onPress, color, textColor, style, disabled, small, haptic = true }) {
  const { colors, shadowSoft } = useTheme();
  const scale = useRef(new Animated.Value(1)).current;
  const bg = disabled ? colors.textSoft : color || colors.lavenderDeep;
  const fg = textColor || '#fff';

  const pressIn = () => Animated.spring(scale, { toValue: 0.96, useNativeDriver: true, speed: 40, bounciness: 0 }).start();
  const pressOut = () => Animated.spring(scale, { toValue: 1, useNativeDriver: true, speed: 30, bounciness: 6 }).start();

  return (
    <Animated.View style={[{ transform: [{ scale }] }, style]}>
      <Pressable
        onPress={() => {
          if (disabled) return;
          if (haptic) tapLight();
          onPress && onPress();
        }}
        onPressIn={pressIn}
        onPressOut={pressOut}
        disabled={disabled}
        style={[styles.btn, small && styles.btnSmall, { backgroundColor: bg }, shadowSoft]}
      >
        <Text style={[styles.btnText, small && styles.btnTextSmall, { color: fg }]}>{title}</Text>
      </Pressable>
    </Animated.View>
  );
}

export function Header({ title, onBack }) {
  const { colors, shadowSoft } = useTheme();
  return (
    <View style={styles.header}>
      {onBack ? (
        <Pressable onPress={() => { tapLight(); onBack(); }} style={[styles.back, { backgroundColor: colors.surface }, shadowSoft]}>
          <Text style={[styles.backText, { color: colors.lavenderDeep }]}>‹</Text>
        </Pressable>
      ) : (
        <View style={styles.back} />
      )}
      <Text style={[styles.headerTitle, { color: colors.textDark }]} numberOfLines={1}>
        {title}
      </Text>
      <View style={styles.back} />
    </View>
  );
}

export function Card({ children, style }) {
  const { colors, shadow } = useTheme();
  return <View style={[styles.card, { backgroundColor: colors.surface }, shadow, style]}>{children}</View>;
}

// İçeriği yumuşak bir "pop" ile sahneye getirir (banner, verdict vb.)
export function Pop({ children, style }) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.spring(v, { toValue: 1, useNativeDriver: true, speed: 14, bounciness: 8 }).start();
  }, []);
  const scale = v.interpolate({ inputRange: [0, 1], outputRange: [0.9, 1] });
  return <Animated.View style={[{ opacity: v, transform: [{ scale }] }, style]}>{children}</Animated.View>;
}

const styles = StyleSheet.create({
  btn: { paddingVertical: 16, paddingHorizontal: 22, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center' },
  btnSmall: { paddingVertical: 10, paddingHorizontal: 16 },
  btnText: { fontSize: 18, fontWeight: '800', letterSpacing: 0.3 },
  btnTextSmall: { fontSize: 15, fontWeight: '700' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 6, marginBottom: 8 },
  back: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  backText: { fontSize: 30, marginTop: -4, fontWeight: '700' },
  headerTitle: { flex: 1, textAlign: 'center', fontSize: 20, fontWeight: '800' },
  card: { borderRadius: radius.lg, padding: 20 },
});
