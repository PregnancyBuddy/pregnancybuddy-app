/** Mijn afspraken (V23): tijdelijk, komt in functie 3. */
import { useTranslation } from 'react-i18next';

import { PlaceholderScherm } from '@/components/placeholder-scherm';

export default function AfsprakenScherm() {
  const { t } = useTranslation();
  return <PlaceholderScherm titel={t('home.pagina.afspraken')} uitleg={t('home.komtIn', { functie: 3 })} terug="/home" />;
}
