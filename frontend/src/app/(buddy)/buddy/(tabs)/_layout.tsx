/** Tabs van de buddy: aanvragen, mijn hulp en profiel. */
import { Tabs } from 'expo-router/js-tabs';
import { Redirect } from 'expo-router';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { BuddyTabBalk } from '@/components/buddy/BuddyTabBalk';
import { haalBuddyActivatie } from '@/services/buddy';

export const unstable_settings = { initialRouteName: 'aanvragen' };

export default function BuddyTabsLayout() {
  const { t } = useTranslation();
  const [toegang, setToegang] = useState<'laden' | 'toegestaan' | 'geweigerd'>('laden');

  useEffect(() => {
    let gemonteerd = true;
    haalBuddyActivatie()
      .then((activatie) => {
        if (gemonteerd) setToegang(activatie.status === 'actief' ? 'toegestaan' : 'geweigerd');
      })
      .catch(() => {
        if (gemonteerd) setToegang('geweigerd');
      });
    return () => {
      gemonteerd = false;
    };
  }, []);

  if (toegang === 'laden') return null;
  if (toegang === 'geweigerd') return <Redirect href="/buddy" />;

  return (
    <Tabs
      tabBar={(props) => <BuddyTabBalk {...props} />}
      backBehavior="history"
      screenOptions={{ headerShown: false }}>
      <Tabs.Screen name="aanvragen" options={{ title: t('buddySchermen.tabs.aanvragen') }} />
      <Tabs.Screen name="hulp" options={{ title: t('buddySchermen.tabs.mijnHulp') }} />
      <Tabs.Screen name="profiel" options={{ title: t('buddySchermen.tabs.profiel') }} />
    </Tabs>
  );
}