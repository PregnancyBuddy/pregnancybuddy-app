/** Vierkant vinkvakje van een taak: leeg met een grijze rand, of groenblauw met een vinkje. Enkel om te tonen. */
import { Check } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';

import { kleuren, zwangerKleuren } from '@/constants/theme';

export function Vinkje({ klaar, grootte = 22 }: { klaar: boolean; grootte?: number }) {
  return (
    <View
      // De knop eromheen zegt al of de taak klaar is, dus de schermlezer slaat dit over.
      accessible={false}
      importantForAccessibility="no-hide-descendants"
      style={[
        styles.vak,
        { width: grootte, height: grootte, borderRadius: Math.round(grootte / 3.5) },
        klaar && styles.klaar,
      ]}>
      {klaar ? <Check color={kleuren.kaart} size={grootte - 8} strokeWidth={3} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  vak: {
    borderWidth: 2,
    borderColor: kleuren.grijsLicht,
    backgroundColor: kleuren.kaart,
    alignItems: 'center',
    justifyContent: 'center',
  },
  klaar: {
    borderColor: zwangerKleuren.groenblauw,
    backgroundColor: zwangerKleuren.groenblauw,
  },
});
