/** Mijn contacten (V24): tijdelijk. Hier vult de gebruiker later de nummers van haar zorgverleners in. */
import { useTranslation } from 'react-i18next';

import { PlaceholderScherm } from '@/components/placeholder-scherm';

export default function ContactenScherm() {
  const { t } = useTranslation();
  return <PlaceholderScherm titel={t('alarm.contactenTitel')} terug="/alarmsignalen" />;
}
