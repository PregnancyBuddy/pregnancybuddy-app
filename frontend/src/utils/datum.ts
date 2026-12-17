/** Datumhulp: "dd / mm / jjjj" lezen en tonen, dagen optellen en de uitgerekende datum uit de laatste menstruatie. */

/** Een zwangerschap duurt gemiddeld 280 dagen (40 weken) vanaf de eerste dag van de laatste menstruatie. */
export const ZWANGERSCHAP_DAGEN = 280;

/** Vandaag om middernacht (lokale tijd), zodat we in hele dagen rekenen. */
export function vandaag(): Date {
  const nu = new Date();
  return new Date(nu.getFullYear(), nu.getMonth(), nu.getDate());
}

export function plusDagen(datum: Date, dagen: number): Date {
  return new Date(datum.getFullYear(), datum.getMonth(), datum.getDate() + dagen);
}

/** Aantal hele dagen van a naar b (negatief als b vóór a ligt). */
export function dagenTussen(a: Date, b: Date): number {
  return Math.round((b.getTime() - a.getTime()) / 86_400_000);
}

/** Date → "2027-04-15", het formaat van de backend (zonder tijdzone-verschuiving). */
export function naarIso(datum: Date): string {
  const mm = String(datum.getMonth() + 1).padStart(2, '0');
  const dd = String(datum.getDate()).padStart(2, '0');
  return `${datum.getFullYear()}-${mm}-${dd}`;
}

/** "2027-04-15" → Date (lokale middernacht). */
export function vanIso(iso: string): Date {
  const [jaar, maand, dag] = iso.split('-').map(Number);
  return new Date(jaar, maand - 1, dag);
}

/** Wat je typt ("15042027") wordt "15 / 04 / 2027", zoals in het prototype. */
export function maskeerDatum(invoer: string): string {
  const cijfers = invoer.replace(/\D/g, '').slice(0, 8);
  return [cijfers.slice(0, 2), cijfers.slice(2, 4), cijfers.slice(4)].filter(Boolean).join(' / ');
}

/** "15 / 04 / 2027" → Date, of null als de datum niet bestaat (bv. 31 / 02). */
export function leesDatum(tekst: string): Date | null {
  const cijfers = tekst.replace(/\D/g, '');
  if (cijfers.length !== 8) return null;
  const dag = Number(cijfers.slice(0, 2));
  const maand = Number(cijfers.slice(2, 4));
  const jaar = Number(cijfers.slice(4));
  const datum = new Date(jaar, maand - 1, dag);
  // new Date(2027, 1, 31) wordt 3 maart: dan bestond de datum niet.
  return datum.getDate() === dag && datum.getMonth() === maand - 1 ? datum : null;
}

/** Uitgerekende datum = eerste dag van de laatste menstruatie + 280 dagen. */
export function uitgerekendVanMenstruatie(laatsteMenstruatie: Date): Date {
  return plusDagen(laatsteMenstruatie, ZWANGERSCHAP_DAGEN);
}

/** Taal van de app → taal voor datums: Belgisch Nederlands en Frans, Brits Engels (dag vóór maand). */
const DATUM_TAAL: Record<string, string> = { nl: 'nl-BE', fr: 'fr-BE', en: 'en-GB' };

function taalVoorDatum(taal: string): string {
  return DATUM_TAAL[taal] ?? 'nl-BE';
}

/** "15 apr 2027" in de taal van de app. */
export function korteDatum(iso: string, taal: string): string {
  return vanIso(iso).toLocaleDateString(taalVoorDatum(taal), { day: 'numeric', month: 'short', year: 'numeric' });
}

/** Maand in 3 hoofdletters, zoals op de afspraakkaart: "DEC". */
export function korteMaand(iso: string, taal: string): string {
  return vanIso(iso)
    .toLocaleDateString(taalVoorDatum(taal), { month: 'short' })
    .replace('.', '')
    .slice(0, 3)
    .toUpperCase();
}

/** "21 december" (zonder jaar), bv. voor een herinnering. */
export function langeDatum(iso: string, taal: string): string {
  return vanIso(iso).toLocaleDateString(taalVoorDatum(taal), { day: 'numeric', month: 'long' });
}

/** "donderdag 26 november" → met een hoofdletter, bv. boven het dagboek. */
export function dagTekst(iso: string, taal: string): string {
  const dag = vanIso(iso).toLocaleDateString(DATUM_TAAL[taal] ?? 'nl-BE', { weekday: 'long', day: 'numeric', month: 'long' });
  return dag.charAt(0).toUpperCase() + dag.slice(1);
}

/** Korte weekdag met een hoofdletter, zoals in "Di 10:30". */
export function korteWeekdag(iso: string, taal: string): string {
  const dag = vanIso(iso).toLocaleDateString(taalVoorDatum(taal), { weekday: 'short' }).replace('.', '');
  return dag.charAt(0).toUpperCase() + dag.slice(1);
}

/** Korte buddy-datum, bv. "do 10 dec". */
export function buddyKorteDatum(iso: string, taal: string): string {
  return vanIso(iso)
    .toLocaleDateString(taalVoorDatum(taal), { weekday: 'short', day: 'numeric', month: 'short' })
    .replace(/\./g, '');
}

/** Lange buddy-datum, bv. "donderdag 10 december". */
export function buddyLangeDatum(iso: string, taal: string): string {
  return vanIso(iso).toLocaleDateString(taalVoorDatum(taal), { weekday: 'long', day: 'numeric', month: 'long' });
}

/** Dag en maand in de gekozen taal, bv. "10 dec". */
export function dagMaand(iso: string, taal: string): string {
  return vanIso(iso).toLocaleDateString(taalVoorDatum(taal), { day: 'numeric', month: 'short' }).replace(/\./g, '');
}

/** "24 dec · 08:12" uit een tijdstip, op de klok van de gsm. */
export function tijdstipTekst(tijdstip: string, taal: string): string {
  const d = new Date(tijdstip);
  const dag = d.toLocaleDateString(DATUM_TAAL[taal] ?? 'nl-BE', { day: 'numeric', month: 'short' }).replace('.', '');
  return `${dag} · ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

/** "Do 10 dec · 14:00 – 16:00" uit twee tijdstippen van de API, op de klok van de gsm. */
export function momentTekst(start: string, einde: string, taal: string): string {
  const van = new Date(start);
  const uur = (d: Date) => `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  const dag = van.toLocaleDateString(DATUM_TAAL[taal] ?? 'nl-BE', { day: 'numeric', month: 'short' }).replace('.', '');
  return `${korteWeekdag(naarIso(van), taal)} ${dag} · ${uur(van)} – ${uur(new Date(einde))}`;
}
