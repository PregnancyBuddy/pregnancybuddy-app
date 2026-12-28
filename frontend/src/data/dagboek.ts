/** Dagboek (V18): de keuzes van één dag. */
export const STEMMINGEN = ['goed', 'oke', 'moe', 'nietGoed'] as const;
export type Stemming = (typeof STEMMINGEN)[number];

export const MERKBAAR = ['misselijk', 'moe', 'rugpijn', 'slechtGeslapen', 'krampen', 'hoofdpijn', 'gespannen'] as const;
export type Merkbaar = (typeof MERKBAAR)[number];

/** Hierbij tonen we de link naar Alarmsignalen (V07). */
export const MET_ALARM: readonly Merkbaar[] = ['krampen', 'hoofdpijn'];

export type DagboekDag = {
  stemming: Stemming;
  merk: Merkbaar[];
  /** "Bespreken op mijn volgende afspraak": staat dan bij Mijn vragen (V06). */
  bespreken: boolean;
};

export const STEMMING_KLEUR: Record<Stemming, string> = {
  goed: '#1D6F6C',
  oke: '#5B3FA0',
  moe: '#2F5DA8',
  nietGoed: '#B32D64',
};
