/** App vergrendelen (V16): vraagt Face ID, een vingerafdruk of de code van de gsm. */
import * as LocalAuthentication from 'expo-local-authentication';
import { Platform } from 'react-native';

/** Heeft de gsm een code, vingerafdruk of gezicht ingesteld? Zonder dat kan er niets op slot. */
export async function kanVergrendelen(): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  return (await LocalAuthentication.getEnrolledLevelAsync()) !== LocalAuthentication.SecurityLevel.NONE;
}

/** true als ze zich kon aanmelden. Werkt Face ID niet (bv. in Expo Go), dan vraagt de gsm de code. */
export async function vraagOntgrendeling(vraag: string, annuleren: string): Promise<boolean> {
  // Op het web bestaat er geen slot; dat gebruiken we enkel om te testen.
  if (Platform.OS === 'web') return true;
  try {
    const r = await LocalAuthentication.authenticateAsync({ promptMessage: vraag, cancelLabel: annuleren });
    return r.success;
  } catch {
    return false;
  }
}
