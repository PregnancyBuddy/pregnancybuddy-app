/** Datumopmaak die alleen de buddyschermen gebruiken, met dezelfde taalinstelling als de rest van de app. */
import { vanIso } from '@/utils/datum';

const DATUM_LOCALE: Record<string, string> = { nl: 'nl-BE', fr: 'fr-BE', en: 'en-GB' };

/** Taalcode van de app → locale voor Intl, bv. "nl" → "nl-BE". */
export function buddyLocale(taal: string): string {
  return DATUM_LOCALE[taal] ?? 'nl-BE';
}

/** Korte buddy-datum, bv. "do 10 dec". */
export function buddyKorteDatum(iso: string, taal: string): string {
  return vanIso(iso)
    .toLocaleDateString(buddyLocale(taal), { weekday: 'short', day: 'numeric', month: 'short' })
    .replace(/\./g, '');
}

/** Dag en korte maand, bv. "10 dec". */
export function dagMaand(iso: string, taal: string): string {
  return vanIso(iso).toLocaleDateString(buddyLocale(taal), { day: 'numeric', month: 'short' }).replace(/\./g, '');
}
