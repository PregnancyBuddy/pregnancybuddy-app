/** Knop die eruitziet als vette paarse tekst, bv. "Wachtwoord vergeten?" of "Ik weet het nog niet" (tikdoel min. 44 px). */
import { Pressable, StyleSheet, type ViewStyle } from 'react-native';

import { kleuren, lettertypen } from '@/constants/theme';

import { Tekst } from './Tekst';

type TekstKnopProps = {
  titel: string;
  onPress: () => void;
  /** Links (standaard) of rechts uitlijnen. */
  uitlijning?: 'links' | 'rechts';
  grootte?: 14 | 15;
};

export function TekstKnop({ titel, onPress, uitlijning = 'links', grootte = 15 }: TekstKnopProps) {
  const uitlijnStijl: ViewStyle = { alignSelf: uitlijning === 'links' ? 'flex-start' : 'flex-end' };
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={titel} style={[styles.knop, uitlijnStijl]}>
      <Tekst style={[styles.tekst, { fontSize: grootte }]}>{titel}</Tekst>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  knop: {
    minHeight: 44,
    justifyContent: 'center',
  },
  tekst: {
    fontFamily: lettertypen.tekstVet,
    color: kleuren.paarsAccent,
  },
});
