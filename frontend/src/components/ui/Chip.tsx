/** Pilvormige keuzeknop voor één keuze (radio) of meerdere keuzes (checkbox). */
import { Pressable, StyleSheet, Text } from 'react-native';

import { afronding, kleuren, knopHoogte, lettertypen } from '@/constants/theme';

type ChipProps = {
  label: string;
  gekozen: boolean;
  onPress: () => void;
  soort?: 'radio' | 'checkbox';
  klein?: boolean;
};

export function Chip({ label, gekozen, onPress, soort = 'checkbox', klein = false }: ChipProps) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole={soort}
      accessibilityState={{ checked: gekozen }}
      hitSlop={klein ? 6 : 0}
      style={({ pressed }) => [
        styles.chip,
        klein && styles.klein,
        gekozen ? styles.aan : styles.uit,
        pressed && styles.ingedrukt,
      ]}>
      <Text style={[styles.tekst, klein && styles.tekstKlein, { color: gekozen ? kleuren.kaart : kleuren.aubergine }]}>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: {
    minHeight: knopHoogte,
    paddingHorizontal: 18,
    borderRadius: afronding.pil,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
  },
  klein: {
    minHeight: 36,
    paddingHorizontal: 14,
  },
  aan: {
    // Donker aubergine zoals in het prototype (buddy-01d en 01e), dezelfde tint als de hoofdknop.
    backgroundColor: kleuren.paarsDonker,
    borderColor: kleuren.paarsDonker,
  },
  uit: {
    backgroundColor: kleuren.kaart,
    borderColor: '#E6DDF3',
  },
  ingedrukt: {
    opacity: 0.8,
  },
  tekst: {
    fontFamily: lettertypen.tekstVet,
    fontSize: 15,
  },
  tekstKlein: {
    fontSize: 14,
  },
});