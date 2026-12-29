/** Titel van een dashboardkaart, met eventueel een grijze toelichting rechts. */
import { StyleSheet, Text, View } from 'react-native';

import { afstanden, kleuren, lettertypen } from '@/constants/theme';

export function KaartTitel({ titel, rechts }: { titel: string; rechts?: string }) {
  return (
    <View style={styles.rij}>
      <Text role="heading" style={styles.titel}>
        {titel}
      </Text>
      {rechts ? <Text style={styles.rechts}>{rechts}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  rij: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    gap: afstanden.md,
  },
  titel: {
    flexShrink: 1,
    fontFamily: lettertypen.tekstVet,
    fontSize: 16,
    lineHeight: 22,
    color: kleuren.aubergine,
  },
  rechts: {
    fontFamily: lettertypen.tekst,
    fontSize: 13,
    color: kleuren.tekstGrijs,
  },
});
