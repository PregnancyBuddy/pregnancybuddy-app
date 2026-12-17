/** Tabblad voor de zwangere vrouw: Home, Tijdlijn, Hulp, Vraag en Meer. */
import { Tabs } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { kleuren, lettertypen } from '@/constants/theme';

export default function ZwangerLayout() {
  const { t } = useTranslation();

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        // Nog geen icoontjes: zonder deze regel tekent Expo Router een driehoekje. De echte tabbalk komt in functie 2.
        tabBarIcon: () => null,
        tabBarActiveTintColor: kleuren.paarsAccent,
        tabBarInactiveTintColor: kleuren.grijsLicht,
        tabBarLabelStyle: { fontFamily: lettertypen.tekstMedium },
      }}>
      <Tabs.Screen name="home" options={{ title: t('schermen.home') }} />
      <Tabs.Screen name="tijdlijn" options={{ title: t('schermen.tijdlijn') }} />
      <Tabs.Screen name="hulp" options={{ title: t('schermen.hulp') }} />
      <Tabs.Screen name="vraag" options={{ title: t('schermen.vraag') }} />
      <Tabs.Screen name="meer" options={{ title: t('schermen.meer') }} />
    </Tabs>
  );
}
