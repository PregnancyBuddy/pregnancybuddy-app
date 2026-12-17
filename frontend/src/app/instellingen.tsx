/** Instellingen (V16): tijdelijk, komt in functie 5. Nu al met Agenda koppelen (V08) en de knop Afmelden. */
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { PlaceholderScherm } from '@/components/placeholder-scherm';
import { Button } from '@/components/ui';
import { useAuth } from '@/hooks/useAuth';

export default function InstellingenScherm() {
  const { t } = useTranslation();
  const { meldAf } = useAuth();

  /** Token wissen en naar welkom. Eerst alle schermen sluiten, zodat terug niet meer naar Home gaat. */
  async function afmelden() {
    await meldAf();
    if (router.canDismiss()) router.dismissAll();
    router.replace('/welkom');
  }

  return (
    <PlaceholderScherm titel={t('home.pagina.instellingen')} uitleg={t('home.komtIn', { functie: 5 })} terug="/home">
      {/* In V16 staat "Agenda koppelen" in de lijst; tot functie 5 is dit een knop. */}
      <Button title={t('agenda.titel')} variant="light" onPress={() => router.push('/agenda')} />
      <Button title={t('algemeen.afmelden')} variant="secondary" onPress={afmelden} />
    </PlaceholderScherm>
  );
}
