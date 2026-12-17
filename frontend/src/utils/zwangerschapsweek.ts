/** Berekeningen voor Home (V02): week, trimester, weken te gaan, fruit en volgende mijlpaal, uit de uitgerekende datum. */
import { dagenTussen, vandaag, vanIso, ZWANGERSCHAP_DAGEN } from './datum';

export const TOTAAL_WEKEN = 40;

/** Fruit om de grootte van het kindje te tonen, met de laatste week waarin het past (zoals in het prototype). */
export const FRUIT = [
  { totWeek: 5, naam: 'maanzaad' },
  { totWeek: 8, naam: 'framboos' },
  { totWeek: 10, naam: 'kers' },
  { totWeek: 13, naam: 'limoen' },
  { totWeek: 16, naam: 'appel' },
  { totWeek: 20, naam: 'granaatappel' },
  { totWeek: 24, naam: 'grapefruit' },
  { totWeek: 28, naam: 'bloemkool' },
  { totWeek: 32, naam: 'kool' },
  { totWeek: 36, naam: 'meloen' },
  { totWeek: 41, naam: 'watermeloen' },
] as const;
export type FruitNaam = (typeof FRUIT)[number]['naam'];

/** Mijlpalen per week (namen staan in de vertaalbestanden onder home.mijlpaal). */
export const MIJLPALEN = [
  { week: 12, naam: 'eersteEcho' },
  { week: 20, naam: 'tweedeEcho' },
  { week: 24, naam: 'suikertest' },
  { week: 28, naam: 'kinkhoestvaccin' },
  { week: 32, naam: 'derdeEcho' },
  { week: 36, naam: 'ziekenhuistas' },
  { week: 40, naam: 'uitgerekend' },
] as const;
export type Mijlpaal = (typeof MIJLPALEN)[number];

export type Voortgang = {
  /** Week 1-40: het aantal voltooide weken, zoals "Week 20 van 40" in het prototype. */
  week: number;
  trimester: 1 | 2 | 3;
  wekenTeGaan: number;
  fruit: FruitNaam;
  volgendeMijlpaal: Mijlpaal;
  /** Over hoeveel weken die mijlpaal komt (0 = deze week). */
  wekenTotMijlpaal: number;
};

/** Laatste week van elk trimester: 1ste t/m week 13, 2de t/m week 27, 3de t/m week 40. */
export const TRIMESTER_EINDE = [13, 27, 40] as const;

export function trimesterVan(week: number): 1 | 2 | 3 {
  return week <= 13 ? 1 : week <= 27 ? 2 : 3;
}

/** Alles voor de paarse kaart op Home, uit "2027-04-15". `nu` is enkel om te testen. */
export function berekenVoortgang(uitgerekend: string, nu: Date = vandaag()): Voortgang {
  const dagenTeGaan = dagenTussen(nu, vanIso(uitgerekend));
  const dagenZwanger = ZWANGERSCHAP_DAGEN - dagenTeGaan;
  const week = Math.min(TOTAAL_WEKEN, Math.max(1, Math.floor(dagenZwanger / 7)));
  const trimester = trimesterVan(week);
  const fruit = FRUIT.find((f) => week <= f.totWeek)?.naam ?? 'watermeloen';
  const volgendeMijlpaal = MIJLPALEN.find((m) => m.week > week) ?? MIJLPALEN[MIJLPALEN.length - 1];

  return {
    week,
    trimester,
    wekenTeGaan: Math.max(0, Math.ceil(dagenTeGaan / 7)),
    fruit,
    volgendeMijlpaal,
    wekenTotMijlpaal: Math.max(0, volgendeMijlpaal.week - week),
  };
}

/** Goedemorgen (tot 12 u), goedemiddag (tot 18 u) of goedenavond. */
export function dagdeel(uur: number = new Date().getHours()): 'ochtend' | 'middag' | 'avond' {
  if (uur < 12) return 'ochtend';
  if (uur < 18) return 'middag';
  return 'avond';
}
