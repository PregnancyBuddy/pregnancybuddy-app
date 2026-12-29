/**
 * De enige plek waar de app iets op de gsm bewaart. Alle sleutels staan in SLEUTELS.
 *
 * - veilig: in de sleutelhanger van de gsm (expo-secure-store), voor de token en alles wat persoonlijk of medisch is.
 * - normaal: in AsyncStorage, enkel voor app-voorkeuren.
 * - blijft: overleeft het afmelden (testaccounts en "zwangerschap afgesloten"). Al de rest wissen we bij afmelden.
 *
 * Schermen gebruiken useLokaal('sleutel'); services gebruiken lees() en zet().
 */
// GDPR: log hier nooit een waarde.

import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

import type { Afspraak } from '@/data/afspraken';
import type { Contact, ContactSoort } from '@/data/contacten';
import type { DagboekDag } from '@/data/dagboek';
import type { NaGeboorteTaak } from '@/data/naGeboorte';
import type { Taak } from '@/data/taken';
import type { Vraag } from '@/data/vragen';
import type { Taal } from '@/i18n';
import type { AgendaApp } from '@/services/agenda';
import type { Gebruiker } from '@/services/auth';
import type { Bericht } from '@/services/berichten';
import type { NepBuddy } from '@/services/buddy';
import type { Volglink } from '@/services/delen';
import type { Gezondheid } from '@/services/gezondheid';
import type { Aanvraag, AanvraagDetail } from '@/services/hulp';
import type { Zwangerschap } from '@/services/zwangerschap';

/** Een testaccount van de mock. Het wachtwoord staat enkel in de veilige opslag. */
export type NepAccount = { email: string; wachtwoord: string; actief: boolean; gebruiker: Gebruiker; verwijderd?: boolean };

/** Wat er met de zwangerschap gebeurde: afgesloten (V21) of de baby is geboren (V29). */
export type Fase = { soort: 'afgesloten' | 'geboren'; datum: string };

/** Hoeveel groter de tekst in de app is, bovenop de instelling van de gsm. */
export const TEKSTGROOTTES = { normaal: 1, groot: 1.15, extraGroot: 1.3 } as const;
export type Tekstgrootte = keyof typeof TEKSTGROOTTES;

export type Review = { sterren: number; tekst: string; verstuurd: boolean; probleem?: 'nietGekomen' | 'onveilig' | 'anders' };

export type Opslag = {
  token: string | null;
  /** Van wie de gegevens op deze gsm zijn: meldt iemand anders zich aan, dan wissen we ze eerst. */
  eigenaar: string | null;
  /** Laatst bekende gebruiker, om zonder internet toch te kunnen starten. */
  sessie: { gebruiker: Gebruiker; zwangerschap: Zwangerschap | null } | null;
  nepAccounts: NepAccount[];
  nepZwangerschappen: Record<string, Zwangerschap>;
  /** Per buddy: activatie, profiel, aanvaarde hulp en berichten. */
  nepBuddies: Record<string, NepBuddy>;
  fase: Record<string, Fase>;
  agenda: AgendaApp | null;
  /** null = nog nooit geladen. */
  afspraken: Afspraak[] | null;
  vragen: Vraag[] | null;
  /** Dagboek (V18), per dag: { "2026-12-24": … }. */
  dagboek: Record<string, DagboekDag>;
  /** Wat ze meldde als fout in een taak of artikel (V04, V19, V26). */
  foutmeldingen: { over: string; reden: string; datum: string }[];
  taakWijzigingen: Record<string, Partial<Taak>>;
  eigenTaken: Taak[];
  /** Laatste lijst van de server, om zonder internet te tonen (V22). `voor` = id van de zwangerschap. */
  bewaardeTaken: { voor: string; tijd: string; lijst: Taak[] } | null;
  /** Afgevinkt (of terug open) maar nog niet door de server bevestigd: { taakId: klaar }. */
  tikken: Record<string, boolean>;
  /** Afgevinkt na de geboorte (V29). */
  naGeboorte: NaGeboorteTaak[];
  nepGezondheid: Gezondheid | null;
  nepAanvragen: Aanvraag[] | null;
  aanvraagDetails: Record<string, AanvraagDetail>;
  reviews: Record<string, Review>;
  gesprekken: Record<string, Bericht[]>;
  postcode: string;
  /** Tekstgrootte in de app (V16). */
  tekstgrootte: Tekstgrootte;
  /** Gekozen taal, of null: dan volgen we de taal van de gsm. */
  taal: Taal | null;
  /** App vergrendelen met de code, vingerafdruk of het gezicht (V16). */
  slot: boolean;
  /** Geen woord "zwanger" op het vergrendelscherm (V16). */
  discreet: boolean;
  nieuwsbrief: boolean;
  meldingen: { email: boolean; bundel: boolean; week: boolean; dagen: 1 | 3 | 7 };
  /** Welke meldingen (V09) ze al zag. */
  meldingenGezien: string[];
  contacten: Partial<Record<ContactSoort, Contact>>;
  nepLinks: Volglink[] | null;
  /** Wie haar toestemming introk (V28), per gebruiker. */
  ingetrokken: Record<string, boolean>;
};

type Instelling<T> = { begin: T; veilig: boolean; blijft?: boolean };

const SLEUTELS: { [K in keyof Opslag]: Instelling<Opslag[K]> } = {
  token: { begin: null, veilig: true },
  eigenaar: { begin: null, veilig: true },
  sessie: { begin: null, veilig: true },
  // Enkel voor de mock: de "database" van de testaccounts.
  nepAccounts: { begin: [], veilig: true, blijft: true },
  nepZwangerschappen: { begin: {}, veilig: true, blijft: true },
  nepBuddies: { begin: {}, veilig: true, blijft: true },
  // TODO backend: geen endpoint om een zwangerschap af te sluiten of de geboorte te melden.
  fase: { begin: {}, veilig: true, blijft: true },
  // Met welke agenda-app gekoppeld (V08): de backend weet enkel of er een feed is.
  agenda: { begin: null, veilig: true },
  // TODO backend: geen endpoint voor eigen medische afspraken (V23).
  afspraken: { begin: null, veilig: true },
  // TODO backend: geen endpoint voor vragen voor de afspraak (V06).
  vragen: { begin: null, veilig: true },
  // TODO backend: geen endpoint voor het dagboek (V18).
  dagboek: { begin: {}, veilig: true },
  // TODO backend: geen endpoint om foute info te melden.
  foutmeldingen: { begin: [], veilig: true },
  // TODO backend: PATCH /tasks/{id} kent enkel "done", niet "later", "andere datum" en "niet voor mij".
  taakWijzigingen: { begin: {}, veilig: true },
  // TODO backend: geen endpoint voor eigen taken (V05).
  eigenTaken: { begin: [], veilig: true },
  bewaardeTaken: { begin: null, veilig: true },
  tikken: { begin: {}, veilig: true },
  // TODO backend: geen taken voor na de geboorte.
  naGeboorte: { begin: [], veilig: true },
  // Enkel voor de mock: in API-modus staat dit op de server (GET /me/health-settings).
  nepGezondheid: { begin: null, veilig: true },
  // Enkel voor de mock: in API-modus komen de aanvragen van GET /me/help-requests.
  nepAanvragen: { begin: null, veilig: true },
  // TODO backend: GET /me/help-requests geeft enkel slot_id, dus het gekozen uur onthouden we zelf.
  aanvraagDetails: { begin: {}, veilig: true },
  // TODO backend: geen endpoint voor reviews (V12).
  reviews: { begin: {}, veilig: true },
  // TODO backend: geen endpoint voor berichten (V25, V31).
  gesprekken: { begin: {}, veilig: true },
  postcode: { begin: '', veilig: true },
  tekstgrootte: { begin: 'normaal', veilig: false, blijft: true },
  taal: { begin: null, veilig: false, blijft: true },
  slot: { begin: false, veilig: true },
  // TODO backend: geen endpoint voor meldingen, e-mailvoorkeuren of de nieuwsbrief. De app stuurt nog niets.
  discreet: { begin: true, veilig: false },
  nieuwsbrief: { begin: false, veilig: false },
  meldingen: { begin: { email: false, bundel: true, week: false, dagen: 3 }, veilig: false },
  meldingenGezien: { begin: [], veilig: true },
  // TODO backend: geen endpoint voor contacten (V24).
  contacten: { begin: {}, veilig: true },
  // Enkel voor de mock: in API-modus komen de links van GET /pregnancies/{id}/follow-links.
  nepLinks: { begin: null, veilig: true },
  // TODO backend: geen endpoint om de toestemming in te trekken.
  ingetrokken: { begin: {}, veilig: true, blijft: true },
};

const NAMEN = Object.keys(SLEUTELS) as (keyof Opslag)[];

// ---------------------------------------------------------------------------
// Lezen en schrijven op de gsm

const WEB = Platform.OS === 'web';
/** Op het web (enkel om te testen) gebruiken we sessionStorage: weg zodra je het tabblad sluit. */
const web = WEB && typeof sessionStorage !== 'undefined' ? sessionStorage : null;

const VOOR = 'pb.';
/** iOS bewaart de sleutelhanger ook na het verwijderen van de app. Met dit merkteken merken we een nieuwe installatie. */
const GEINSTALLEERD = `${VOOR}geinstalleerd`;

/** De sleutelhanger laat ongeveer 2 kB per waarde toe. Langere tekst (bv. het dagboek) knippen we in stukken. */
const STUK = 1800;
/** Waar de stukken staan. `bezig` = een nieuwe versie die nog niet volledig geschreven is. */
type Index = { versie: 'a' | 'b'; aantal: number; bezig?: Index };

/** Alles buiten gewone letters wordt \uXXXX: zo is 1 teken altijd 1 byte en breken we geen emoji in twee. */
const naarAscii = (tekst: string) =>
  tekst.replace(/[^\x20-\x7e]/g, (c) => `\\u${c.charCodeAt(0).toString(16).padStart(4, '0')}`);

async function leesIndex(naam: string): Promise<Index | null> {
  const ruw = await SecureStore.getItemAsync(`${VOOR}${naam}`);
  try {
    return ruw ? (JSON.parse(ruw) as Index) : null;
  } catch {
    return null;
  }
}

async function wisStukken(naam: string, index: Index): Promise<void> {
  for (let i = 0; i < index.aantal; i++) await SecureStore.deleteItemAsync(`${VOOR}${naam}.${index.versie}.${i}`);
  if (index.bezig) await wisStukken(naam, index.bezig);
}

async function schrijfVeilig(naam: string, json: string): Promise<void> {
  const tekst = naarAscii(json);
  const oud = await leesIndex(naam);
  const nieuw: Index = { versie: oud?.versie === 'a' ? 'b' : 'a', aantal: Math.ceil(tekst.length / STUK) };
  // Eerst noteren wat we gaan schrijven: zo vinden we bij het wissen ook de stukken van een mislukte poging terug.
  if (oud?.bezig) await wisStukken(naam, oud.bezig);
  await SecureStore.setItemAsync(`${VOOR}${naam}`, JSON.stringify({ versie: 'a', aantal: 0, ...oud, bezig: nieuw }));
  for (let i = 0; i < nieuw.aantal; i++) {
    await SecureStore.setItemAsync(`${VOOR}${naam}.${nieuw.versie}.${i}`, tekst.slice(i * STUK, (i + 1) * STUK));
  }
  // Pas nu wijst de index naar de nieuwe versie. Stopt de app halverwege, dan blijft de oude versie heel.
  await SecureStore.setItemAsync(`${VOOR}${naam}`, JSON.stringify(nieuw));
  if (oud) await wisStukken(naam, { versie: oud.versie, aantal: oud.aantal });
}

async function leesVeilig(naam: string): Promise<string | null> {
  const index = await leesIndex(naam);
  if (!index?.aantal) return null;
  let tekst = '';
  for (let i = 0; i < index.aantal; i++) {
    const stuk = await SecureStore.getItemAsync(`${VOOR}${naam}.${index.versie}.${i}`);
    if (stuk === null) return null;
    tekst += stuk;
  }
  return tekst;
}

async function wisVeilig(naam: string): Promise<void> {
  const index = await leesIndex(naam);
  await SecureStore.deleteItemAsync(`${VOOR}${naam}`);
  if (index) await wisStukken(naam, index);
}

async function schrijf(naam: keyof Opslag, waarde: unknown): Promise<void> {
  const json = JSON.stringify(waarde);
  if (WEB) web?.setItem(VOOR + naam, json);
  else if (SLEUTELS[naam].veilig) await schrijfVeilig(naam, json);
  else await AsyncStorage.setItem(VOOR + naam, json);
}

async function haal(naam: keyof Opslag): Promise<string | null> {
  if (WEB) return web?.getItem(VOOR + naam) ?? null;
  return SLEUTELS[naam].veilig ? leesVeilig(naam) : AsyncStorage.getItem(VOOR + naam);
}

async function verwijder(naam: keyof Opslag): Promise<void> {
  if (WEB) web?.removeItem(VOOR + naam);
  else if (SLEUTELS[naam].veilig) await wisVeilig(naam);
  else await AsyncStorage.removeItem(VOOR + naam);
}

// ---------------------------------------------------------------------------
// Wat de rest van de app gebruikt

/** Alles staat ook in het geheugen: zo lezen schermen meteen, zonder te wachten. */
const geheugen = Object.fromEntries(NAMEN.map((n) => [n, SLEUTELS[n].begin])) as Opslag;
const luisteraars = new Set<() => void>();
const meld = () => luisteraars.forEach((l) => l());

/** Schrijven gebeurt één voor één, zodat een snelle tweede wijziging nooit door een trage eerste overschreven wordt. */
let rij: Promise<unknown> = Promise.resolve();
function inRij(taak: () => Promise<void>): Promise<boolean> {
  const klaar = rij.then(taak).then(
    () => true,
    () => false,
  );
  rij = klaar;
  return klaar;
}

/** Laadt alles van de gsm in het geheugen. Eén keer, bij het opstarten (useAuth). */
export async function laadOpslag(): Promise<void> {
  if (!WEB) {
    const bekend = await AsyncStorage.getItem(GEINSTALLEERD).catch(() => null);
    if (!bekend) {
      for (const naam of NAMEN) await verwijder(naam).catch(() => undefined);
      await AsyncStorage.setItem(GEINSTALLEERD, 'ja').catch(() => undefined);
    }
  }
  await Promise.all(
    NAMEN.map(async (naam) => {
      try {
        const json = await haal(naam);
        if (json !== null) Object.assign(geheugen, { [naam]: JSON.parse(json) });
      } catch {
        // Onleesbaar (bv. na een nieuwe gsm): dan starten we met de beginwaarde.
      }
    }),
  );
  meld();
}

export function lees<K extends keyof Opslag>(naam: K): Opslag[K] {
  return geheugen[naam];
}

/** Past een waarde aan en bewaart ze. Geeft false als het bewaren op de gsm niet lukte. */
export function zet<K extends keyof Opslag>(naam: K, waarde: Opslag[K] | ((oud: Opslag[K]) => Opslag[K])): Promise<boolean> {
  const nieuw = typeof waarde === 'function' ? (waarde as (oud: Opslag[K]) => Opslag[K])(geheugen[naam]) : waarde;
  geheugen[naam] = nieuw;
  meld();
  return inRij(() => schrijf(naam, nieuw));
}

/** Alles wat van haar op deze gsm staat, voor "Mijn gegevens downloaden" (V28). Zonder token en zonder testaccounts. */
export function exporteer(): Partial<Opslag> {
  const nooit: (keyof Opslag)[] = ['token', 'eigenaar', 'nepAccounts', 'nepZwangerschappen', 'nepBuddies', 'fase', 'ingetrokken'];
  return Object.fromEntries(NAMEN.filter((n) => !nooit.includes(n)).map((n) => [n, geheugen[n]]));
}

/** Wist alle persoonlijke gegevens (afmelden, account verwijderen). Wat op "blijft" staat, blijft. */
export async function wisPersoonlijk(behoud: (keyof Opslag)[] = []): Promise<boolean> {
  const weg = NAMEN.filter((n) => !SLEUTELS[n].blijft && !behoud.includes(n));
  for (const naam of weg) Object.assign(geheugen, { [naam]: SLEUTELS[naam].begin });
  meld();
  const gelukt = await Promise.all(weg.map((naam) => inRij(() => verwijder(naam))));
  return gelukt.every(Boolean);
}

/** Enkel voor het dev-scherm: ook de testaccounts en de afgesloten zwangerschappen weg. */
export async function wisAlles(): Promise<void> {
  await wisPersoonlijk();
  for (const naam of NAMEN) Object.assign(geheugen, { [naam]: SLEUTELS[naam].begin });
  meld();
  await Promise.all(NAMEN.map((naam) => inRij(() => verwijder(naam))));
}

export function luister(functie: () => void): () => void {
  luisteraars.add(functie);
  return () => luisteraars.delete(functie);
}
