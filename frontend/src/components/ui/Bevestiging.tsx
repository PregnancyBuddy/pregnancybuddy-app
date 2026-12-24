/** Groenblauw kadertje met een vinkje en een korte bevestiging, bv. "Afspraak opgeslagen." */
import { Check } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';

import { kleuren, lettertypen, zwangerKleuren } from '@/constants/theme';

import { Tekst } from './Tekst';

export function Bevestiging({ tekst }: { tekst: string }) {
  return (
    // Een schermlezer leest de bevestiging meteen voor.
    <View style={styles.kader} accessibilityLiveRegion="polite" accessibilityRole="alert">
      <View style={styles.bol}>
        <Check color={kleuren.kaart} size={15} strokeWidth={3} />
      </View>
      <Tekst style={styles.tekst}>{tekst}</Tekst>
    </View>
  );
}

const styles = StyleSheet.create({
  kader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 20,
    backgroundColor: zwangerKleuren.groenblauwLicht,
  },
  bol: {
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: zwangerKleuren.groenblauw,
  },
  tekst: {
    flex: 1,
    fontFamily: lettertypen.tekstHalfvet,
    fontSize: 14,
    lineHeight: 20,
    color: zwangerKleuren.groenblauwDonker,
  },
});
