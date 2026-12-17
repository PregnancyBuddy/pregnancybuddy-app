/** Startpunt: stuurt naar welkom, of meteen naar het juiste scherm als je nog aangemeld bent. */
import { Redirect } from 'expo-router';

import { startScherm, useAuth } from '@/hooks/useAuth';

export default function Start() {
  const { status, gebruiker, zwangerschap } = useAuth();

  // Nog aan het kijken of de bewaarde token geldig is: even niets tonen.
  if (status === 'laden') return null;

  return <Redirect href={startScherm(gebruiker, zwangerschap)} />;
}
