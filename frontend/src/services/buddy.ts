/** Tijdelijke buddyservice met nepdata. Vervang de mockfuncties later door backendaanroepen. */
// Deze functies doen geen netwerkverkeer. Per account blijft de nepdata op de gsm bewaard ('nepBuddies' in opslag.ts).
// GDPR: log hier nooit namen, adressen of berichten in de console.

import { naarIso, plusDagen, vandaag } from '@/utils/datum';

import { lees, zet } from './opslag';

export type HulpSoort = 'boodschappen' | 'poetsen' | 'begeleiding';
export type AanvraagStatus = 'open' | 'aanvaard';
export type RegistratieRol = 'vrijwilliger' | 'vroedvrouw';

export type Aanvraag = {
  id: string;
  soort: HulpSoort;
  trimester: 1 | 2 | 3;
  /** ISO-datum, bv. 2026-12-10. */
  datum: string;
  van: string;
  tot: string;
  gemeente: string;
  omschrijving: string;
  status: AanvraagStatus;
  /** Alleen ingevuld voor hulp die de buddy al aanvaardde. */
  voornaam?: string;
};

export type Bericht = {
  id: string;
  vanMij: boolean;
  tekst: string;
};

export type Review = {
  id: string;
  voornaam: string;
  sterren: 1 | 2 | 3 | 4 | 5;
  tekst: string;
  datum: string;
};

export type BuddyProfiel = {
  voornaam: string;
  gemeente: string;
  vzw: string;
  erkendOp: string;
  hulp: HulpSoort[];
  /** 0 = maandag … 6 = zondag. */
  vrijeDagen: number[];
};

export type BuddyRegistratieGegevens = {
  rol: RegistratieRol;
  voornaam: string;
  vzw: string;
  gemeente: string;
  hulp: HulpSoort[];
  /** 0 = maandag … 6 = zondag. */
  vrijeDagen: number[];
};

export type ActivatieStap = {
  id: 'account' | 'email' | 'controle' | 'code';
  status: 'klaar' | 'bezig' | 'wacht';
  /** ISO-datum waarop de stap klaar was, bv. 2026-11-26. Alleen bij stappen die klaar zijn. */
  datum?: string;
};

export type BuddyActivatie = {
  status: 'inControle' | 'actief';
  stappen: ActivatieStap[];
};

export type BuddyFout = 'codeOngeldig' | 'aanvraagNietBeschikbaar';
export type BuddyResultaat<T> = { ok: true; data: T } | { ok: false; fout: BuddyFout };

export type VzwNieuws = {
  id: string;
  soort: 'oproep' | 'opleiding';
  titel: string;
  tekst: string;
  gelezen: boolean;
};

/** Demo-code voor het activatiescherm. */
export const DEMO_ACTIVATIECODE = '123456';

/** De vijf stappen van het registratieformulier. */
export const BUDDY_REGISTRATIE_STAPPEN = ['rol', 'overJou', 'gemeente', 'hulp', 'beschikbaarheid'] as const;

/** Wat we per buddy onthouden. Open aanvragen staan er niet bij: hun datum schuift elke dag mee. */
export type NepBuddy = {
  activatie: BuddyActivatie;
  profiel: BuddyProfiel;
  gedragscodeAanvaard: boolean;
  /** Aanvragen die deze buddy zelf aanvaardde. */
  aanvaard: Aanvraag[];
  berichten: Record<string, Bericht[]>;
};

/** Datum zoveel dagen na vandaag, zodat de nepaanvragen nooit in het verleden liggen. */
const overDagen = (dagen: number) => naarIso(plusDagen(vandaag(), dagen));

const nepAanvragen = (): Aanvraag[] => [
  {
    id: '1',
    soort: 'boodschappen',
    trimester: 2,
    datum: overDagen(3),
    van: '14:00',
    tot: '16:00',
    gemeente: 'Anderlecht',
    omschrijving: 'Boodschappen bij de supermarkt om de hoek, ongeveer 2 tassen.',
    status: 'open',
  },
  {
    id: '2',
    soort: 'begeleiding',
    trimester: 3,
    datum: overDagen(6),
    van: '09:30',
    tot: '11:30',
    gemeente: 'Elsene',
    omschrijving: 'Met de tram mee naar de consultatie in het ziekenhuis.',
    status: 'open',
  },
  {
    id: '3',
    soort: 'poetsen',
    trimester: 3,
    datum: overDagen(10),
    van: '10:00',
    tot: '12:00',
    gemeente: 'Anderlecht',
    omschrijving: 'Badkamer en keuken, ik kan zelf niet meer goed bukken.',
    status: 'open',
  },
];

/** Eén geplande hulp als voorbeeld, voor elke buddy. */
const voorbeeldHulp = (): Aanvraag[] => [
  {
    id: '4',
    soort: 'boodschappen',
    trimester: 2,
    datum: overDagen(2),
    van: '14:00',
    tot: '16:00',
    gemeente: 'Anderlecht',
    omschrijving: 'Boodschappen bij de supermarkt om de hoek, ongeveer 2 tassen.',
    status: 'aanvaard',
    voornaam: 'Sarah',
  },
];

const voorbeeldBerichten: Record<string, Bericht[]> = {
  '4': [
    { id: 'b1', vanMij: true, tekst: 'Hallo Sarah! Ik kom om 14:00. Welke winkel?' },
    { id: 'b2', vanMij: false, tekst: 'Dag Youssef, de supermarkt op de hoek. Ik stuur je straks het lijstje.' },
  ],
};

const reviews: Review[] = [
  { id: 'r1', voornaam: 'Sarah', sterren: 5, tekst: 'Op tijd en heel vriendelijk. Dankjewel!', datum: '2026-11-17' },
  { id: 'r2', voornaam: 'Amira', sterren: 5, tekst: 'Hij hielp me met de trap en de zware tassen.', datum: '2026-11-03' },
  { id: 'r3', voornaam: 'Nadia', sterren: 4, tekst: 'Goed geholpen, kwam 10 minuten later.', datum: '2026-10-28' },
];

const vzwNieuws: VzwNieuws[] = [
  {
    id: 'nieuws-1',
    soort: 'oproep',
    titel: 'Nieuwe oproepen in je buurt',
    tekst: 'Bekijk de open hulpvragen in de app. Contactgegevens blijven afgeschermd.',
    gelezen: false,
  },
  {
    id: 'nieuws-2',
    soort: 'opleiding',
    titel: 'Opleiding voor buddy’s',
    tekst: 'Je vzw deelt oproepen en opleidingen hier, zonder telefoonnummers zichtbaar te maken.',
    gelezen: false,
  },
];

const voorbeeldProfiel: BuddyProfiel = {
  voornaam: 'Youssef',
  gemeente: 'Anderlecht',
  vzw: 'Partner-vzw A',
  erkendOp: '2026-11-24',
  hulp: ['boodschappen', 'begeleiding'],
  vrijeDagen: [0, 3, 5],
};

/** Dit testaccount (zie auth.ts) is al erkend: het komt na het aanmelden meteen bij de aanvragen. */
const ERKEND_TESTACCOUNT = 'nep-buddy';

function startStand(id: string): NepBuddy {
  const erkend = id === ERKEND_TESTACCOUNT;
  return {
    activatie: {
      status: erkend ? 'actief' : 'inControle',
      stappen: [
        { id: 'account', status: 'klaar', datum: '2026-11-26' },
        { id: 'email', status: 'klaar', datum: '2026-11-26' },
        { id: 'controle', status: erkend ? 'klaar' : 'bezig' },
        { id: 'code', status: erkend ? 'klaar' : 'wacht' },
      ],
    },
    profiel: voorbeeldProfiel,
    gedragscodeAanvaard: false,
    aanvaard: [],
    berichten: voorbeeldBerichten,
  };
}

/** Wie is aangemeld? 'gast' = registreren via welkom, nog zonder login. */
const huidigeId = () => lees('eigenaar') ?? 'gast';
const buddyVan = (id: string): NepBuddy => lees('nepBuddies')[id] ?? startStand(id);
const huidige = () => buddyVan(huidigeId());

async function bewaar(wijziging: Partial<NepBuddy>): Promise<void> {
  const id = huidigeId();
  const gelukt = await zet('nepBuddies', (oud) => ({ ...oud, [id]: { ...(oud[id] ?? startStand(id)), ...wijziging } }));
  if (!gelukt) throw new Error('bewaren');
}

/** Korte wachttijd zodat de nepservice aanvoelt als een server. */
function wachtEven(ms = 300): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function isBuddyGeactiveerd(gebruikerId: string): boolean {
  return buddyVan(gebruikerId).activatie.status === 'actief';
}

export async function vraagBuddyAccountAan(gegevens: BuddyRegistratieGegevens): Promise<BuddyResultaat<BuddyActivatie>> {
  await wachtEven(500);
  const { voornaam, vzw, gemeente, hulp, vrijeDagen } = gegevens;
  // Een nieuw account is vandaag gemaakt (en in de demo meteen bevestigd).
  const datum = overDagen(0);
  const activatie: BuddyActivatie = {
    status: 'inControle',
    stappen: [
      { id: 'account', status: 'klaar', datum },
      { id: 'email', status: 'klaar', datum },
      { id: 'controle', status: 'bezig' },
      { id: 'code', status: 'wacht' },
    ],
  };
  await bewaar({ activatie, profiel: { ...huidige().profiel, voornaam, vzw, gemeente, hulp, vrijeDagen } });
  return { ok: true, data: activatie };
}

export async function haalBuddyActivatie(): Promise<BuddyActivatie> {
  await wachtEven(150);
  return huidige().activatie;
}

export async function activeerBuddyAccount(code: string): Promise<BuddyResultaat<BuddyActivatie>> {
  await wachtEven(300);
  if (code.trim() !== DEMO_ACTIVATIECODE) return { ok: false, fout: 'codeOngeldig' };
  // Stappen die al klaar waren houden hun datum; de rest is vandaag klaar.
  const activatie: BuddyActivatie = {
    status: 'actief',
    stappen: huidige().activatie.stappen.map((stap) => ({ ...stap, status: 'klaar', datum: stap.datum ?? overDagen(0) })),
  };
  await bewaar({ activatie });
  return { ok: true, data: activatie };
}

/** Heeft de buddy de gedragscode al aanvaard? Zo niet, dan tonen we ze bij het eerste aanvaarden van een aanvraag. */
export function heeftGedragscodeAanvaard(): boolean {
  return huidige().gedragscodeAanvaard;
}

export async function aanvaardGedragscode(): Promise<{ ok: boolean }> {
  await wachtEven(150);
  await bewaar({ gedragscodeAanvaard: true });
  return { ok: true };
}

/** De nepaanvragen die deze buddy nog niet aanvaardde. */
const openAanvragen = () => nepAanvragen().filter(({ id }) => !huidige().aanvaard.some((a) => a.id === id));
const mijnAanvragen = () => [...voorbeeldHulp(), ...huidige().aanvaard];

export async function haalOpenAanvragen(): Promise<Aanvraag[]> {
  await wachtEven();
  return openAanvragen();
}

export async function haalMijnAanvragen(): Promise<Aanvraag[]> {
  await wachtEven();
  return mijnAanvragen();
}

export async function haalAanvraag(id: string): Promise<Aanvraag | undefined> {
  await wachtEven(150);
  return [...openAanvragen(), ...mijnAanvragen()].find((item) => item.id === id);
}

export async function aanvaardAanvraag(id: string): Promise<BuddyResultaat<Aanvraag>> {
  await wachtEven(500);
  const open = openAanvragen().find((aanvraag) => aanvraag.id === id);
  if (!open) return { ok: false, fout: 'aanvraagNietBeschikbaar' };

  const aanvaard: Aanvraag = { ...open, status: 'aanvaard', voornaam: 'Sarah' };
  await bewaar({ aanvaard: [...huidige().aanvaard, aanvaard] });
  return { ok: true, data: aanvaard };
}

export async function haalBerichten(aanvraagId: string): Promise<Bericht[]> {
  await wachtEven(150);
  return huidige().berichten[aanvraagId] ?? [];
}

export async function stuurBericht(aanvraagId: string, tekst: string): Promise<Bericht> {
  await wachtEven(150);
  const { berichten } = huidige();
  const bericht: Bericht = { id: `b${Date.now()}`, vanMij: true, tekst };
  await bewaar({ berichten: { ...berichten, [aanvraagId]: [...(berichten[aanvraagId] ?? []), bericht] } });
  return bericht;
}

export async function haalReviews(): Promise<Review[]> {
  await wachtEven();
  return reviews.map((review) => ({ ...review }));
}

export async function haalVzwNieuws(): Promise<VzwNieuws[]> {
  await wachtEven();
  return vzwNieuws.map((nieuws) => ({ ...nieuws }));
}

export async function markeerVzwNieuwsGelezen(id: string): Promise<boolean> {
  await wachtEven(150);
  const nieuws = vzwNieuws.find((item) => item.id === id);
  if (!nieuws) return false;
  nieuws.gelezen = true;
  return true;
}

export async function haalProfiel(): Promise<BuddyProfiel> {
  await wachtEven(150);
  return huidige().profiel;
}

export async function bewaarProfiel(profiel: BuddyProfiel): Promise<{ ok: boolean }> {
  await wachtEven();
  await bewaar({ profiel });
  return { ok: true };
}

/** Wist alles van deze buddy op de gsm. Het login-account zelf wist useAuth().verwijderAccount(). */
export async function wisBuddyGegevens(gebruikerId?: string): Promise<{ ok: boolean }> {
  return { ok: await zet('nepBuddies', ({ [gebruikerId ?? 'gast']: _weg, ...rest }) => rest) };
}
