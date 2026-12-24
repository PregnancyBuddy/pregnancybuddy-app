/** De hulpaanvragen van de aangemelde vrouw. Haalt ze op bij het openen van het scherm, en daarna elke 15 seconden zolang het open is. */
import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';

import type { AuthFout } from '@/services/auth';
import { haalAanvragen, type Aanvraag } from '@/services/hulp';

const VERVERS_MS = 15_000;

export function useAanvragen() {
  /** null = nog aan het laden. */
  const [aanvragen, setAanvragen] = useState<Aanvraag[] | null>(null);
  const [fout, setFout] = useState<AuthFout | null>(null);

  const herlaad = useCallback(async () => {
    const r = await haalAanvragen();
    if (r.ok) setAanvragen(r.data);
    setFout(r.ok ? null : r.fout);
  }, []);

  useFocusEffect(
    useCallback(() => {
      herlaad();
      const timer = setInterval(herlaad, VERVERS_MS);
      return () => clearInterval(timer);
    }, [herlaad]),
  );

  return { aanvragen, fout, herlaad };
}
