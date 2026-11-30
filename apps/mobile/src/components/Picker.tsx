import React from 'react';
import { View } from 'react-native';
import { Chip, ChipRow, Muted } from './ui';

/** Lightweight single-choice picker built with chips (works identically on Android, iOS, Web). */
export function Picker<T extends string | null>({ label, value, options, onChange }: {
  label: string; value: T; options: { value: T; label: string }[]; onChange: (v: T) => void;
}) {
  return (
    <View style={{ marginBottom: 10 }}>
      <Muted style={{ fontWeight: '600' }}>{label}</Muted>
      <ChipRow>{options.map((o) => <Chip key={String(o.value)} label={o.label} active={o.value === value} onPress={() => onChange(o.value)} />)}</ChipRow>
    </View>
  );
}
