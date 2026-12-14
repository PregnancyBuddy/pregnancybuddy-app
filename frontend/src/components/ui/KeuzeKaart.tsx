/** Keuzekaart met titel, uitleg en een rondje (radio): kies één kaart uit een groep. */
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { kleuren, lettertypen } from '@/constants/theme';

type KeuzeKaartProps = {
  titel: string;
  uitleg: string;
  gekozen: boolean;
  onPress: () => void;
};

export function KeuzeKaart({ titel, uitleg, gekozen, onPress }: KeuzeKaartProps) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="radio"
      accessibilityState={{ checked: gekozen }}
      style={[styles.kaart, gekozen && styles.kaartGekozen]}>
      <View style={styles.tekstBlok}>
        <Text style={styles.titel}>{titel}</Text>
        <Text style={styles.uitleg}>{uitleg}</Text>
      </View>
      <View style={[styles.rondje, gekozen && styles.rondjeGekozen]} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  kaart: {
    minHeight: 68,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 22,
    backgroundColor: kleuren.kaart,
    borderWidth: 1,
    borderColor: '#E6DDF3',
  },
  kaartGekozen: {
    borderWidth: 2,
    borderColor: kleuren.paarsDonker,
    // 1 px minder padding, zodat de inhoud niet verschuift door de dikkere rand.
    paddingHorizontal: 15,
    paddingVertical: 11,
  },
  tekstBlok: {
    flex: 1,
    gap: 2,
  },
  titel: {
    fontFamily: lettertypen.tekstVet,
    fontSize: 15,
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
