/** Datumopmaak voor de buddyschermen, met dezelfde taalinstelling als de rest van de app. */
import { vanIso } from '@/utils/datum';

const DATUM_LOCALE: Record<string, string> = { nl: 'nl-BE', fr: 'fr-BE', en: 'en-GB' };

/** Taalcode van de app → locale voor Intl, bv. "nl" → "nl-BE". */
export function buddyLocale(taal: string): string {
  return DATUM_LOCALE[taal] ?? 'nl-BE';
}

/** Dag en volledige maand, bv. "26 november", "26 novembre", "26 November". */
export function dagEnMaand(iso: string, taal: string): string {
  return vanIso(iso).toLocaleDateString(buddyLocale(taal), { day: 'numeric', month: 'long' });
}
