import React from 'react';
import { ImageBackground, View, type StyleProp, type ViewStyle } from 'react-native';
import { speciesImage } from '@/lib/speciesImages';
import { Card } from './ui';
import { R, S } from '@/lib/theme';

/** Couleurs du texte posé sur la photo (voile sombre, lisible en mode clair comme sombre). */
export const ON_PHOTO = { text: '#FFFFFF', muted: 'rgba(255,255,255,0.82)', cellOff: 'rgba(255,255,255,0.16)' };

/**
 * Carte avec la photo du poisson en fond (photos livrées avec l'app : marche hors ligne), sous un
 * voile sombre pour que le texte reste lisible. Sans photo connue : carte normale.
 * `hasPhoto` dit à l'appelant s'il doit utiliser les couleurs ON_PHOTO.
 */
export function FishBgCard({ speciesId, children, style }: { speciesId: string | null | undefined; children: React.ReactNode; style?: StyleProp<ViewStyle> }) {
  const src = speciesId ? speciesImage(speciesId) : null;
  if (!src) return <Card style={style}>{children}</Card>;
  return (
    <ImageBackground source={src} resizeMode="cover" accessibilityIgnoresInvertColors
      style={[{ borderRadius: R.md, overflow: 'hidden', marginBottom: S.md }, style]} imageStyle={{ borderRadius: R.md }}>
      <View style={{ backgroundColor: 'rgba(6,18,32,0.66)', padding: S.lg }}>{children}</View>
    </ImageBackground>
  );
}

export const hasFishPhoto = (speciesId: string | null | undefined) => !!(speciesId && speciesImage(speciesId));
