/** Rij chips waarvan er altijd precies één gekozen is, bv. Alles / Open / Aanvaard. */
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { afronding, afstanden, kleuren, knopHoogte, lettertypen, zwangerKleuren } from '@/constants/theme';

type FilterChipsProps<Waarde extends string> = {
  /** Waarvoor je kiest, voor de schermlezer (bv. "Filter op status"). */
  label: string;
  opties: readonly { waarde: Waarde; titel: string }[];
  gekozen: Waarde;
  onKies: (waarde: Waarde) => void;
};

export function FilterChips<Waarde extends string>({ label, opties, gekozen, onKies }: FilterChipsProps<Waarde>) {
  return (
    <View role="radiogroup" aria-label={label} style={styles.rij}>
      {opties.map(({ waarde, titel }) => {
        const actief = waarde === gekozen;
        return (
          <Pressable
            key={waarde}
            role="radio"
            accessibilityLabel={titel}
            aria-checked={actief}
            onPress={() => onKies(waarde)}
            style={({ pressed }) => [styles.chip, actief && styles.chipActief, pressed && styles.ingedrukt]}>
            <Text style={[styles.tekst, actief && styles.tekstActief]}>{titel}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  rij: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: afstanden.sm,
  },
  chip: {
    minHeight: knopHoogte,
    justifyContent: 'center',
    paddingHorizontal: afstanden.lg,
    borderRadius: afronding.pil,
    borderWidth: 1,
    borderColor: zwangerKleuren.randLicht,
    backgroundColor: kleuren.kaart,
  },
  chipActief: {
    borderColor: kleuren.paarsDonker,
    backgroundColor: kleuren.paarsDonker,
  },
  ingedrukt: {
    opacity: 0.8,
  },
  tekst: {
    fontFamily: lettertypen.tekstHalfvet,
    fontSize: 14,
    color: kleuren.tekstGrijs,
  },
  tekstActief: {
    color: kleuren.kaart,
  },
});
