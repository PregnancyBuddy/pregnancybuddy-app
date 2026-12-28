/** Stack voor buddyregistratie, activatie en de tabbladen na activatie. */
import { Stack } from 'expo-router';

export const unstable_settings = { initialRouteName: 'index' };

export default function BuddyLayout() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="index" />
      <Stack.Screen name="controle" />
      <Stack.Screen name="(tabs)" />
    </Stack>
  );
}