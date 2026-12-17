/** Nepdata voor Mijn afspraken (V23) en de afspraakkaart op Home. */
// TODO backend: er is nog geen endpoint voor afspraken.

import { naarIso, plusDagen, vandaag } from '@/utils/datum';

import { v, type Vertaald } from './vertaald';

/** "Soort afspraak" in V23. */
export const SOORTEN = ['vroedvrouw', 'gynaecoloog', 'echo', 'bloedafname', 'andere'] as const;
export type Soort = (typeof SOORTEN)[number];

export type Afspraak = {
  id: string;
  /** "2026-12-22" */
  datum: string;
  /** "10:30" */
  uur: string;
  soort: Soort;
  /** Eigen titel; zonder titel tonen we de naam van de soort (bv. "Consultatie vroedvrouw"). */
  titel?: Vertaald;
  /** "Waar?", vrij getypt door de gebruiker. */
  waar?: string;
  /** Hoeveel vragen ze al klaarzette om mee te nemen. */
  aantalVragen: number;
};

/** De twee afspraken uit V23. Ze liggen altijd in de toekomst (over 5 en 26 dagen). */
export function nepAfspraken(): Afspraak[] {
  return [
    {
      id: 'nep-afspraak-vroedvrouw',
      datum: naarIso(plusDagen(vandaag(), 5)),
      uur: '10:30',
      soort: 'vroedvrouw',
      waar: 'Praktijk De Wieg',
      aantalVragen: 3,
    },
    {
      id: 'nep-afspraak-bloed',
      datum: naarIso(plusDagen(vandaag(), 26)),
      uur: '08:15',
      soort: 'bloedafname',
      titel: v('Derde bloedafname', 'Troisième prise de sang', 'Third blood test'),
      waar: 'Labo ziekenhuis',
      aantalVragen: 0,
    },
  ];
}
