/** "Nog niet verstuurd: deze functie is nog niet verbonden." Voor functies zonder endpoint, in API-modus. */
import { CloudOff } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';

import { Melding } from './Melding';

export function NietVerbonden() {
  const { t } = useTranslation();
  return (
    <Melding soort="geel" icoon={CloudOff} voorlezen>
      {t('algemeen.nietVerbonden')}
    </Melding>
  );
}
