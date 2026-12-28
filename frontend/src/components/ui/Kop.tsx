/** Titel van een deel van een scherm, bv. "Jouw rechten". */
import { StyleSheet } from 'react-native';

import { kleuren, lettertypen } from '@/constants/theme';

import { Tekst } from './Tekst';

export function Kop({ children }: { children: string }) {
  return (
    <Tekst style={styles.kop} accessibilityRole="header" maxFontSizeMultiplier={1.6}>
      {children}
    </Tekst>
  );
}

const styles = StyleSheet.create({
  kop: {
    fontFamily: lettertypen.tekstVet,
    fontSize: 17,
    color: kleuren.aubergine,
  },
});
