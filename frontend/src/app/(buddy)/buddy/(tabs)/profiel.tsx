/** Tijdelijke buddy-tab voor Profiel; de inhoud volgt in stap (k). */
import { useTranslation } from 'react-i18next';

import { PlaceholderScherm } from '@/components/placeholder-scherm';

export default function BuddyProfielTab() {
  const { t } = useTranslation();
  return <PlaceholderScherm titel={t('buddySchermen.tabs.profiel')} uitleg={t('buddySchermen.tijdelijk')} />;
}