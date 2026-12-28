/** Tijdelijke buddy-tab voor Mijn hulp; de inhoud volgt in stap (i). */
import { useTranslation } from 'react-i18next';

import { PlaceholderScherm } from '@/components/placeholder-scherm';

export default function BuddyHulpTab() {
  const { t } = useTranslation();
  return <PlaceholderScherm titel={t('buddySchermen.tabs.mijnHulp')} uitleg={t('buddySchermen.tijdelijk')} />;
}