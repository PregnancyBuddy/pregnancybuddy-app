/** Stapel voor de schermen vóór het inloggen: welkom, registreren, aanmelden en toestemming. */
import { Stack } from 'expo-router';

export default function AuthLayout() {
  return <Stack screenOptions={{ headerShown: false }} />;
}
