/** Zoeken in het beheer: vindt buddy's, hulpaanvragen en taken en zegt naar welk scherm elk resultaat gaat. */
import type { BeheerData } from '@/services/beheerder';

export type Zoekresultaat = {
  sleutel: string;
  soort: 'Buddy' | 'Aanvraag' | 'Taak';
  tekst: string;
  href: '/beheer/erkenning' | '/beheer/hulpaanvragen' | '/beheer/taken';
};

/** Kleine letters zonder accenten, zodat "belgie" ook "België" vindt. */
const normaal = (tekst: string) =>
  tekst
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .trim();

export function zoekInBeheer(data: BeheerData, invoer: string, maximum = 6): Zoekresultaat[] {
  const term = normaal(invoer);
  if (term.length < 2) return [];

  const alles: Zoekresultaat[] = [
    ...data.erkenningen.map((e) => ({
      sleutel: e.id,
      soort: 'Buddy' as const,
      tekst: `${e.naam} · ${e.vzw}`,
      href: '/beheer/erkenning' as const,
    })),
    ...data.hulpaanvragen.map((h) => ({
      sleutel: h.id,
      soort: 'Aanvraag' as const,
      tekst: [h.soortHulp, h.gemeente, h.buddy].filter(Boolean).join(' · '),
      href: '/beheer/hulpaanvragen' as const,
    })),
    ...data.taken.map((t) => ({
      sleutel: t.id,
      soort: 'Taak' as const,
      tekst: t.titel,
      href: '/beheer/taken' as const,
    })),
  ];
  return alles.filter((r) => normaal(r.tekst).includes(term)).slice(0, maximum);
}
