/** Gedeelde data van het beheer: één keer opgehaald, daarna gebruiken de zijbalk, de topbar en alle schermen dezelfde lokale state. */
import { createContext, use, useEffect, useState, type ReactNode } from 'react';

import { naarIso, vandaag } from '@/utils/datum';

import { haalBeheerData, type BeheerData, type Erkenning, type Melding } from '@/services/beheerder';
import { telDashboard } from '@/utils/beheerDashboard';

type BeheerWaarde = {
  /** null zolang de data nog laadt. */
  data: BeheerData | null;
  fout: boolean;
  /** Voor het getal op de bel: open meldingen over een hulpbeurt. Meldingen over een taak staan bij de taakbibliotheek. */
  aantalOpenMeldingen: number;
  /** De beheerder belde de vzw en die bevestigt (of zet het terug op "nog bellen"). */
  zetGebeld: (id: string, gebeld: boolean) => void;
  /** Buddy erkennen. TODO backend: de activatiecode echt mailen. */
  keurBuddyGoed: (id: string) => void;
  weigerBuddy: (id: string) => void;
  /** Sluit de melding af en blokkeert de buddy. TODO backend: de buddy echt blokkeren. */
  blokkeerBuddy: (meldingId: string) => void;
  /** De melding blijft open, maar de buddy krijgt een waarschuwing. TODO backend: echt versturen. */
  stuurWaarschuwing: (meldingId: string) => void;
  sluitMelding: (meldingId: string) => void;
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

  /** Past één erkenning aan, en zet eventueel een regel bovenaan de recente activiteit. */
  function wijzigErkenning(id: string, wijziging: Partial<Erkenning>, actie?: string) {
    setData((oud) => {
      if (!oud) return oud;
      const erkenning = oud.erkenningen.find((e) => e.id === id);
      if (!erkenning) return oud;
      const activiteit = actie
        ? [{ id: `${id}-${actie}`, datum: naarIso(vandaag()), wie: 'Beheerder', actie, over: erkenning.naam }, ...oud.activiteit]
        : oud.activiteit;
      return {
        ...oud,
        activiteit,
        erkenningen: oud.erkenningen.map((e) => (e.id === id ? { ...e, ...wijziging } : e)),
      };
    });
  }

  /** Past één melding aan, met een regel in de recente activiteit. */
  function wijzigMelding(id: string, wijziging: Partial<Melding>, actie: string) {
    setData((oud) => {
      if (!oud) return oud;
      const melding = oud.meldingen.find((m) => m.id === id);
      if (!melding) return oud;
      const over = melding.onderwerp === 'buddy' ? melding.buddy : melding.titel;
      return {
        ...oud,
        activiteit: [{ id: `${id}-${actie}`, datum: naarIso(vandaag()), wie: 'Beheerder', actie, over }, ...oud.activiteit],
        meldingen: oud.meldingen.map((m) => (m.id === id ? ({ ...m, ...wijziging } as Melding) : m)),
      };
    });
  }

  const waarde: BeheerWaarde = {
    data,
    fout,
    aantalOpenMeldingen: data ? telDashboard(data).openMeldingen : 0,
    zetGebeld: (id, gebeld) => wijzigErkenning(id, { bijVzwBevestigd: gebeld }),
    keurBuddyGoed: (id) => wijzigErkenning(id, { status: 'erkend' }, 'Keurde een buddy goed'),
    weigerBuddy: (id) => wijzigErkenning(id, { status: 'geweigerd' }, 'Weigerde een buddy'),
    blokkeerBuddy: (id) =>
      wijzigMelding(id, { status: 'afgesloten', uitkomst: 'buddy_geblokkeerd' }, 'Blokkeerde een buddy'),
    stuurWaarschuwing: (id) => wijzigMelding(id, { gewaarschuwd: true }, 'Stuurde een waarschuwing'),
    sluitMelding: (id) => wijzigMelding(id, { status: 'afgesloten', uitkomst: 'afgesloten' }, 'Sloot een melding af'),
  };

  return <BeheerContext value={waarde}>{children}</BeheerContext>;
}

/** Gebruik in een beheerscherm: const { data } = useBeheer(); */
export function useBeheer(): BeheerWaarde {
  const waarde = use(BeheerContext);
  if (!waarde) throw new Error('useBeheer moet binnen <BeheerProvider> gebruikt worden.');
  return waarde;
}
