/** Alarmsignalen (V07): tijdelijk, komt in functie 3. */
import { useTranslation } from 'react-i18next';

import { PlaceholderScherm } from '@/components/placeholder-scherm';

export default function AlarmsignalenScherm() {
  const { t } = useTranslation();
  return <PlaceholderScherm titel={t('home.pagina.alarm')} uitleg={t('home.komtIn', { functie: 3 })} terug="/home" />;
}
