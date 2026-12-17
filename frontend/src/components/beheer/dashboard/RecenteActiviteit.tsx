/** Lijst "Recente activiteit": wat er laatst gebeurde, met de datum. */
import { StyleSheet, View } from 'react-native';

import { AppText, Card } from '@/components/ui';
import { afstanden, zwangerKleuren } from '@/constants/theme';
import type { Activiteit } from '@/services/beheerder';
import { korteDatum } from '@/utils/datum';

export function RecenteActiviteit({ activiteit }: { activiteit: Activiteit[] }) {
  return (
    <Card style={styles.kaart}>
      <AppText variant="subtitle" role="heading">
        Recente activiteit
      </AppText>
      <View>
        {activiteit.length === 0 ? <AppText variant="caption">Nog geen activiteit.</AppText> : null}
        {activiteit.map((a, i) => (
          <View key={a.id} style={[styles.rij, i > 0 && styles.lijn]}>
            <AppText style={styles.tekst}>{a.tekst}</AppText>
            <AppText variant="caption">{korteDatum(a.datum, 'nl')}</AppText>
          </View>
        ))}
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  kaart: {
    gap: afstanden.sm,
  },
  rij: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: afstanden.lg,
    paddingVertical: afstanden.md,
  },
  lijn: {
    borderTopWidth: 1,
    borderTopColor: zwangerKleuren.randLicht,
  },
  tekst: {
    flex: 1,
    fontSize: 15,
  },
});
