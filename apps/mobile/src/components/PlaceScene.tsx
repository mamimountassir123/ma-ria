import React from 'react';
import { StyleSheet } from 'react-native';
import Svg, { Circle, Defs, Ellipse, G, LinearGradient, Path, RadialGradient, Rect, Stop } from 'react-native-svg';
import type { PublicPlaceKind } from '@bhar/core';

/**
 * Fond illustré des cartes « Spots près de vous », dessiné par l'app selon le TYPE de lieu
 * (plage, cap, port, jetée, digue, coin de pêche) : une illustration, jamais la photo du lieu,
 * donc aucune source à citer. Dessin vectoriel (léger, net à toutes les tailles, hors ligne).
 */
type Mood = { sky: [string, string]; sun: string; seaFar: string; seaNear: string };
const MOODS: Record<string, Mood> = {
  day: { sky: ['#5FB8EC', '#D7F1FF'], sun: '#FFF6D5', seaFar: '#1C78B5', seaNear: '#27C1C6' },
  golden: { sky: ['#F59A5B', '#FFE2A6'], sun: '#FFF1C2', seaFar: '#1A6FA8', seaNear: '#2FB8C0' },
  morning: { sky: ['#8FCBEF', '#FFEFD6'], sun: '#FFF8E1', seaFar: '#2283BD', seaNear: '#3CCFC9' },
  bright: { sky: ['#3FA4E6', '#BFE7FF'], sun: '#FFFFFF', seaFar: '#11679F', seaNear: '#1FB3BE' },
};
const MOOD_LIST = Object.keys(MOODS);

/** Petit nombre stable tiré de l'identifiant du lieu : chaque carte a son ciel, son soleil, ses nuages. */
export function sceneSeed(id: string): number {
  let h = 2166136261;
  for (let i = 0; i < id.length; i++) { h ^= id.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

export function PlaceScene({ kind, id }: { kind: PublicPlaceKind; id: string }) {
  const seed = sceneSeed(id);
  const m = MOODS[MOOD_LIST[seed % MOOD_LIST.length]];
  const sunX = [60, 120, 190, 245][(seed >>> 3) % 4];
  const cx = (seed >>> 6) % 90;
  const u = id.replace(/\W/g, '');
  const ref = (n: string) => `url(#${n}${u})`;
  return (
    <Svg width="100%" height="100%" viewBox="0 0 300 170" preserveAspectRatio="xMidYMid slice" style={StyleSheet.absoluteFill}>
      <Defs>
        <LinearGradient id={`sky${u}`} x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor={m.sky[0]} /><Stop offset="1" stopColor={m.sky[1]} /></LinearGradient>
        <RadialGradient id={`sun${u}`} cx="0.5" cy="0.5" r="0.5"><Stop offset="0" stopColor={m.sun} stopOpacity="1" /><Stop offset="0.35" stopColor={m.sun} stopOpacity="0.85" /><Stop offset="1" stopColor={m.sun} stopOpacity="0" /></RadialGradient>
        <LinearGradient id={`sea${u}`} x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor={m.seaFar} /><Stop offset="1" stopColor={m.seaNear} /></LinearGradient>
        <LinearGradient id={`sand${u}`} x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor="#F6DFA9" /><Stop offset="1" stopColor="#E2BB78" /></LinearGradient>
        <LinearGradient id={`rock${u}`} x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor="#6B5A4A" /><Stop offset="1" stopColor="#3B3029" /></LinearGradient>
        <LinearGradient id={`cliff${u}`} x1="0" y1="0" x2="1" y2="1"><Stop offset="0" stopColor="#C99B6B" /><Stop offset="1" stopColor="#8A6142" /></LinearGradient>
        <LinearGradient id={`shade${u}`} x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor="#000" stopOpacity="0.22" /><Stop offset="0.3" stopColor="#000" stopOpacity="0" /><Stop offset="0.55" stopColor="#000" stopOpacity="0.05" /><Stop offset="1" stopColor="#000" stopOpacity="0.68" /></LinearGradient>
      </Defs>

      {/* ciel, soleil, nuages */}
      <Rect width="300" height="170" fill={ref('sky')} />
      <Circle cx={sunX} cy="58" r="46" fill={ref('sun')} />
      <Cloud x={60 + cx} y={28} s={1} />
      <Cloud x={(170 + cx * 1.7) % 300} y={50} s={0.7} />
      <Cloud x={(250 + cx) % 300} y={20} s={0.55} />

      {/* mer : horizon, reflets, écume */}
      <Rect y="86" width="300" height="84" fill={ref('sea')} />
      <Path d="M0 86 H300" stroke="#fff" strokeOpacity="0.35" strokeWidth="1" />
      <Path d="M40 92 h60 M120 96 h40 M200 91 h50" stroke="#fff" strokeOpacity="0.35" strokeWidth="1.2" strokeLinecap="round" />
      {[104, 118, 134, 150].map((y, i) => (
        <Path key={y} d={`M${-20 + i * 9} ${y} q15 -4 30 0 t30 0 t30 0 t30 0 t30 0 t30 0 t30 0 t30 0 t30 0 t30 0 t30 0`} fill="none" stroke="#fff" strokeOpacity={0.18 + i * 0.07} strokeWidth={1 + i * 0.35} />
      ))}

      {kind === 'beach' ? <Beach r={ref} /> : null}
      {kind === 'cape' ? <Cape r={ref} /> : null}
      {kind === 'port' ? <Port /> : null}
      {kind === 'jetty' ? <Jetty /> : null}
      {kind === 'breakwater' ? <Breakwater /> : null}
      {kind === 'fishing' ? <Rocks r={ref} /> : null}

      {/* dégradé : texte blanc toujours lisible */}
      <Rect width="300" height="170" fill={ref('shade')} />
    </Svg>
  );
}

const Cloud = ({ x, y, s }: { x: number; y: number; s: number }) => (
  <G opacity={0.85}>
    <Ellipse cx={x} cy={y} rx={22 * s} ry={7 * s} fill="#fff" />
    <Ellipse cx={x - 10 * s} cy={y - 4 * s} rx={11 * s} ry={7 * s} fill="#fff" />
    <Ellipse cx={x + 6 * s} cy={y - 7 * s} rx={13 * s} ry={9 * s} fill="#fff" />
  </G>
);

type R = (n: string) => string;

/** Plage : sable en courbe, bord mouillé et écume, petit cap au loin. */
const Beach = ({ r }: { r: R }) => (
  <G>
    <Path d="M210 86 Q240 70 262 76 Q285 80 300 72 V86Z" fill="#3E6E7E" opacity="0.7" />
    <Path d="M0 106 Q80 96 170 104 T300 100 V170 H0Z" fill="#E7C88E" opacity="0.55" />
    <Path d="M0 112 Q80 100 170 108 T300 104 V170 H0Z" fill={r('sand')} />
    <Path d="M0 112 Q80 100 170 108 T300 104" fill="none" stroke="#fff" strokeWidth="2.4" strokeOpacity="0.95" />
    <Path d="M0 117 Q80 106 170 113 T300 109" fill="none" stroke="#C9A367" strokeWidth="1" strokeOpacity="0.5" />
    {/* parasols */}
    {[[150, 104, '#E8553D'], [196, 102, '#F5B83D'], [238, 100, '#2E9AD0']].map(([x, y, c]) => (
      <G key={x as number}>
        <Rect x={(x as number) - 0.7} y={(y as number) - 12} width="1.4" height="13" fill="#5B4636" />
        <Path d={`M${(x as number) - 10} ${(y as number) - 11} Q${x} ${(y as number) - 22} ${(x as number) + 10} ${(y as number) - 11}Z`} fill={c as string} />
      </G>
    ))}
  </G>
);

/** Cap : falaise avec herbe, remparts blancs crénelés et phare (comme les caps du nord du Maroc). */
const Cape = ({ r }: { r: R }) => (
  <G>
    <Path d="M140 92 Q190 70 230 72 L300 66 V128 Q250 118 200 112 Q165 106 140 100Z" fill={r('cliff')} />
    <Path d="M140 92 Q190 70 230 72 L300 66 V72 L232 78 Q190 78 146 96Z" fill="#7FA05A" />
    {/* remparts et maisons blanches */}
    <Path d="M196 74 h80 v-12 h-4 v-3 h-4 v3 h-6 v-3 h-4 v3 h-6 v-3 h-4 v3 h-6 v-3 h-4 v3 h-6 v-3 h-4 v3 h-6 v-3 h-4 v3 h-6 v-3 h-4 v3 h-10 v12Z" fill="#F4EEE2" />
    <Rect x="206" y="56" width="10" height="10" fill="#EFE7D6" /><Rect x="226" y="52" width="14" height="12" fill="#F7F2E8" /><Rect x="252" y="55" width="10" height="9" fill="#EFE7D6" />
    <Rect x="282" y="40" width="7" height="30" fill="#FAFAFA" /><Path d="M280 40 h11 l-5.5 -7Z" fill="#D9534F" /><Rect x="283" y="44" width="5" height="3" fill="#FFD66B" />
    {/* rochers au pied, écume */}
    <Path d="M120 128 Q150 112 190 118 Q240 124 300 120 V140 Q240 136 190 132 Q150 130 120 134Z" fill={r('rock')} />
    <Path d="M120 128 Q150 112 190 118 Q240 124 300 120" fill="none" stroke="#fff" strokeWidth="1.6" strokeOpacity="0.75" />
  </G>
);

/** Port : quai, phare rouge et blanc, barques bleues de pêche, maisons blanches. */
const Port = () => (
  <G>
    <Path d="M0 76 h120 v10 H0Z" fill="#F3EEE6" />
    {[6, 22, 40, 58, 76, 96].map((x, i) => <Rect key={x} x={x} y={66 - (i % 3) * 3} width="14" height={10 + (i % 3) * 3} fill={i % 2 ? '#F7F3EC' : '#E9E2D4'} />)}
    <Rect x="255" y="44" width="10" height="42" fill="#fff" />
    {[50, 64, 78].map((y) => <Rect key={y} x="255" y={y} width="10" height="6" fill="#D9473E" />)}
    <Path d="M252 44 h16 l-8 -8Z" fill="#D9473E" />
    <Path d="M180 86 H300 V96 H176Z" fill="#B9B3A6" />
    <Boat x={40} y={122} c="#1F5FA8" />
    <Boat x={110} y={134} c="#2D8FD0" />
    <Boat x={190} y={118} c="#1F5FA8" />
  </G>
);
const Boat = ({ x, y, c }: { x: number; y: number; c: string }) => (
  <G>
    <Path d={`M${x} ${y} h46 l-7 9 h-32Z`} fill={c} />
    <Path d={`M${x} ${y} h46`} stroke="#fff" strokeWidth="2" />
    <Rect x={x + 21} y={y - 16} width="2" height="16" fill="#3B3B3B" />
    <Ellipse cx={x + 23} cy={y + 12} rx="26" ry="2" fill="#000" opacity="0.12" />
  </G>
);

/** Jetée en bois qui part vers le large. */
const Jetty = () => (
  <G>
    <Path d="M0 122 L190 98 L194 102 L0 134Z" fill="#9C7A55" />
    <Path d="M0 122 L190 98" stroke="#C4A27A" strokeWidth="1.5" />
    {[14, 50, 86, 122, 158].map((x) => <Rect key={x} x={x} y={120 - x * 0.12} width="4" height={20 - x * 0.06} fill="#6E5236" />)}
    <Rect x="186" y="86" width="2" height="12" fill="#3B3B3B" /><Rect x="183" y="84" width="8" height="3" fill="#E0463B" />
  </G>
);

/** Digue de gros blocs avec feu au bout. */
const Breakwater = () => (
  <G>
    <Path d="M0 116 Q100 102 220 96 L226 104 Q110 112 0 132Z" fill="#8E979F" />
    {[[10, 124], [36, 120], [62, 116], [90, 112], [118, 109], [146, 106], [174, 103], [200, 100]].map(([x, y]) => <Ellipse key={x} cx={x} cy={y} rx="12" ry="6" fill="#A9B1B8" />)}
    <Rect x="218" y="76" width="7" height="22" fill="#fff" /><Rect x="218" y="82" width="7" height="4" fill="#2E9E57" /><Path d="M216 76 h11 l-5.5 -6Z" fill="#2E9E57" />
  </G>
);

/** Coin de pêche : rochers sombres couverts de mousse, flaques qui reflètent le ciel. */
const Rocks = ({ r }: { r: R }) => (
  <G>
    <Path d="M0 120 Q40 108 80 116 Q120 124 160 114 Q210 104 300 118 V170 H0Z" fill={r('rock')} />
    <Path d="M0 120 Q40 108 80 116 Q120 124 160 114 Q210 104 300 118" fill="none" stroke="#fff" strokeWidth="1.8" strokeOpacity="0.8" />
    {[[30, 128, 18], [110, 132, 22], [200, 124, 26], [262, 130, 16]].map(([x, y, w]) => <Ellipse key={x} cx={x} cy={y} rx={w} ry="4" fill="#5E8C3A" opacity="0.85" />)}
    {[[70, 148, 22], [170, 152, 30], [250, 156, 18]].map(([x, y, w]) => <Ellipse key={x} cx={x} cy={y} rx={w} ry="4" fill="#9ED8F0" opacity="0.75" />)}
  </G>
);
