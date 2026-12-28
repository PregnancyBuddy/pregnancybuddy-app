/** Kaart als gegevens niet geladen zijn: zegt wat er misging, met een knop om het opnieuw te proberen. */
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { afstanden } from '@/constants/theme';
import type { AuthFout } from '@/services/auth';

import { AppText } from './AppText';
import { Button } from './Button';
import { Card } from './Card';

export function Laadfout({ fout, onOpnieuw }: { fout: AuthFout; onOpnieuw: () => void }) {
  const { t } = useTranslation();
  return (
    <Card style={styles.kaart}>
      {/* Een schermlezer leest de fout meteen voor. */}
      <View accessibilityRole="alert" accessibilityLiveRegion="polite">
        <AppText>{t(`authFout.${fout}`)}</AppText>
      </View>
      <Button title={t('algemeen.opnieuw')} variant="secondary" onPress={onOpnieuw} />
    </Card>
  );
}

const styles = StyleSheet.create({
  kaart: {
    gap: afstanden.md,
  },
});
