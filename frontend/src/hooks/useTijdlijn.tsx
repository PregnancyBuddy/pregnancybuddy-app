/** Gedeelde state van de zwangere vrouw: taken, afspraken en de agendakoppeling. Zo ziet Home meteen wat je in V04 afvinkt. */
// GDPR: taken en afspraken zijn gezondheidsdata. Nooit loggen.

import { createContext, use, useEffect, useState, type ReactNode } from 'react';

import type { Afspraak } from '@/data/afspraken';
import type { Taak } from '@/data/taken';
import { overal } from '@/data/vertaald';
import { useAuth } from '@/hooks/useAuth';
import type { AgendaApp } from '@/services/agenda';
import { haalAfspraken, haalTaken, zetTaakKlaar } from '@/services/tijdlijn';

type TijdlijnWaarde = {
  laden: boolean;
  taken: Taak[];
  afspraken: Afspraak[];
  /** Met welke agenda-app gekoppeld (V08), of null. */
  agenda: AgendaApp | null;
  zetKlaar: (id: string, klaar: boolean) => void;
  /** Aanpassen van één taak, bv. { verborgen: true } of { deadline: '2027-01-04' }. */
  wijzigTaak: (id: string, wijziging: Partial<Taak>) => void;
  voegTaakToe: (titel: string, week: number) => void;
  voegAfspraakToe: (afspraak: Omit<Afspraak, 'id'>) => void;
  /** "Toevoegen aan mijn vragenlijst": de vragen gaan mee naar de volgende afspraak. */
  voegVragenToe: (aantal: number) => void;
  zetAgenda: (app: AgendaApp | null) => void;
};

const TijdlijnContext = createContext<TijdlijnWaarde | null>(null);

/** Afspraken op datum en uur, de vroegste eerst. */
const opDatum = (a: Afspraak, b: Afspraak) => `${a.datum} ${a.uur}`.localeCompare(`${b.datum} ${b.uur}`);

export function TijdlijnProvider({ children }: { children: ReactNode }) {
  const { gebruiker } = useAuth();
  const gebruikerId = gebruiker?.id ?? null;
  const zwanger = gebruiker?.rol === 'zwanger';
  /** Voor welke gebruiker de lijsten geladen zijn: na afmelden of bij een ander account tonen we ze niet. */
  const [geladenVoor, setGeladenVoor] = useState<string | null>(null);
  const [taken, setTaken] = useState<Taak[]>([]);
  const [afspraken, setAfspraken] = useState<Afspraak[]>([]);
  const [agenda, setAgenda] = useState<AgendaApp | null>(null);

  // Ophalen zodra een zwangere vrouw aangemeld is.
  useEffect(() => {
    if (!gebruikerId || !zwanger) return;
    let actief = true;
    Promise.all([haalTaken(), haalAfspraken()]).then(([t, a]) => {
      // Intussen afgemeld of van account gewisseld? Dan niets bewaren.
      if (!actief) return;
      setTaken(t.ok ? t.data : []);
      setAfspraken(a.ok ? [...a.data].sort(opDatum) : []);
      setAgenda(null);
      setGeladenVoor(gebruikerId);
    });
    return () => {
      actief = false;
    };
  }, [gebruikerId, zwanger]);

  const geladen = gebruikerId !== null && geladenVoor === gebruikerId;

  function wijzigTaak(id: string, wijziging: Partial<Taak>) {
    setTaken((oud) => oud.map((t) => (t.id === id ? { ...t, ...wijziging } : t)));
    // TODO backend: "Later", "Andere datum" en "Niet voor mij" bewaren zodra de API dat kan.
  }

  function zetKlaar(id: string, klaar: boolean) {
    // Meteen tonen; daarna bewaren. Lukt dat niet, dan zetten we het terug.
    wijzigTaak(id, { klaar });
    zetTaakKlaar(id, klaar).then((r) => {
      if (!r.ok) wijzigTaak(id, { klaar: !klaar });
    });
  }

  function voegTaakToe(titel: string, week: number) {
    const taak: Taak = {
      id: `eigen-${Date.now()}`,
      titel: overal(titel),
      categorie: 'eigen',
      weekVan: week,
      stappen: [],
      vragen: [],
      klaar: false,
      verborgen: false,
    };
    setTaken((oud) => [...oud, taak]);
    // TODO backend: nog geen endpoint voor eigen taken.
  }

  function voegAfspraakToe(afspraak: Omit<Afspraak, 'id'>) {
    setAfspraken((oud) => [...oud, { ...afspraak, id: `afspraak-${Date.now()}` }].sort(opDatum));
    // TODO backend: nog geen endpoint voor afspraken.
  }

  function voegVragenToe(aantal: number) {
    // De eerste afspraak in de lijst is de volgende (gesorteerd op datum).
    setAfspraken((oud) => oud.map((a, i) => (i === 0 ? { ...a, aantalVragen: a.aantalVragen + aantal } : a)));
    // TODO V06: echte vragenlijst.
  }

  const waarde: TijdlijnWaarde = {
    laden: !geladen,
    taken: geladen ? taken : [],
    afspraken: geladen ? afspraken : [],
    agenda: geladen ? agenda : null,
    zetKlaar,
    wijzigTaak,
    voegTaakToe,
    voegAfspraakToe,
    voegVragenToe,
    zetAgenda: setAgenda,
  };

  return <TijdlijnContext value={waarde}>{children}</TijdlijnContext>;
}

/** Gebruik in een scherm: const { taken, zetKlaar } = useTijdlijn(); */
export function useTijdlijn(): TijdlijnWaarde {
  const waarde = use(TijdlijnContext);
  if (!waarde) throw new Error('useTijdlijn moet binnen <TijdlijnProvider> gebruikt worden.');
  return waarde;
}
