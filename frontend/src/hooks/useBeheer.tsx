/** Gedeelde data van het beheer: één keer opgehaald, daarna gebruiken de zijbalk, de topbar en alle schermen dezelfde lokale state. */
import { createContext, use, useEffect, useState, type ReactNode } from 'react';

import { haalBeheerData, type BeheerData } from '@/services/beheerder';

type BeheerWaarde = {
  /** null zolang de data nog laadt. */
  data: BeheerData | null;
  fout: boolean;
  /** Voor het rode getal op de bel. */
  aantalOpenMeldingen: number;
};

const BeheerContext = createContext<BeheerWaarde | null>(null);

export function BeheerProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<BeheerData | null>(null);
  const [fout, setFout] = useState(false);

  useEffect(() => {
    let actief = true;
    haalBeheerData().then(
      (d) => actief && setData(d),
      () => actief && setFout(true),
    );
    return () => {
      actief = false;
    };
  }, []);

  const aantalOpenMeldingen = data?.meldingen.filter((m) => m.status === 'open').length ?? 0;

  return <BeheerContext value={{ data, fout, aantalOpenMeldingen }}>{children}</BeheerContext>;
}

/** Gebruik in een beheerscherm: const { data } = useBeheer(); */
export function useBeheer(): BeheerWaarde {
  const waarde = use(BeheerContext);
  if (!waarde) throw new Error('useBeheer moet binnen <BeheerProvider> gebruikt worden.');
  return waarde;
}
