/** Leest en wijzigt een waarde die op de gsm bewaard blijft. Elk scherm met dezelfde sleutel ziet de wijziging meteen. */
import { useSyncExternalStore } from 'react';

import { lees, luister, zet, type Opslag } from '@/services/opslag';

/** Gebruik: const [postcode, zetPostcode] = useLokaal('postcode'); */
export function useLokaal<K extends keyof Opslag>(sleutel: K) {
  const haal = () => lees(sleutel);
  const waarde = useSyncExternalStore(luister, haal, haal);
  const zetWaarde = (nieuw: Opslag[K] | ((oud: Opslag[K]) => Opslag[K])) => zet(sleutel, nieuw);
  return [waarde, zetWaarde] as const;
}
