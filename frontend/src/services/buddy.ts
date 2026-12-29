/** Tijdelijke buddyservice met nepdata. Vervang de mockfuncties later door backendaanroepen. */
// Deze functies doen geen netwerkverkeer en bewaren niets buiten het geheugen van de app.
// GDPR: log hier nooit namen, adressen of berichten in de console.

import { naarIso } from '@/utils/datum';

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

const aanvragen: Aanvraag[] = [
  {
    id: '1',
    soort: 'boodschappen',
    trimester: 2,
    datum: '2026-12-10',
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
    datum: '2026-12-14',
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
    datum: '2026-12-19',
    van: '10:00',
    tot: '12:00',
    gemeente: 'Anderlecht',
    omschrijving: 'Badkamer en keuken, ik kan zelf niet meer goed bukken.',
    status: 'open',
  },
];

const mijnAanvragen: Aanvraag[] = [
  {
    id: '4',
    soort: 'boodschappen',
    trimester: 2,
    datum: '2026-12-10',
    van: '14:00',
    tot: '16:00',
    gemeente: 'Anderlecht',
    omschrijving: 'Boodschappen bij de supermarkt om de hoek, ongeveer 2 tassen.',
    status: 'aanvaard',
    voornaam: 'Sarah',
  },
];

const berichten: Record<string, Bericht[]> = {
  '4': [
    { id: 'b1', vanMij: true, tekst: 'Hallo Sarah! Ik kom donderdag om 14:00. Welke winkel?' },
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

let profiel: BuddyProfiel = {
  voornaam: 'Youssef',
  gemeente: 'Anderlecht',
  vzw: 'Partner-vzw A',
  erkendOp: '2026-11-24',
  hulp: ['boodschappen', 'begeleiding'],
  vrijeDagen: [0, 3, 5],
};

/** Startstand van de demo-activatie; ook gebruikt na het (nep-)verwijderen van het account. */
function startActivatie(): BuddyActivatie {
  return {
    status: 'inControle',
    stappen: [
      { id: 'account', status: 'klaar', datum: '2026-11-26' },
      { id: 'email', status: 'klaar', datum: '2026-11-26' },
      { id: 'controle', status: 'bezig' },
      { id: 'code', status: 'wacht' },
    ],
  };
}

let activatie: BuddyActivatie = startActivatie();

let volgendBerichtId = 3;
// Demo: akkoord met de gedragscode leeft alleen zolang deze app-sessie actief is.
let gedragscodeAanvaard = false;

/** Korte wachttijd zodat de nepservice aanvoelt als een server. */
function wachtEven(ms = 300): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function kopieerActivatie(): BuddyActivatie {
  return { ...activatie, stappen: activatie.stappen.map((stap) => ({ ...stap })) };
}

/** Demo-activatie leeft alleen zolang deze app-sessie actief is. */
export function isBuddyGeactiveerd(): boolean {
  return activatie.status === 'actief';
}

export async function vraagBuddyAccountAan(gegevens: BuddyRegistratieGegevens): Promise<BuddyResultaat<BuddyActivatie>> {
  await wachtEven(500);
  profiel = {
    ...profiel,
    voornaam: gegevens.voornaam,
    vzw: gegevens.vzw,
    gemeente: gegevens.gemeente,
    hulp: [...gegevens.hulp],
    vrijeDagen: [...gegevens.vrijeDagen],
  };
  // Een nieuw account is vandaag gemaakt (en in de demo meteen bevestigd).
  const vandaag = naarIso(new Date());
  activatie = {
    status: 'inControle',
    stappen: [
      { id: 'account', status: 'klaar', datum: vandaag },
      { id: 'email', status: 'klaar', datum: vandaag },
      { id: 'controle', status: 'bezig' },
      { id: 'code', status: 'wacht' },
    ],
  };
  return { ok: true, data: kopieerActivatie() };
}

export async function haalBuddyActivatie(): Promise<BuddyActivatie> {
  await wachtEven(150);
  return kopieerActivatie();
}

export async function activeerBuddyAccount(code: string): Promise<BuddyResultaat<BuddyActivatie>> {
  await wachtEven(300);
  if (code.trim() !== DEMO_ACTIVATIECODE) return { ok: false, fout: 'codeOngeldig' };
  // Stappen die al klaar waren houden hun datum; de rest is vandaag klaar.
  const vandaag = naarIso(new Date());
  activatie = {
    status: 'actief',
    stappen: activatie.stappen.map((stap) => ({ ...stap, status: 'klaar', datum: stap.datum ?? vandaag })),
  };
  return { ok: true, data: kopieerActivatie() };
}

/** Heeft de buddy de gedragscode al aanvaard? Zo niet, dan tonen we ze bij het eerste aanvaarden van een aanvraag. */
export function heeftGedragscodeAanvaard(): boolean {
  return gedragscodeAanvaard;
}

export async function aanvaardGedragscode(): Promise<{ ok: boolean }> {
  await wachtEven(150);
  gedragscodeAanvaard = true;
  return { ok: true };
}

export async function haalOpenAanvragen(): Promise<Aanvraag[]> {
  await wachtEven();
  return aanvragen.filter((aanvraag) => aanvraag.status === 'open').map((aanvraag) => ({ ...aanvraag }));
}

export async function haalMijnAanvragen(): Promise<Aanvraag[]> {
  await wachtEven();
  return mijnAanvragen.map((aanvraag) => ({ ...aanvraag }));
}

export async function haalAanvraag(id: string): Promise<Aanvraag | undefined> {
  await wachtEven(150);
  const aanvraag = [...aanvragen, ...mijnAanvragen].find((item) => item.id === id);
  return aanvraag ? { ...aanvraag } : undefined;
}

export async function aanvaardAanvraag(id: string): Promise<BuddyResultaat<Aanvraag>> {
  await wachtEven(500);
  const index = aanvragen.findIndex((aanvraag) => aanvraag.id === id && aanvraag.status === 'open');
  if (index < 0) return { ok: false, fout: 'aanvraagNietBeschikbaar' };

  const [aanvaard] = aanvragen.splice(index, 1);
  const mijnAanvraag: Aanvraag = { ...aanvaard, status: 'aanvaard', voornaam: 'Sarah' };
  mijnAanvragen.push(mijnAanvraag);
  return { ok: true, data: { ...mijnAanvraag } };
}

export async function haalBerichten(aanvraagId: string): Promise<Bericht[]> {
  await wachtEven(150);
  return (berichten[aanvraagId] ?? []).map((bericht) => ({ ...bericht }));
}

export async function stuurBericht(aanvraagId: string, tekst: string): Promise<Bericht> {
  await wachtEven(150);
  const bericht: Bericht = { id: `b${volgendBerichtId++}`, vanMij: true, tekst };
  berichten[aanvraagId] = [...(berichten[aanvraagId] ?? []), bericht];
  return { ...bericht };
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
  return { ...profiel, hulp: [...profiel.hulp], vrijeDagen: [...profiel.vrijeDagen] };
}

export async function bewaarProfiel(nieuw: BuddyProfiel): Promise<{ ok: boolean }> {
  await wachtEven();
  profiel = { ...nieuw, hulp: [...nieuw.hulp], vrijeDagen: [...nieuw.vrijeDagen] };
  return { ok: true };
}

/**
 * Demo: "verwijdert" het buddyaccount door de nepgegevens terug op de startstand te zetten
 * (activatie opnieuw in controle, gedragscode opnieuw te aanvaarden). Het login-account zelf blijft bestaan.
 */
export async function verwijderBuddyAccount(): Promise<{ ok: boolean }> {
  await wachtEven();
  activatie = startActivatie();
  gedragscodeAanvaard = false;
  return { ok: true };
}
