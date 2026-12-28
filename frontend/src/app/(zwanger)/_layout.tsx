/** Tabbladen van de zwangere vrouw: Buddy, Home en Tijdlijn met een eigen tabbalk. De chatbot (vraag) is een verborgen route. */
import { Tabs } from 'expo-router/js-tabs';
import { useTranslation } from 'react-i18next';

import { TabBalk } from '@/components/TabBalk';
import { useAuth } from '@/hooks/useAuth';

// Home is de starttab, ook als je via een link op een andere tab binnenkomt.
export const unstable_settings = { initialRouteName: 'home' };

export default function ZwangerLayout() {
  const { t } = useTranslation();
  const { fase } = useAuth();

  return (
    <Tabs
      // Na afsluiten (V21) blijft enkel een rustige Home over, zonder tabs.
      tabBar={(props) => (fase?.soort === 'afgesloten' ? null : <TabBalk {...props} />)}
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
