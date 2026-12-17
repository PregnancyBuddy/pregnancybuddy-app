/** Tijdlijn-tab van de zwangere vrouw (V03): tijdelijk, komt in functie 3. */
import { useTranslation } from 'react-i18next';

import { PlaceholderScherm } from '@/components/placeholder-scherm';

export default function TijdlijnTab() {
  const { t } = useTranslation();
  return <PlaceholderScherm titel={t('home.pagina.tijdlijn')} uitleg={t('home.komtIn', { functie: 3 })} />;
}
