/** Servicelaag van het beheer: de schermen halen hun data enkel hier op. Voorlopig demodata (zie mocks/beheerder.ts). */
// TODO backend: vervang de inhoud van haalBeheerData door echte calls. De types blijven dezelfde, dus de schermen ook.
// GDPR: deze types bevatten bewust geen adressen of gezondheidsgegevens van mama's. Voeg die hier niet toe.

import { mockBeheerData } from '@/mocks/beheerder';

export type SoortHulp = 'Boodschappen' | 'Begeleiding' | 'Poetsen';

/** Een buddy die zich aanmeldde en nog erkend moet worden. Datums zijn altijd "2026-12-15". */
export type Erkenning = {
  id: string;
  naam: string;
  vzw: string;
  aangemeld: string;
  /** Heeft de beheerder de vzw gebeld en klopt het? */
  bijVzwBevestigd: boolean;
  status: 'in_afwachting' | 'erkend' | 'geweigerd';
};

type MeldingBasis = {
  id: string;
  titel: string;
  toelichting: string;
  /** null = anoniem gemeld. */
  gemeldDoor: string | null;
  datum: string;
  dringend: boolean;
  status: 'open' | 'afgesloten';
  /** Hoe de beheerder de melding afsloot. */
  uitkomst?: 'buddy_geblokkeerd' | 'afgesloten';
  /** De buddy kreeg al een waarschuwing voor deze melding. */
  gewaarschuwd?: boolean;
};

/** Een melding gaat over een buddy of over een taak. */
export type Melding = MeldingBasis &
  ({ onderwerp: 'buddy'; buddy: string; soortHulp: SoortHulp } | { onderwerp: 'taak'; taakId: string });

export type TaakCategorie = 'Medisch' | 'Administratie' | 'Werk en verlof' | 'Ziekenhuistas';
export type Gewest = 'Heel België' | 'Vlaanderen' | 'Brussel' | 'Wallonië';

export type BeheerTaak = {
  id: string;
  titel: string;
  categorie: TaakCategorie;
  weekVan: number;
  weekTot: number;
  gewest: Gewest;
  uitleg: string;
  bron: string;
  nagekekenOp: string | null;
  status: 'concept' | 'bij_vroedvrouw' | 'nagekeken';
  /** Staat de taak aan? Ze is pas zichtbaar in de app als ze ook nagekeken is. */
  actief: boolean;
};

export type Hulpaanvraag = {
  id: string;
  datum: string;
  soortHulp: SoortHulp;
  gemeente: string;
  /** null = nog geen buddy gevonden. */
  buddy: string | null;
  status: 'open' | 'aanvaard' | 'voltooid' | 'no_show';
};

export type BeheerStatistieken = {
  actieveMamas: number;
  nieuweMamasDezeMaand: number;
  erkendeBuddys: number;
  nieuweBuddysDezeMaand: number;
  /** week = weeknummer van het jaar. */
  aanvragenPerWeek: { week: number; aantal: number }[];
  soortHulp: { soort: SoortHulp; aantal: number }[];
};

/** GDPR: "wie" is een buddy of beheerder; een mama staat er enkel als "Een mama". */
export type Activiteit = { id: string; datum: string; wie: string; actie: string; over: string };

export type BeheerData = {
  erkenningen: Erkenning[];
  meldingen: Melding[];
  taken: BeheerTaak[];
  hulpaanvragen: Hulpaanvraag[];
  statistieken: BeheerStatistieken;
  activiteit: Activiteit[];
};

const wachtEven = () => new Promise((resolve) => setTimeout(resolve, 300));

export async function haalBeheerData(): Promise<BeheerData> {
  await wachtEven();
  return mockBeheerData;
}
