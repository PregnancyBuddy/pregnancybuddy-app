/** Tabblad voor de zwangere vrouw: Home, Tijdlijn, Hulp, Vraag en Meer. */
import { Tabs } from 'expo-router';

export default function ZwangerLayout() {
  return (
    <Tabs screenOptions={{ headerShown: false }}>
      <Tabs.Screen name="home" options={{ title: 'Home' }} />
      <Tabs.Screen name="tijdlijn" options={{ title: 'Tijdlijn' }} />
      <Tabs.Screen name="hulp" options={{ title: 'Hulp' }} />
      <Tabs.Screen name="vraag" options={{ title: 'Vraag' }} />
      <Tabs.Screen name="meer" options={{ title: 'Meer' }} />
    </Tabs>
  );
}
