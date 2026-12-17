/** Waar de login-token bewaard wordt. Nu enkel in het geheugen: na herladen ben je afgemeld. */
// TODO: expo-secure-store installeren (npx expo install expo-secure-store) en de token daarin bewaren,
// nooit in AsyncStorage of als gewone tekst. Dan blijft ze 7 dagen ingelogd, zoals de backend toelaat.

let token: string | null = null;

export async function laadToken(): Promise<string | null> {
  return token;
}

export async function bewaarToken(nieuw: string): Promise<void> {
  token = nieuw;
}

export async function wisToken(): Promise<void> {
  token = null;
}
