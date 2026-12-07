import React from 'react';
import Svg, { Circle, Ellipse, G, Path, Rect } from 'react-native-svg';

/** Icônes illustrées des appâts (dessinées en SVG, sans dépendance), dans un rond clair. */
import type { BaitIconId } from '@bhar/core';

const BG: Record<string, string> = { natural: '#E3F4FB', live: '#FDECEC', artificial: '#FFF3DC' };

export function BaitIcon({ id, kind, size = 72 }: { id: BaitIconId; kind: 'natural' | 'live' | 'artificial'; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      <Circle cx={50} cy={50} r={48} fill={BG[kind]} />
      <G>{DRAW[id]?.() ?? DRAW.sardine()}</G>
    </Svg>
  );
}

const fish = (body: string, back: string, belly = '#EEF4F8', stripes = false) => (
  <>
    <Path d="M78 50 L94 38 L91 50 L94 62Z" fill={back} />
    <Ellipse cx={50} cy={50} rx={32} ry={12} fill={body} />
    <Path d="M18 50 Q50 34 82 50 Q50 44 18 50Z" fill={back} />
    <Path d="M20 52 Q50 64 80 52 Q50 58 20 52Z" fill={belly} />
    {stripes ? [36, 46, 56, 66].map((x) => <Path key={x} d={`M${x} 40 Q${x + 4} 44 ${x} 48`} stroke="#22476B" strokeWidth={2.4} fill="none" />) : null}
    <Circle cx={28} cy={48} r={3.4} fill="#fff" /><Circle cx={28} cy={48} r={1.8} fill="#111" />
  </>
);

const DRAW: Record<BaitIconId, () => React.ReactElement> = {
  sardine: () => fish('#9FB7C9', '#3D6E92'),
  anchovy: () => fish('#BCC9D3', '#5A7C94', '#F3F6F8'),
  mackerel: () => fish('#7FA6B8', '#2A6B6A', '#EEF4F8', true),
  squid: () => (
    <>
      <Path d="M50 10 L66 30 L60 62 L40 62 L34 30Z" fill="#F2B5A8" />
      <Path d="M50 10 L62 24 L38 24Z" fill="#E8907F" />
      {[40, 45, 50, 55, 60].map((x, i) => <Path key={x} d={`M${x} 60 Q${x + (i % 2 ? 4 : -4)} 76 ${x} 90`} stroke="#E8907F" strokeWidth={3.5} fill="none" strokeLinecap="round" />)}
      <Circle cx={44} cy={52} r={3.5} fill="#fff" /><Circle cx={56} cy={52} r={3.5} fill="#fff" />
      <Circle cx={44} cy={52} r={1.8} fill="#111" /><Circle cx={56} cy={52} r={1.8} fill="#111" />
    </>
  ),
  cuttlefish: () => (
    <>
      <Ellipse cx={50} cy={46} rx={22} ry={30} fill="#C9A77E" />
      <Ellipse cx={50} cy={46} rx={22} ry={30} fill="none" stroke="#E7D2B5" strokeWidth={4} />
      {[0, 1, 2, 3].map((i) => <Path key={i} d={`M42 ${30 + i * 9} Q50 ${27 + i * 9} 58 ${30 + i * 9}`} stroke="#8F6E4A" strokeWidth={2.2} fill="none" />)}
      {[42, 48, 54, 60].map((x) => <Path key={x} d={`M${x - 2} 74 Q${x} 84 ${x - 4} 92`} stroke="#B08B62" strokeWidth={3.5} fill="none" strokeLinecap="round" />)}
    </>
  ),
  octopus: () => (
    <>
      <Ellipse cx={50} cy={36} rx={20} ry={20} fill="#E36E8C" />
      {[26, 36, 46, 56, 66, 74].map((x, i) => <Path key={x} d={`M${Math.min(Math.max(x, 32), 68)} 50 Q${x + (i % 2 ? 6 : -6)} 70 ${x} 86`} stroke="#E36E8C" strokeWidth={6} fill="none" strokeLinecap="round" />)}
      <Circle cx={43} cy={36} r={4} fill="#fff" /><Circle cx={57} cy={36} r={4} fill="#fff" />
      <Circle cx={43} cy={36} r={2} fill="#111" /><Circle cx={57} cy={36} r={2} fill="#111" />
    </>
  ),
  shrimp: () => (
    <>
      <Path d="M70 30 Q86 50 70 72 Q52 86 34 72 L42 64 Q56 72 64 62 Q72 50 62 38Z" fill="#F59A6B" />
      {[0, 1, 2, 3].map((i) => <Path key={i} d={`M${66 - i * 2} ${40 + i * 8} L${76 - i * 2} ${42 + i * 8}`} stroke="#E0784A" strokeWidth={2} />)}
      <Path d="M34 72 L18 66 L22 80Z" fill="#F59A6B" />
      <Path d="M66 32 Q56 14 30 16 M64 34 Q48 22 26 28" stroke="#E0784A" strokeWidth={2} fill="none" />
      <Circle cx={68} cy={36} r={2.6} fill="#111" />
    </>
  ),
  crab: () => (
    <>
      <Ellipse cx={50} cy={56} rx={24} ry={16} fill="#E2553F" />
      {[0, 1, 2].map((i) => <Path key={'l' + i} d={`M28 ${56 + i * 6} L14 ${62 + i * 8}`} stroke="#C8402C" strokeWidth={4} strokeLinecap="round" />)}
      {[0, 1, 2].map((i) => <Path key={'r' + i} d={`M72 ${56 + i * 6} L86 ${62 + i * 8}`} stroke="#C8402C" strokeWidth={4} strokeLinecap="round" />)}
      <Path d="M34 46 L24 28" stroke="#C8402C" strokeWidth={4} /><Circle cx={22} cy={24} r={7} fill="#E2553F" />
      <Path d="M66 46 L76 28" stroke="#C8402C" strokeWidth={4} /><Circle cx={78} cy={24} r={7} fill="#E2553F" />
      <Circle cx={44} cy={44} r={3} fill="#fff" /><Circle cx={56} cy={44} r={3} fill="#fff" />
      <Circle cx={44} cy={44} r={1.5} fill="#111" /><Circle cx={56} cy={44} r={1.5} fill="#111" />
    </>
  ),
  hermit: () => (
    <>
      <Path d="M48 20 Q80 22 80 52 Q80 76 52 76 Q34 76 34 58 Q34 44 48 44 Q60 44 60 56" fill="#E9C99A" stroke="#B9935E" strokeWidth={3} />
      <Path d="M36 60 L22 56 M36 66 L20 70 M40 72 L28 82" stroke="#E2553F" strokeWidth={4} strokeLinecap="round" />
      <Circle cx={24} cy={46} r={7} fill="#E2553F" />
    </>
  ),
  worm: () => <Path d="M14 62 Q26 40 38 58 T62 56 T86 40" stroke="#C97B63" strokeWidth={9} fill="none" strokeLinecap="round" />,
  worm_red: () => (
    <>
      <Path d="M14 62 Q26 40 38 58 T62 56 T86 40" stroke="#B3343F" strokeWidth={9} fill="none" strokeLinecap="round" />
      <Path d="M14 62 Q26 40 38 58 T62 56 T86 40" stroke="#E36E78" strokeWidth={2} fill="none" strokeDasharray="2 5" />
    </>
  ),
  mussel: () => (
    <>
      <Path d="M30 78 Q20 40 56 18 Q76 12 76 30 Q72 64 30 78Z" fill="#253A5E" />
      <Path d="M34 72 Q30 44 58 24" stroke="#4C6A9A" strokeWidth={3} fill="none" />
      <Path d="M30 78 Q48 70 60 56" stroke="#7FA0CF" strokeWidth={2} fill="none" />
    </>
  ),
  razor: () => (
    <>
      <Rect x={14} y={40} width={72} height={18} rx={9} fill="#D9C39A" transform="rotate(-18 50 49)" />
      <Rect x={14} y={40} width={72} height={18} rx={9} fill="none" stroke="#A88E5E" strokeWidth={2.5} transform="rotate(-18 50 49)" />
      <Path d="M18 60 Q12 70 20 76" stroke="#F2D8C7" strokeWidth={6} fill="none" strokeLinecap="round" />
    </>
  ),
  limpet: () => (
    <>
      <Path d="M16 66 Q50 10 84 66Z" fill="#B8A58C" />
      {[30, 40, 50, 60, 70].map((x) => <Path key={x} d={`M50 26 L${x} 66`} stroke="#8C7860" strokeWidth={2} />)}
      <Ellipse cx={50} cy={67} rx={34} ry={6} fill="#8C7860" />
    </>
  ),
  cockle: () => (
    <>
      <Path d="M18 60 Q18 22 50 20 Q82 22 82 60 Q66 76 50 76 Q34 76 18 60Z" fill="#E8D3B0" />
      {[26, 36, 46, 54, 64, 74].map((x) => <Path key={x} d={`M50 22 Q${x} 48 ${x} 72`} stroke="#B99A6A" strokeWidth={2} fill="none" />)}
    </>
  ),
  bread: () => (
    <>
      <Path d="M18 56 Q18 30 50 30 Q82 30 82 56 L82 70 Q50 76 18 70Z" fill="#E3A857" />
      <Path d="M24 56 Q50 48 76 56" stroke="#C6853A" strokeWidth={3} fill="none" />
      <Ellipse cx={50} cy={44} rx={22} ry={6} fill="#F2C987" />
    </>
  ),
  softlure: () => (
    <>
      <Path d="M20 50 Q36 36 62 44 Q72 48 76 44 L90 36 L84 52 L90 66 L76 58 Q72 54 62 58 Q36 66 20 50Z" fill="#7CC36A" />
      <Path d="M20 50 Q36 44 62 48" stroke="#4E9440" strokeWidth={2} fill="none" />
      <Path d="M28 50 L28 30 Q28 22 36 24" stroke="#6E7A85" strokeWidth={3} fill="none" />
      <Circle cx={26} cy={48} r={2.5} fill="#111" />
    </>
  ),
  minnow: () => (
    <>
      <Path d="M16 50 L26 44 L28 56Z" fill="#9AA6B2" />
      <Path d="M24 50 Q40 34 70 42 Q84 46 84 50 Q84 54 70 58 Q40 66 24 50Z" fill="#3E7CB1" />
      <Path d="M24 50 Q40 58 70 56 Q84 54 84 50" fill="#EAF2F8" />
      <Circle cx={74} cy={48} r={3.5} fill="#FFD24A" /><Circle cx={74} cy={48} r={1.6} fill="#111" />
      <Path d="M40 62 L38 74 M36 72 L40 76 L44 72 M62 60 L62 72 M58 70 L62 74 L66 70" stroke="#6E7A85" strokeWidth={2.4} fill="none" />
    </>
  ),
  jig: () => (
    <>
      <Path d="M30 30 Q50 22 72 34 Q78 50 70 70 Q50 80 30 66 Q24 48 30 30Z" fill="#C0C8D2" />
      <Path d="M30 30 Q50 22 72 34 Q60 50 30 66 Q24 48 30 30Z" fill="#E8457A" />
      <Path d="M72 34 L84 20 M84 20 Q90 26 84 30" stroke="#6E7A85" strokeWidth={3} fill="none" />
      <Circle cx={40} cy={38} r={3} fill="#111" />
    </>
  ),
  algae: () => (
    <>
      {[30, 44, 58, 70].map((x, i) => <Path key={x} d={`M${x} 88 Q${x - 10} 64 ${x + 2} 46 Q${x + 12} 30 ${x + (i % 2 ? -4 : 6)} 14`} stroke={i % 2 ? '#3E9B4F' : '#5CC06B'} strokeWidth={7} fill="none" strokeLinecap="round" />)}
      <Ellipse cx={50} cy={88} rx={30} ry={5} fill="#8C7860" />
    </>
  ),
  paste: () => (
    <>
      <Circle cx={50} cy={54} r={26} fill="#C99A86" />
      <Circle cx={42} cy={46} r={8} fill="#D9B2A1" />
      {[[40, 62], [58, 44], [60, 64], [48, 54]].map(([x, y]) => <Circle key={`${x}${y}`} cx={x} cy={y} r={2.2} fill="#9E6F5C" />)}
      <Path d="M50 28 L50 12 Q50 6 56 8" stroke="#6E7A85" strokeWidth={3} fill="none" />
    </>
  ),
  egi: () => (
    <>
      <Path d="M22 46 Q44 32 74 44 L80 50 L74 56 Q44 68 22 54Z" fill="#F28A2E" />
      <Path d="M30 50 Q50 44 72 50" stroke="#FFD8A8" strokeWidth={3} fill="none" />
      <Path d="M22 46 L12 40 M22 54 L12 60" stroke="#D96B12" strokeWidth={3} strokeLinecap="round" />
      {[-12, -6, 0, 6, 12].map((d) => <Path key={d} d={`M82 50 L92 ${50 + d}`} stroke="#6E7A85" strokeWidth={2} />)}
      <Circle cx={70} cy={48} r={2.5} fill="#111" />
    </>
  ),
};
