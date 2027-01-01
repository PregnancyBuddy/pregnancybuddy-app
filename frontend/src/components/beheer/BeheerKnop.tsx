/** Knop van het beheer: rechthoekig met afgeronde hoeken, zoals in het prototype. */
import type { LucideIcon } from 'lucide-react-native';
import { Pressable, StyleSheet, Text } from 'react-native';

import { badgeKleuren, kleuren, knopHoogte, lettertypen, zwangerKleuren } from '@/constants/theme';

export type BeheerKnopVariant = 'primair' | 'rand' | 'gevaar' | 'randGevaar';

type BeheerKnopProps = {
  titel: string;
  onPress: () => void;
  variant?: BeheerKnopVariant;
  icoon?: LucideIcon;
  disabled?: boolean;
  /** Voorleestekst als die meer moet zeggen dan de titel, bv. met de naam van de buddy. */
  accessibilityLabel?: string;
};

const TEKST: Record<BeheerKnopVariant, string> = {
  primair: kleuren.kaart,
  rand: kleuren.paarsAccent,
  gevaar: kleuren.kaart,
  randGevaar: badgeKleuren.rood.tekst,
};

export function BeheerKnop({ titel, onPress, variant = 'primair', icoon: Icoon, disabled = false, accessibilityLabel }: BeheerKnopProps) {
  return (
    <Pressable
      role="button"
      onPress={onPress}
      disabled={disabled}
      accessibilityLabel={accessibilityLabel ?? titel}
      accessibilityState={{ disabled }}
      style={({ pressed }) => [styles.knop, styles[variant], pressed && styles.ingedrukt, disabled && styles.uit]}>
      {Icoon ? <Icoon size={16} color={TEKST[variant]} /> : null}
      <Text style={[styles.tekst, { color: TEKST[variant] }]}>{titel}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  knop: {
    minHeight: knopHoogte,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 16,
    borderRadius: 10,
    borderWidth: 1,
  },
  primair: {
    backgroundColor: kleuren.paarsAccent,
    borderColor: kleuren.paarsAccent,
  },
  rand: {
    backgroundColor: kleuren.kaart,
    borderColor: zwangerKleuren.randLicht,
  },
  gevaar: {
    backgroundColor: badgeKleuren.rood.tekst,
    borderColor: badgeKleuren.rood.tekst,
  },
  randGevaar: {
    backgroundColor: kleuren.kaart,
    borderColor: '#F2C7C1',
  },
  ingedrukt: {
    opacity: 0.8,
  },
  uit: {
    opacity: 0.4,
  },
  tekst: {
    fontFamily: lettertypen.tekstVet,
    fontSize: 14,
  },
});
