/** Buddy-tab van de zwangere vrouw (V11 Mijn aanvragen): tijdelijk, komt in functie 4. */
import { useTranslation } from 'react-i18next';

import { PlaceholderScherm } from '@/components/placeholder-scherm';

export default function BuddyTab() {
  const { t } = useTranslation();
  return <PlaceholderScherm titel={t('home.pagina.buddy')} uitleg={t('home.komtIn', { functie: 4 })} />;
}
