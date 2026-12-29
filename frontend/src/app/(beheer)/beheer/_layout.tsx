/** Layout van het beheer: enkel voor de rol beheerder, met de zijbalk links en de topbar boven elk scherm. */
// Deze controle is er voor de gebruiker, niet voor de veiligheid: de backend moet de rol bij elke call zelf nakijken.
import { Redirect, Slot, usePathname } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { Sidebar, Topbar } from '@/components/beheer';
import { beheerMaten, kleuren } from '@/constants/theme';
import { startScherm, useAuth } from '@/hooks/useAuth';
import { BeheerProvider } from '@/hooks/useBeheer';

export default function BeheerLayout() {
  const { status, gebruiker, zwangerschap } = useAuth();
  const pad = usePathname();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const [menuOpen, setMenuOpen] = useState(false);
  const desktop = width >= beheerMaten.desktop;

  if (status === 'laden') return null;
  if (!gebruiker) return <Redirect href="/aanmelden" />;
  // Aangemeld met een andere rol: terug naar het eigen startscherm.
  if (gebruiker.rol !== 'beheerder') return <Redirect href={startScherm(gebruiker, zwangerschap)} />;

  return (
    <BeheerProvider>
      <SafeAreaView style={styles.scherm}>
        {desktop ? <Sidebar /> : null}
        <View style={styles.hoofd}>
          {/* key: op een ander scherm begint het zoekveld weer leeg. */}
          <Topbar key={pad} onMenu={desktop ? undefined : () => setMenuOpen(true)} />
          <View style={styles.pagina}>
            <Slot />
          </View>
        </View>
        {!desktop && menuOpen ? (
          <View style={[styles.overlay, { paddingTop: insets.top, paddingBottom: insets.bottom }]}>
            <Sidebar onNavigeer={() => setMenuOpen(false)} />
            <Pressable
              role="button"
              accessibilityLabel="Menu sluiten"
              onPress={() => setMenuOpen(false)}
              style={styles.sluitvlak}
            />
          </View>
        ) : null}
      </SafeAreaView>
    </BeheerProvider>
  );
}

const styles = StyleSheet.create({
  scherm: {
    flex: 1,
    flexDirection: 'row',
    backgroundColor: kleuren.achtergrond,
  },
  hoofd: {
    flex: 1,
    minWidth: 0,
  },
  pagina: {
    flex: 1,
  },
  overlay: {
    ...StyleSheet.absoluteFill,
    zIndex: 20,
    flexDirection: 'row',
  },
  sluitvlak: {
    flex: 1,
    backgroundColor: 'rgba(36, 26, 71, 0.4)',
  },
});
