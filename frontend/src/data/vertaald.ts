/** Tekst in de drie talen van de app (voor nepdata). De API zal later de tekst in de taal van de gebruiker sturen. */
import type { Taal } from '@/i18n';

export type Vertaald = Record<Taal, string>;

/** Korte schrijfwijze voor nepdata: v('Hallo', 'Bonjour', 'Hello'). */
export function v(nl: string, fr: string, en: string): Vertaald {
  return { nl, fr, en };
}

/** Dezelfde tekst in elke taal, bv. iets wat de gebruiker zelf typte. */
export function overal(tekst: string): Vertaald {
  return { nl: tekst, fr: tekst, en: tekst };
}
