/** Tabbladen van de zwangere vrouw: Buddy, Home en Tijdlijn met een eigen tabbalk. De chatbot (vraag) is een verborgen route. */
import { Tabs } from 'expo-router/js-tabs';
import { useTranslation } from 'react-i18next';

import { TabBalk } from '@/components/TabBalk';

// Home is de starttab, ook als je via een link op een andere tab binnenkomt.
export const unstable_settings = { initialRouteName: 'home' };

export default function ZwangerLayout() {
  const { t } = useTranslation();

  return (
    <Tabs
      tabBar={(props) => <TabBalk {...props} />}
      // Terug gaat naar de vorige tab (bv. van de chatbot terug naar Home of Tijdlijn).
      backBehavior="history"
      screenOptions={{ headerShown: false }}>
      {/* "hulp" = de Buddy-tab (V11). De buddy-knop in de chatbot gaat naar /hulp. */}
      <Tabs.Screen name="hulp" options={{ title: t('home.tabs.buddy') }} />
      <Tabs.Screen name="home" options={{ title: t('home.tabs.home') }} />
      <Tabs.Screen name="tijdlijn" options={{ title: t('home.tabs.tijdlijn') }} />
      {/* Chatbot van Marwan: geen tab, je opent hem met de roze knop op Home en Tijdlijn. */}
      <Tabs.Screen name="vraag" options={{ href: null, title: t('schermen.vraag') }} />
    </Tabs>
  );
}
