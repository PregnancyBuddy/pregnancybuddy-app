/** Actie voor de terugknop in de header: veilig terug, zonder GO_BACK-fout als er geen vorig scherm is. */
import { router, useCanGoBack, type Href } from 'expo-router';

/**
 * Is er een vorig scherm? Dan gaat de knop daarheen.
 * Anders gaat hij naar `terugNaar` (replace), of krijg je undefined: dan toont de header geen terugknop.
 * useCanGoBack() is een hook, dus hij werkt bij als de navigatie verandert (router.canGoBack() tijdens render niet).
 */
export function useTerug(terugNaar?: Href): (() => void) | undefined {
  const kanTerug = useCanGoBack();

  if (kanTerug) {
    return () => router.back();
  }
  if (terugNaar) {
    return () => router.replace(terugNaar);
  }
  return undefined;
}
