/** Rekenhulp voor de tijdlijn: taken per week groeperen, de volgende taak voor Home en de datum van een herinnering. */
import type { Taak } from '@/data/taken';
import { naarIso, plusDagen, vandaag, vanIso, ZWANGERSCHAP_DAGEN } from '@/utils/datum';
import { trimesterVan } from '@/utils/zwangerschapsweek';

export type WeekGroep = {
  weekVan: number;
  /** Bij "Week 6–8": 8. */
  weekTot?: number;
  trimester: 1 | 2 | 3;
  taken: Taak[];
  /** De groep van de huidige week (" · nu"). */
  nu: boolean;
};

/** Taken die op de tijdlijn horen: niet verborgen en niet enkel voor de checklist. */
export function opTijdlijn(taken: Taak[]): Taak[] {
  return taken.filter((t) => !t.verborgen && !t.enkelChecklist);
}

/**
 * Groepeert de taken per startweek, zoals in V03 ("Week 6–8", "Week 20 · nu").
 * Heeft elke taak van een groep een eindweek, dan toont de groep de vroegste ("Week 6–8").
 * Valt de huidige week in geen enkele groep, dan komt er een lege groep "Week x · nu" bij.
 */
export function groepeerPerWeek(taken: Taak[], huidigeWeek: number): WeekGroep[] {
  const perWeek = new Map<number, Taak[]>();
  for (const taak of opTijdlijn(taken)) {
    perWeek.set(taak.weekVan, [...(perWeek.get(taak.weekVan) ?? []), taak]);
  }

  const groepen: WeekGroep[] = [...perWeek.entries()].map(([weekVan, groepTaken]) => {
    const eindes = groepTaken.map((t) => t.weekTot);
    const weekTot = eindes.every((e) => e !== undefined) ? Math.min(...(eindes as number[])) : undefined;
    const nu = weekVan <= huidigeWeek && huidigeWeek <= (weekTot ?? weekVan);
    return { weekVan, weekTot, trimester: trimesterVan(weekVan), taken: groepTaken, nu };
  });

  if (!groepen.some((g) => g.nu)) {
    groepen.push({ weekVan: huidigeWeek, trimester: trimesterVan(huidigeWeek), taken: [], nu: true });
  }
  return groepen.sort((a, b) => a.weekVan - b.weekVan);
}

/** Taken die nu aan de beurt zijn, de vroegste eerst. Uitgestelde taken ("Later") slaan we over tot hun datum. */
function aanDeBeurt(taken: Taak[], huidigeWeek: number): Taak[] {
  const vandaagIso = naarIso(vandaag());
  return opTijdlijn(taken)
    .filter((t) => (t.weekTot ?? t.weekVan) >= huidigeWeek)
    .filter((t) => !t.uitgesteldTot || t.uitgesteldTot <= vandaagIso)
    .sort((a, b) => a.weekVan - b.weekVan);
}

/** De taak voor "Deze week" op Home: de eerste open taak die nog niet voorbij is. */
export function volgendeTaak(taken: Taak[], huidigeWeek: number): Taak | null {
  return aanDeBeurt(taken, huidigeWeek).find((t) => !t.klaar) ?? null;
}

/** De eerste drie taken voor Offline (V22). Ook wat klaar is, zodat een afgevinkte taak blijft staan. */
export function dezeWeek(taken: Taak[], huidigeWeek: number): Taak[] {
  return aanDeBeurt(taken, huidigeWeek).slice(0, 3);
}

/** De dag waarop een zwangerschapsweek begint, uit de uitgerekende datum. */
export function beginVanWeek(week: number, uitgerekend: string): Date {
  return plusDagen(vanIso(uitgerekend), week * 7 - ZWANGERSCHAP_DAGEN);
}

/**
 * Wanneer krijgt ze een herinnering? De eigen deadline, anders het begin van de startweek.
 * Geen herinnering (null) als de taak klaar is of de datum al voorbij is.
 */
export function herinneringVoor(taak: Taak, uitgerekend: string | null): string | null {
  if (taak.klaar) return null;
  if (taak.deadline) return taak.deadline;
  if (!uitgerekend) return null;
  const datum = beginVanWeek(taak.weekVan, uitgerekend);
  return datum >= vandaag() ? naarIso(datum) : null;
}
