/** Rondje met de eerste letter van een naam, of een hartje als we de naam niet kennen. */
import { Heart } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';

import { Tekst } from '@/components/ui';
import { kleuren, lettertypen, zwangerKleuren } from '@/constants/theme';

const KLEUREN = {
  groen: { achtergrond: zwangerKleuren.groenblauwLicht, letter: zwangerKleuren.groenblauwTekst },
  lila: { achtergrond: kleuren.lilaLicht, letter: kleuren.paarsAccent },
  roze: { achtergrond: kleuren.rozeLicht, letter: '#8E2457' },
} as const;

export function Avatar({ naam, kleur = 'groen', grootte = 40 }: { naam?: string; kleur?: keyof typeof KLEUREN; grootte?: number }) {
  const k = KLEUREN[kleur];
  return (
    <View
      style={[styles.rondje, { width: grootte, height: grootte, borderRadius: grootte / 2, backgroundColor: k.achtergrond }]}
      accessible={false}
      importantForAccessibility="no-hide-descendants">
      {naam ? (
        <Tekst style={[styles.letter, { color: k.letter }]} maxFontSizeMultiplier={1.3}>
          {naam[0].toUpperCase()}
        </Tekst>
      ) : (
        <Heart color={k.letter} size={grootte * 0.45} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  rondje: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  letter: {
    fontFamily: lettertypen.tekstExtraVet,
    fontSize: 16,
  },
});
