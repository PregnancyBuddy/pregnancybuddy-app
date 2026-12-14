/** Tijdelijk scherm dat alleen een titel toont, tot het echte scherm gebouwd wordt. */
import { StyleSheet, Text, View } from 'react-native';

import { kleuren, lettertypen } from '@/constants/theme';

type PlaceholderSchermProps = {
  titel: string;
};

export function PlaceholderScherm({ titel }: PlaceholderSchermProps) {
  return (
    <View style={styles.scherm}>
      <Text style={styles.titel}>{titel}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  scherm: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: kleuren.achtergrond,
  },
  titel: {
    fontFamily: lettertypen.tekstVet,
    fontSize: 28,
    color: kleuren.aubergine,
  },
});
