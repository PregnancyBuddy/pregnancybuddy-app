/** Balk met een paar keuzes naast elkaar, waarvan er één gekozen is (taal, tekstgrootte, Lopend/Afgelopen). */
import { Pressable, StyleSheet, View } from 'react-native';

import { kleuren, lettertypen } from '@/constants/theme';

import { Tekst, useGroteTekst } from './Tekst';

type SegmentProps<T extends string> = {
  keuzes: readonly { waarde: T; label: string }[];
  gekozen: T;
  onKies: (waarde: T) => void;
  /** Voor de schermlezer: waarover gaat de keuze? */
  label: string;
};

export function Segment<T extends string>({ keuzes, gekozen, onKies, label }: SegmentProps<T>) {
  // Bij grote tekst passen drie keuzes niet naast elkaar.
  const groot = useGroteTekst();
  return (
    <View style={[styles.balk, groot && styles.onderElkaar]} accessibilityLabel={label}>
      {keuzes.map((k) => {
        const aan = k.waarde === gekozen;
        return (
          <Pressable
            key={k.waarde}
            onPress={() => onKies(k.waarde)}
            accessibilityRole="button"
            accessibilityState={{ selected: aan }}
            style={[styles.keuze, groot && styles.volleBreedte, aan && styles.gekozen]}>
            <Tekst style={[styles.tekst, aan && styles.tekstGekozen]}>{k.label}</Tekst>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  balk: {
    flexDirection: 'row',
    gap: 4,
    padding: 4,
    borderRadius: 14,
    backgroundColor: '#F7E3EC',
  },
  onderElkaar: {
    flexDirection: 'column',
  },
  keuze: {
    flex: 1,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 10,
  },
  volleBreedte: {
    flex: 0,
    flexBasis: 'auto',
  },
  gekozen: {
    backgroundColor: kleuren.kaart,
  },
  tekst: {
    textAlign: 'center',
    fontFamily: lettertypen.tekstVet,
    fontSize: 14,
    color: kleuren.tekstGrijs,
  },
  tekstGekozen: {
    color: kleuren.aubergine,
  },
});
