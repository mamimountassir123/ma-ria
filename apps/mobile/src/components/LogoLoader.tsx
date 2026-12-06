import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Image, Platform, StyleSheet, Text, View } from 'react-native';
import { C } from '@/lib/theme';
import { useApp } from '@/lib/app-context';

const NATIVE = Platform.OS !== 'web';
const LOGO = require('../../assets/images/logo.png');
const LOGO_WHITE = require('../../assets/images/splash-icon.png');

/** Chargement : le logo MOUJA qui « respire », avec un anneau qui tourne autour. */
export function LogoLoader({ size = 52 }: { size?: number }) {
  const spin = useRef(new Animated.Value(0)).current;
  const pulse = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const a = Animated.loop(Animated.timing(spin, { toValue: 1, duration: 1100, easing: Easing.linear, useNativeDriver: NATIVE }));
    const b = Animated.loop(Animated.sequence([
      Animated.timing(pulse, { toValue: 1, duration: 650, easing: Easing.inOut(Easing.quad), useNativeDriver: NATIVE }),
      Animated.timing(pulse, { toValue: 0, duration: 650, easing: Easing.inOut(Easing.quad), useNativeDriver: NATIVE }),
    ]));
    a.start(); b.start();
    return () => { a.stop(); b.stop(); };
  }, [spin, pulse]);
  const ring = size + 16;
  return (
    <View style={{ width: ring, height: ring, alignItems: 'center', justifyContent: 'center' }} accessibilityRole="progressbar">
      <Animated.View style={{
        position: 'absolute', width: ring, height: ring, borderRadius: ring / 2, borderWidth: 3,
        borderColor: C.ocean + '22', borderTopColor: C.ocean, borderRightColor: C.turquoise,
        transform: [{ rotate: spin.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] }) }],
      }} />
      <Animated.Image source={LOGO} resizeMode="contain" style={{
        width: size, height: size,
        transform: [{ scale: pulse.interpolate({ inputRange: [0, 1], outputRange: [0.9, 1.04] }) }],
        opacity: pulse.interpolate({ inputRange: [0, 1], outputRange: [0.75, 1] }),
      }} />
    </View>
  );
}

/**
 * Page de démarrage animée (suite de l'écran natif, même fond bleu nuit et même logo blanc) :
 * le logo apparaît, flotte comme sur une vague, puis l'écran s'efface quand l'app est prête.
 */
export function SplashView({ ready, onDone }: { ready: boolean; onDone: () => void }) {
  const { t } = useApp();
  const intro = useRef(new Animated.Value(0)).current;
  const bob = useRef(new Animated.Value(0)).current;
  const fade = useRef(new Animated.Value(1)).current;
  const [minShown, setMinShown] = useState(false);
  useEffect(() => {
    Animated.timing(intro, { toValue: 1, duration: 700, easing: Easing.out(Easing.back(1.4)), useNativeDriver: NATIVE }).start();
    const loop = Animated.loop(Animated.sequence([
      Animated.timing(bob, { toValue: 1, duration: 900, easing: Easing.inOut(Easing.sin), useNativeDriver: NATIVE }),
      Animated.timing(bob, { toValue: 0, duration: 900, easing: Easing.inOut(Easing.sin), useNativeDriver: NATIVE }),
    ]));
    loop.start();
    const tm = setTimeout(() => setMinShown(true), 1200);
    return () => { loop.stop(); clearTimeout(tm); };
  }, [intro, bob]);
  useEffect(() => {
    if (!ready || !minShown) return;
    Animated.timing(fade, { toValue: 0, duration: 380, easing: Easing.out(Easing.quad), useNativeDriver: NATIVE }).start(() => onDone());
  }, [ready, minShown, fade, onDone]);
  return (
    <Animated.View pointerEvents={ready && minShown ? 'none' : 'auto'} style={[StyleSheet.absoluteFill, sp.bg, { opacity: fade }]}>
      <Animated.View style={{
        alignItems: 'center',
        opacity: intro,
        transform: [
          { scale: intro.interpolate({ inputRange: [0, 1], outputRange: [0.6, 1] }) },
          { translateY: bob.interpolate({ inputRange: [0, 1], outputRange: [0, -8] }) },
        ],
      }}>
        <Image source={LOGO_WHITE} resizeMode="contain" style={{ width: 132, height: 132 }} />
        <Text style={sp.name}>MOUJA</Text>
        <Text style={sp.tag}>موجة</Text>
        <Text style={sp.slogan}>{t('app.slogan')}</Text>
      </Animated.View>
      <Animated.View style={{ position: 'absolute', bottom: 64, opacity: intro }}>
        <SplashDots />
      </Animated.View>
    </Animated.View>
  );
}

/** Trois points qui ondulent sous le logo. */
function SplashDots() {
  const v = useRef([0, 1, 2].map(() => new Animated.Value(0))).current;
  useEffect(() => {
    const loops = v.map((x, k) => Animated.loop(Animated.sequence([
      Animated.delay(k * 160),
      Animated.timing(x, { toValue: 1, duration: 380, easing: Easing.inOut(Easing.quad), useNativeDriver: NATIVE }),
      Animated.timing(x, { toValue: 0, duration: 380, easing: Easing.inOut(Easing.quad), useNativeDriver: NATIVE }),
      Animated.delay((2 - k) * 160),
    ])));
    loops.forEach((l) => l.start());
    return () => loops.forEach((l) => l.stop());
  }, [v]);
  return (
    <View style={{ flexDirection: 'row', gap: 8 }}>
      {v.map((x, k) => (
        <Animated.View key={k} style={{
          width: 8, height: 8, borderRadius: 4, backgroundColor: '#FFFFFF',
          opacity: x.interpolate({ inputRange: [0, 1], outputRange: [0.35, 1] }),
          transform: [{ translateY: x.interpolate({ inputRange: [0, 1], outputRange: [0, -6] }) }],
        }} />
      ))}
    </View>
  );
}

const sp = StyleSheet.create({
  bg: { backgroundColor: '#06325A', alignItems: 'center', justifyContent: 'center', zIndex: 100 },
  name: { color: '#FFFFFF', fontSize: 30, fontWeight: '900', letterSpacing: 1, marginTop: 14 },
  tag: { color: '#9FD3F0', fontSize: 18, fontWeight: '700', marginTop: 2 },
  slogan: { color: '#FFFFFF', fontSize: 15, fontWeight: '600', marginTop: 10, opacity: 0.9 },
});
