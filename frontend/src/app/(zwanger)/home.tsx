/** Tijdelijke Home van de zwangere vrouw (het echte V02 komt in functie 2), met een knop om af te melden. */
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { AppText, Button, GradientHeader, Screen } from '@/components/ui';
import { useAuth } from '@/hooks/useAuth';

export default function HomeScherm() {
  const { t } = useTranslation();
  const { voornaam, meldAf } = useAuth();

  /** Token wissen en naar welkom, zonder terug naar Home. */
  async function afmelden() {
    await meldAf();
    router.replace('/welkom');
  }

  return (
    <Screen
      header={
        <GradientHeader title={t('tijdelijk.home')} subtitle={voornaam ? t('tijdelijk.hallo', { voornaam }) : undefined} />
      }>
      <AppText variant="caption">{t('algemeen.binnenkort')}</AppText>
      <Button title={t('algemeen.afmelden')} variant="secondary" onPress={afmelden} />
    </Screen>
  );
}
