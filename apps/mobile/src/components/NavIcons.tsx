import React from 'react';
import Svg, { Circle, Path } from 'react-native-svg';
import type { TabId } from '@/lib/navTabs';

/**
 * Icônes de la barre flottante, dessinées en SVG (aucune dépendance) : contour quand l'onglet est
 * inactif, plein quand il est actif (comme les barres d'Instagram).
 */
export function NavIcon({ id, active, color, bg, size = 28 }: { id: TabId; active: boolean; color: string; bg: string; size?: number }) {
  const fill = active ? color : 'none';
  const p = { stroke: color, strokeWidth: 2, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      {id === 'home' ? (
        <>
          <Path {...p} fill={fill} d="M3.5 10.2 12 3.5l8.5 6.7V19.5a1.5 1.5 0 0 1-1.5 1.5h-4.5v-6h-5v6H5a1.5 1.5 0 0 1-1.5-1.5z" />
          {active ? <Path stroke={bg} strokeWidth={2} strokeLinecap="round" d="M9.5 21v-6h5v6" fill={bg} /> : null}
        </>
      ) : null}
      {id === 'map' ? (
        <>
          <Path {...p} fill={fill} d="M3 6.5 9 4l6 2.5L21 4v13.5L15 20l-6-2.5L3 20z" />
          <Path stroke={active ? bg : color} strokeWidth={2} d="M9 4v13.5M15 6.5V20" />
        </>
      ) : null}
      {id === 'fishing' ? (
        // Hameçon (anneau, tige, courbe et ardillon) ; plus épais et anneau plein quand l'onglet est actif.
        <>
          <Circle {...p} strokeWidth={active ? 2.6 : 2} fill={fill} cx={15} cy={3.8} r={1.8} />
          <Path {...p} strokeWidth={active ? 2.6 : 2} fill="none" d="M15 5.6v9.4a5 5 0 0 1-10 0v-2.5" />
          <Path {...p} strokeWidth={active ? 2.6 : 2} fill="none" d="M5 12.5l2.6 2.4" />
        </>
      ) : null}
      {id === 'community' ? (
        <>
          <Circle {...p} fill={fill} cx={9} cy={8} r={3.3} />
          <Path {...p} fill={fill} d="M2.8 20c0-3.4 2.8-6 6.2-6s6.2 2.6 6.2 6z" />
          <Circle {...p} fill={fill} cx={17.2} cy={9} r={2.6} />
          <Path {...p} fill="none" d="M16.6 14.2c2.7.3 4.6 2.6 4.6 5.8" />
        </>
      ) : null}
      {id === 'profile' ? (
        <>
          <Circle {...p} fill={fill} cx={12} cy={12} r={9.3} />
          <Circle stroke={active ? bg : color} strokeWidth={2} fill={active ? bg : 'none'} cx={12} cy={10} r={3.2} />
          <Path stroke={active ? bg : color} strokeWidth={2} strokeLinecap="round" fill="none" d="M6.4 18.3c1.4-2.1 3.4-3.3 5.6-3.3s4.2 1.2 5.6 3.3" />
        </>
      ) : null}
    </Svg>
  );
}
