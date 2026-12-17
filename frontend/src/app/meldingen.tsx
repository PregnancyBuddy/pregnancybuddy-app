/** Meldingen (V09): tijdelijk, komt in functie 5. */
import { useTranslation } from 'react-i18next';

import { PlaceholderScherm } from '@/components/placeholder-scherm';

export default function MeldingenScherm() {
  const { t } = useTranslation();
  return <PlaceholderScherm titel={t('home.pagina.meldingen')} uitleg={t('home.komtIn', { functie: 5 })} terug="/home" />;
}
