/** Pilvormige keuzeknop, bv. de filters in de checklist (V05) of de soort afspraak (V23). */
import { Pressable, StyleSheet } from 'react-native';

import { kleuren, knopHoogte, lettertypen } from '@/constants/theme';

import { Tekst } from './Tekst';

type KeuzechipProps = {
  label: string;
  gekozen: boolean;
  onPress: () => void;
  /** Kleur als hij gekozen is: paars (standaard) of donkerpaars. */
  kleur?: 'paars' | 'donker';
};

export function Keuzechip({ label, gekozen, onPress, kleur = 'paars' }: KeuzechipProps) {
  const achtergrond = kleur === 'donker' ? kleuren.paarsDonker : kleuren.paarsAccent;

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected: gekozen }}
      style={[styles.chip, gekozen && { backgroundColor: achtergrond, borderColor: achtergrond }]}>
      <Tekst style={[styles.tekst, gekozen && styles.tekstGekozen]}>{label}</Tekst>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: {
    minHeight: knopHoogte,
    // Nooit breder dan het scherm: lange tekst gaat naar een tweede regel.
    maxWidth: '100%',
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#D6CCE6',
    backgroundColor: kleuren.kaart,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tekst: {
    maxWidth: '100%',
    textAlign: 'center',
    fontFamily: lettertypen.tekstHalfvet,
    fontSize: 13,
    color: kleuren.aubergine,
  },
  tekstGekozen: {
    color: kleuren.kaart,
  },
});
