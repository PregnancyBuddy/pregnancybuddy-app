/** Stack voor buddyregistratie, activatie, de tabbladen na activatie, en aanvraagdetail, berichten en gedragscode (zonder tabbalk). */
import { Stack } from 'expo-router';

export const unstable_settings = { initialRouteName: 'index' };

export default function BuddyLayout() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="index" />
      <Stack.Screen name="controle" />
      <Stack.Screen name="(tabs)" />
      <Stack.Screen name="aanvraag/[id]" />
      <Stack.Screen name="bericht/[id]" />
      <Stack.Screen name="gedragscode" />
    </Stack>
  );
}