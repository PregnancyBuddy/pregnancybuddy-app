/** Hoofdlayout: start via de index-route op het welkomscherm en verbergt de standaardheader. */
import { Stack } from 'expo-router';

export default function RootLayout() {
  return <Stack screenOptions={{ headerShown: false }} />;
}
