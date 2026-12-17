/** Nepdata voor Home (V02): volgende taak, volgende afspraak en of er nieuwe meldingen zijn. */
// TODO backend: vervangen door de echte API (taken: GET /pregnancies/{id}/tasks; afspraken en meldingen: nog geen endpoint).

import type { Taal } from '@/i18n';
import { naarIso, plusDagen, vandaag } from '@/utils/datum';

/** Tekst in de drie talen van de app. De API zal later de tekst in de taal van de gebruiker sturen. */
export type Vertaald = Record<Taal, string>;

export type HomeTaak = {
  id: string;
  titel: Vertaald;
  /** Soort en wanneer, bv. "Medisch · tussen week 24 en 32". */
  uitleg: Vertaald;
};

export type HomeAfspraak = {
  id: string;
  /** "2026-12-22" */
  datum: string;
  /** "10:30" */
  uur: string;
  titel: Vertaald;
  /** Hoeveel vragen ze al klaarzette om mee te nemen (V06). */
  aantalVragen: number;
};

export type HomeData = {
  volgendeTaak: HomeTaak | null;
  volgendeAfspraak: HomeAfspraak | null;
  nieuweMeldingen: boolean;
};

/** Teksten uit het prototype V02. De afspraak ligt altijd over 5 dagen, zodat ze nooit voorbij is. */
export function nepHomeData(): HomeData {
  return {
    volgendeTaak: {
      id: 'nep-taak-kinkhoest',
      titel: {
        nl: 'Afspraak kinkhoestvaccin maken',
        fr: 'Prendre rendez-vous pour le vaccin coqueluche',
        en: 'Book your whooping cough vaccine',
      },
      uitleg: {
        nl: 'Medisch · tussen week 24 en 32',
        fr: 'Médical · entre la semaine 24 et 32',
        en: 'Medical · between week 24 and 32',
      },
    },
    volgendeAfspraak: {
      id: 'nep-afspraak-vroedvrouw',
      datum: naarIso(plusDagen(vandaag(), 5)),
      uur: '10:30',
      titel: { nl: 'Consultatie vroedvrouw', fr: 'Consultation sage-femme', en: 'Midwife appointment' },
      aantalVragen: 3,
    },
    nieuweMeldingen: true,
  };
}
