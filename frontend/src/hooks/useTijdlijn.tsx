/** Gedeelde state van de zwangere vrouw: taken, afspraken, vragen en de agendakoppeling. Zo ziet Home meteen wat je in V04 afvinkt. */
// GDPR: taken en afspraken zijn gezondheidsdata. Nooit loggen.

import { createContext, use, useEffect, useEffectEvent, useRef, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert } from 'react-native';

import type { Afspraak } from '@/data/afspraken';
import type { Taak } from '@/data/taken';
import { overal, type Vertaald } from '@/data/vertaald';
import type { Vraag } from '@/data/vragen';
import { useAuth } from '@/hooks/useAuth';
import { useLokaal } from '@/hooks/useLokaal';
import { useOnline } from '@/hooks/useOnline';
import type { AgendaApp } from '@/services/agenda';
import { GEBRUIK_NEP } from '@/services/api';
import type { AuthFout } from '@/services/auth';
import { lees, zet } from '@/services/opslag';
import { haalAfspraken, haalTaken, haalVragen, zetTaakKlaar } from '@/services/tijdlijn';
import { naarIso, vandaag } from '@/utils/datum';

type TijdlijnWaarde = {
  laden: boolean;
  /** Waarom de taken niet geladen zijn, of null. Toon dan <Laadfout> met `herlaad`. */
  fout: AuthFout | null;
  herlaad: () => void;
  /** Wanneer de getoonde taken van de server kwamen, als dat niet nu is (V22). Anders null. */
  bewaardOp: string | null;
  /** Afgevinkte taken die nog op verbinding wachten. */
  aantalWachtend: number;
  taken: Taak[];
  afspraken: Afspraak[];
  /** Met welke agenda-app gekoppeld (V08), of null. */
  agenda: AgendaApp | null;
  zetKlaar: (id: string, klaar: boolean) => void;
  /** Aanpassen van één taak, bv. { verborgen: true } of { deadline: '2027-01-04' }. */
  wijzigTaak: (id: string, wijziging: Partial<Taak>) => void;
  voegTaakToe: (titel: string, week: number) => void;
  voegAfspraakToe: (afspraak: Omit<Afspraak, 'id' | 'aantalVragen'>) => void;
  /** "Toevoegen aan mijn vragenlijst": de vragen gaan mee naar de volgende afspraak. */
  voegVragenToe: (teksten: Vertaald[]) => void;
  /** Mijn vragen (V06). */
  vragen: Vraag[];
  /** Een vraag op "gesteld" zetten, of terug open. */
  wisselGesteld: (id: string) => void;
  zetAgenda: (app: AgendaApp | null) => void;
};

const TijdlijnContext = createContext<TijdlijnWaarde | null>(null);

/** Afspraken op datum en uur, de vroegste eerst. */
const opDatum = (a: Afspraak, b: Afspraak) => `${a.datum} ${a.uur}`.localeCompare(`${b.datum} ${b.uur}`);

export function TijdlijnProvider({ children }: { children: ReactNode }) {
  const { t } = useTranslation();
  const { zwangerschap, fase } = useAuth();
  // De taken horen bij de zwangerschap. Bij een nieuw account bestaat die pas na de onboarding; na afsluiten stopt de tijdlijn.
  const zwangerschapId = fase?.soort === 'afgesloten' ? null : (zwangerschap?.id ?? null);
  /** Voor welke zwangerschap de lijsten geladen zijn: na afmelden of bij een ander account tonen we ze niet. */
  const [geladenVoor, setGeladenVoor] = useState<string | null>(null);
  const [vanServer, setVanServer] = useState<Taak[]>([]);
  const [fout, setFout] = useState<AuthFout | null>(null);
  const [bewaardOp, setBewaardOp] = useState<string | null>(null);
  const online = useOnline();
  /** Verhogen = opnieuw ophalen (knop "Opnieuw proberen"). */
  const [poging, setPoging] = useState(0);
  // Wat de backend nog niet kent, blijft op de gsm (zie services/opslag.ts).
  const [wijzigingen, zetWijzigingen] = useLokaal('taakWijzigingen');
  const [tikken, zetTikken] = useLokaal('tikken');
  const [eigenTaken, zetEigenTaken] = useLokaal('eigenTaken');
  const [afspraken, zetAfspraken] = useLokaal('afspraken');
  const [vragen, zetVragen] = useLokaal('vragen');
  const [agenda, zetAgenda] = useLokaal('agenda');

  // Eén vinkje tegelijk versturen: zo komt "aan" en meteen weer "uit" in de juiste volgorde aan.
  const rij = useRef(Promise.resolve());
  /** Stuurt een vinkje naar de server. Zonder verbinding blijft het wachten tot we opnieuw laden. */
  function verstuurTik(id: string) {
    rij.current = rij.current.then(async () => {
      const klaar = lees('tikken')[id] as boolean | undefined;
      const eigenaar = lees('eigenaar');
      if (klaar === undefined) return;
      const r = await zetTaakKlaar(id, klaar);
      // Intussen afgemeld? Dan is dit antwoord niet meer van tel.
      if (lees('eigenaar') !== eigenaar) return;
      // Geen internet of sessie verlopen: later opnieuw proberen.
      if (!r.ok && (r.fout === 'geenVerbinding' || r.fout === 'nietAangemeld')) return;
      if (r.ok) setVanServer((oud) => oud.map((taak) => (taak.id === id ? { ...taak, klaar } : taak)));
      // Tikte ze intussen opnieuw? Dan verstuurt de volgende in de rij dat.
      if (lees('tikken')[id] !== klaar) return;
      await zetTikken(({ [id]: _weg, ...rest }) => rest);
      if (!r.ok) Alert.alert(t('tijdlijn.afvinkenFout'), t(`authFout.${r.fout}`));
    });
  }
  const verstuurAlles = useEffectEvent(() => Object.keys(lees('tikken')).forEach(verstuurTik));

  // Ophalen zodra er een zwangerschap is (na het aanmelden of de onboarding), en opnieuw als het internet terug is.
  useEffect(() => {
    if (!zwangerschapId) return;
    let actief = true;
    Promise.all([haalTaken(zwangerschapId), haalAfspraken(zwangerschapId), haalVragen(zwangerschapId)]).then(([tk, a, vr]) => {
      // Intussen afgemeld of van account gewisseld? Dan niets bewaren.
      if (!actief) return;
      // Lukt het niet, dan tonen we wat we laatst kregen, met de fout en het tijdstip erbij.
      const kopie = lees('bewaardeTaken');
      const oudeLijst = !tk.ok && kopie?.voor === zwangerschapId ? kopie : null;
      setFout(tk.ok ? null : tk.fout);
      setVanServer(tk.ok ? tk.data : (oudeLijst?.lijst ?? []));
      setBewaardOp(oudeLijst?.tijd ?? null);
      if (tk.ok && !GEBRUIK_NEP) zet('bewaardeTaken', { voor: zwangerschapId, tijd: new Date().toISOString(), lijst: tk.data });
      if (tk.ok) verstuurAlles();
      // Enkel de eerste keer: daarna is de lijst op de gsm de juiste.
      if (a.ok && lees('afspraken') === null) zet('afspraken', a.data);
      if (vr.ok && lees('vragen') === null) zet('vragen', vr.data);
      setGeladenVoor(zwangerschapId);
    });
    return () => {
      actief = false;
    };
  }, [zwangerschapId, poging, online]);

  const geladen = zwangerschapId !== null && geladenVoor === zwangerschapId;
  const alleTaken = [
    ...vanServer.map((taak) => ({ ...taak, ...(taak.id in tikken ? { klaar: tikken[taak.id] } : null), ...wijzigingen[taak.id] })),
    ...eigenTaken,
  ];
  // Na de geboorte (V29) zijn de open zwangerschapstaken gesloten.
  const taken = fase?.soort === 'geboren' ? alleTaken.filter((taak) => taak.klaar) : alleTaken;

  // De open vragen (V06) horen bij de eerstvolgende afspraak.
  const vandaagIso = naarIso(vandaag());
  const gesorteerd = [...(afspraken ?? [])].sort(opDatum);
  const volgende = gesorteerd.find((a) => a.datum >= vandaagIso);
  const openVragen = (vragen ?? []).filter((x) => !x.gesteld).length;
  const metVragen = gesorteerd.map((a) => ({ ...a, aantalVragen: a === volgende ? openVragen : 0 }));

  function herlaad() {
    setGeladenVoor(null);
    setPoging((p) => p + 1);
  }

  function wijzigTaak(id: string, wijziging: Partial<Taak>) {
    if (eigenTaken.some((taak) => taak.id === id)) {
      zetEigenTaken((oud) => oud.map((taak) => (taak.id === id ? { ...taak, ...wijziging } : taak)));
    } else {
      zetWijzigingen((oud) => ({ ...oud, [id]: { ...oud[id], ...wijziging } }));
    }
  }

  function zetKlaar(id: string, klaar: boolean) {
    // Een eigen taak staat enkel op de gsm; in de mock is er geen server.
    if (GEBRUIK_NEP || eigenTaken.some((taak) => taak.id === id)) return wijzigTaak(id, { klaar });
    // Meteen tonen en op de gsm bewaren; daarna versturen. Weigert de server, dan zetten we het terug en zeggen we waarom.
    zetTikken((oud) => ({ ...oud, [id]: klaar }));
    verstuurTik(id);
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
    zetEigenTaken((oud) => [...oud, taak]);
  }

  function voegAfspraakToe(afspraak: Omit<Afspraak, 'id' | 'aantalVragen'>) {
    zetAfspraken((oud) => [...(oud ?? []), { ...afspraak, id: `afspraak-${Date.now()}`, aantalVragen: 0 }]);
  }

  function voegVragenToe(teksten: Vertaald[]) {
    zetVragen((oud) => {
      // Een vraag die er al open staat, komt er geen tweede keer bij.
      const nieuw = teksten.filter((tekst) => !oud?.some((x) => !x.gesteld && x.tekst.nl === tekst.nl));
      return [...(oud ?? []), ...nieuw.map((tekst, i) => ({ id: `vraag-${Date.now()}-${i}`, tekst, gesteld: false }))];
    });
  }

  function wisselGesteld(id: string) {
    zetVragen((oud) => (oud ?? []).map((x) => (x.id === id ? { ...x, gesteld: !x.gesteld } : x)));
  }

  const waarde: TijdlijnWaarde = {
    // Zonder zwangerschap is er niets om op te wachten.
    laden: zwangerschapId !== null && !geladen,
    fout: geladen ? fout : null,
    herlaad,
    bewaardOp: geladen ? bewaardOp : null,
    aantalWachtend: Object.keys(tikken).length,
    taken: geladen ? taken : [],
    afspraken: geladen ? metVragen : [],
    agenda: geladen ? agenda : null,
    zetKlaar,
    wijzigTaak,
    voegTaakToe,
    voegAfspraakToe,
    voegVragenToe,
    vragen: geladen ? (vragen ?? []) : [],
    wisselGesteld,
    zetAgenda,
  };

  return <TijdlijnContext value={waarde}>{children}</TijdlijnContext>;
}

/** Gebruik in een scherm: const { taken, zetKlaar } = useTijdlijn(); */
export function useTijdlijn(): TijdlijnWaarde {
  const waarde = use(TijdlijnContext);
  if (!waarde) throw new Error('useTijdlijn moet binnen <TijdlijnProvider> gebruikt worden.');
  return waarde;
}
