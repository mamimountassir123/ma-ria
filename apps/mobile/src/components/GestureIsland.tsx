import React from 'react';
import { View, type StyleProp, type ViewStyle } from 'react-native';
import { lockTabSwipe, usePageScrollLock } from '@/lib/swipeLock';

/**
 * Zone qui garde ses gestes : glisser dedans ne change pas d'onglet.
 * `lockPage` (cartes) : la page ne défile pas non plus tant que le doigt est sur la zone.
 */
export function GestureIsland({ children, style, lockPage = false }: { children: React.ReactNode; style?: StyleProp<ViewStyle>; lockPage?: boolean }) {
  const setPageLocked = usePageScrollLock();
  const down = () => { lockTabSwipe(); if (lockPage) setPageLocked(true); };
  const up = () => { if (lockPage) setPageLocked(false); };
  return (
    <View
      style={style}
      // Phase de capture : appelée avant les enfants (WebView, ScrollView) sans leur prendre le geste.
      onStartShouldSetResponderCapture={() => { down(); return false; }}
      onTouchStart={down}
      onTouchEnd={up}
      onTouchCancel={up}>
      {children}
    </View>
  );
}
