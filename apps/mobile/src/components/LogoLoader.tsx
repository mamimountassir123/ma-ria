import React, { useEffect, useRef } from 'react';
import { Animated, Easing, Platform, Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

const NATIVE = Platform.OS !== 'web';
// Animated ajoute `collapsable={false}`, que le Web refuse sur un <path> : on le retire.
const PathNoCollapse = React.forwardRef<Path, React.ComponentProps<typeof Path> & { collapsable?: boolean }>(
  ({ collapsable: _c, ...rest }, ref) => <Path ref={ref} {...rest} />,
);
const AnimatedPath = Animated.createAnimatedComponent(PathNoCollapse);

/**
 * Logo Mouja (cercle, vague qui s'enroule, deux houles) redessiné en traits, pour l'animer :
 * les traits se dessinent l'un après l'autre, le logo flotte doucement comme sur l'eau, puis recommence.
 * Mêmes proportions que assets/images/logo.png (viewBox 1024).
 */
export const LOGO_PATHS: { d: string; w: number }[] = [
  { d: 'M215 562 A298 298 0 1 1 805 602', w: 26 },
  { d: 'M90 650 C250 650 310 560 372 462 C440 358 520 340 585 340 C680 340 722 398 708 452 C696 500 640 522 608 500 C580 480 592 440 628 442 C662 446 664 480 640 482', w: 34 },
  { d: 'M287 705 C380 690 440 640 500 535 C540 465 585 456 605 455', w: 26 },
  { d: 'M467 660 C600 605 790 600 930 700', w: 26 },
  { d: 'M517 712 C640 678 790 690 900 735', w: 22 },
];
const DASH = 1500; // plus long que chaque trait : décalage DASH → 0 = trait dessiné en entier

export const DRAW_MS = 1300;
export const HOLD_MS = 500;
export const ERASE_MS = 700;
/** Durée d'un cycle complet (dessin + pause + effacement). */
export const CYCLE_MS = DRAW_MS + HOLD_MS + ERASE_MS;

export function LogoLoader({ size = 64, color = '#0D3B78', label }: { size?: number; color?: string; label?: string }) {
  const draw = useRef(LOGO_PATHS.map(() => new Animated.Value(DASH))).current;
  const bob = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const stagger = DRAW_MS / (LOGO_PATHS.length + 1);
    const cycle = Animated.loop(Animated.sequence([
      Animated.parallel(draw.map((v, i) => Animated.timing(v, { toValue: 0, duration: DRAW_MS - i * stagger * 0.6, delay: i * stagger * 0.6, easing: Easing.out(Easing.cubic), useNativeDriver: false }))),
      Animated.delay(HOLD_MS),
      Animated.parallel(draw.map((v) => Animated.timing(v, { toValue: -DASH, duration: ERASE_MS, easing: Easing.in(Easing.cubic), useNativeDriver: false }))),
      Animated.parallel(draw.map((v) => Animated.timing(v, { toValue: DASH, duration: 0, useNativeDriver: false }))),
    ]));
    const float = Animated.loop(Animated.sequence([
      Animated.timing(bob, { toValue: 1, duration: 900, easing: Easing.inOut(Easing.sin), useNativeDriver: NATIVE }),
      Animated.timing(bob, { toValue: 0, duration: 900, easing: Easing.inOut(Easing.sin), useNativeDriver: NATIVE }),
    ]));
    cycle.start(); float.start();
    return () => { cycle.stop(); float.stop(); };
  }, [draw, bob]);

  const translateY = bob.interpolate({ inputRange: [0, 1], outputRange: [0, -size * 0.06] });
  const rotate = bob.interpolate({ inputRange: [0, 1], outputRange: ['-2deg', '2deg'] });
  return (
    <View style={{ alignItems: 'center' }} accessibilityRole="progressbar" accessibilityLabel={label}>
      <Animated.View style={{ width: size, height: size, transform: [{ translateY }, { rotate }] }}>
        <Svg width={size} height={size} viewBox="0 0 1024 1024">
          {LOGO_PATHS.map((p, i) => (
            <AnimatedPath key={i} d={p.d} fill="none" stroke={color} strokeWidth={p.w} strokeLinecap="round" strokeLinejoin="round"
              strokeDasharray={`${DASH} ${DASH}`} strokeDashoffset={draw[i]} />
          ))}
        </Svg>
      </Animated.View>
      {label ? <Text style={{ marginTop: 6, color, opacity: 0.75, fontSize: Math.max(13, size * 0.18), fontWeight: '700' }}>{label}</Text> : null}
    </View>
  );
}

/** Écran de démarrage animé : même fond que l'écran natif (#06325A), logo animé et nom de l'app. */
export function StartupScreen({ name, slogan }: { name: string; slogan?: string }) {
  return (
    <View style={{ flex: 1, backgroundColor: '#06325A', alignItems: 'center', justifyContent: 'center' }}>
      <LogoLoader size={150} color="#E8F4FF" />
      <Text style={{ color: '#FFFFFF', fontSize: 34, lineHeight: 50, fontWeight: '900', marginTop: 8 }}>{name}</Text>
      {slogan ? <Text style={{ color: '#BFE3FF', fontSize: 16, lineHeight: 24, fontWeight: '600' }}>{slogan}</Text> : null}
    </View>
  );
}
