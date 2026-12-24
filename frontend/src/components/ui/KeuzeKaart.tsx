/** Keuzekaart met een rondje (radio) links, een titel en optioneel een uitleg: kies één kaart uit een groep. */
import { Pressable, StyleSheet, View } from 'react-native';

import { kleuren, lettertypen } from '@/constants/theme';

import { Tekst } from './Tekst';

type KeuzeKaartProps = {
  titel: string;
  /** Grijze uitleg onder de titel (bv. bij de rol op A02); weglaten voor een korte keuze (V01). */
  uitleg?: string;
  gekozen: boolean;
  onPress: () => void;
};

export function KeuzeKaart({ titel, uitleg, gekozen, onPress }: KeuzeKaartProps) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="radio"
      accessibilityState={{ checked: gekozen }}
      accessibilityLabel={uitleg ? `${titel}. ${uitleg}` : titel}
      style={[
        styles.kaart,
        uitleg ? styles.kaartHoog : null,
        gekozen && styles.kaartGekozen,
        // 1 px minder padding bij de dikkere rand, zodat de inhoud niet verschuift.
        gekozen && { paddingHorizontal: (uitleg ? 16 : 18) - 1 },
      ]}>
      <View style={[styles.rondje, gekozen && styles.rondjeGekozen]} />
      <View style={styles.tekstBlok}>
        <Tekst style={styles.titel}>{titel}</Tekst>
        {uitleg ? <Tekst style={styles.uitleg}>{uitleg}</Tekst> : null}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  kaart: {
    minHeight: 60,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderRadius: 20,
    backgroundColor: kleuren.kaart,
    borderWidth: 1,
    borderColor: '#E6DDF3',
  },
  kaartHoog: {
    minHeight: 68,
    paddingHorizontal: 16,
    borderRadius: 22,
  },
  kaartGekozen: {
    borderWidth: 2,
    borderColor: kleuren.paarsDonker,
    paddingVertical: 11,
  },
  tekstBlok: {
    flex: 1,
    gap: 2,
  },
  titel: {
    fontFamily: lettertypen.tekstVet,
    fontSize: 16,
    color: kleuren.aubergine,
  },
  uitleg: {
    fontFamily: lettertypen.tekst,
    fontSize: 13,
    color: kleuren.tekstGrijs,
  },
  rondje: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    borderColor: kleuren.grijsLicht,
  },
  rondjeGekozen: {
    borderWidth: 7,
    borderColor: kleuren.paarsDonker,
  },
});
