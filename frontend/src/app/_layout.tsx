/** Hoofdlayout: laadt de lettertypes en i18n, en geeft alle schermen de auth-context (useAuth) en de tijdlijn (useTijdlijn). */
// i18n eerst importeren: zo is de vertaling klaar vóór het eerste scherm.
import '@/i18n';

import { Caveat_400Regular } from '@expo-google-fonts/caveat/400Regular';
import { Caveat_700Bold } from '@expo-google-fonts/caveat/700Bold';
import { PlusJakartaSans_400Regular } from '@expo-google-fonts/plus-jakarta-sans/400Regular';
import { PlusJakartaSans_500Medium } from '@expo-google-fonts/plus-jakarta-sans/500Medium';
import { PlusJakartaSans_600SemiBold } from '@expo-google-fonts/plus-jakarta-sans/600SemiBold';
import { PlusJakartaSans_700Bold } from '@expo-google-fonts/plus-jakarta-sans/700Bold';
import { PlusJakartaSans_800ExtraBold } from '@expo-google-fonts/plus-jakarta-sans/800ExtraBold';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect } from 'react';

import { Bewaker } from '@/components/Bewaker';
import { Vergrendeling } from '@/components/Vergrendeling';
import { AuthProvider, useAuth } from '@/hooks/useAuth';
import { TijdlijnProvider } from '@/hooks/useTijdlijn';

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const [loaded, error] = useFonts({
    PlusJakartaSans_400Regular,
    PlusJakartaSans_500Medium,
    PlusJakartaSans_600SemiBold,
    PlusJakartaSans_700Bold,
    PlusJakartaSans_800ExtraBold,
    Caveat_400Regular,
    Caveat_700Bold,
  });

  useEffect(() => {
    if (loaded || error) {
      SplashScreen.hideAsync();
    }
  }, [loaded, error]);

  if (!loaded && !error) {
    return null;
  }

  return (
    <AuthProvider>
      {/* Taken en afspraken staan hier, zodat Home, de tijdlijn en V04 dezelfde lijst delen. */}
      <TijdlijnProvider>
        <Schermen />
      </TijdlijnProvider>
    </AuthProvider>
  );
}

/** Toont de schermen pas als we weten wie er aangemeld is: zo start geen enkel scherm zonder gebruiker. */
function Schermen() {
  const { status } = useAuth();
  if (status === 'laden') return null;
  return (
    <>
      <Stack screenOptions={{ headerShown: false }} />
      <Bewaker />
      <Vergrendeling />
    </>
  );
}
