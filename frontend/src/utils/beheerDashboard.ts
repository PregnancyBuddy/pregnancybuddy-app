/** Rekenwerk van het dashboard: tellers, de lijst "Wacht op jou", percentages en de schaal van de grafiek. */
import type { BeheerData } from '@/services/beheerder';

export type WachtItem = {
  sleutel: string;
  tag: 'Erkenning' | 'Meldingen' | 'Taakbibliotheek';
  tekst: string;
  href: '/beheer/erkenning' | '/beheer/meldingen' | '/beheer/taken';
};

export function telDashboard({ erkenningen, meldingen, hulpaanvragen }: BeheerData) {
  const openMeldingen = meldingen.filter((m) => m.status === 'open');
  const openAanvragen = hulpaanvragen.filter((h) => h.status === 'open');
  return {
    wachtendeBuddys: erkenningen.filter((e) => e.status === 'in_afwachting').length,
    openMeldingen: openMeldingen.length,
    dringendeMeldingen: openMeldingen.filter((m) => m.dringend).length,
    openAanvragen: openAanvragen.length,
    zonderBuddy: openAanvragen.filter((h) => h.buddy === null).length,
  };
}

/** Dringende meldingen eerst, dan de buddy's die het langst wachten, dan taken die nog naar de vroedvrouw moeten. */
export function wachtOpJou({ erkenningen, meldingen, taken }: BeheerData): WachtItem[] {
  return [
    ...meldingen
      .filter((m) => m.status === 'open' && m.dringend)
      .map((m) => ({
        sleutel: m.id,
        tag: 'Meldingen' as const,
        tekst: m.onderwerp === 'buddy' ? `${m.titel} · ${m.buddy}` : m.titel,
        href: '/beheer/meldingen' as const,
      })),
    ...erkenningen
      .filter((e) => e.status === 'in_afwachting')
      .sort((a, b) => a.aangemeld.localeCompare(b.aangemeld))
      .slice(0, 2)
      .map((e) => ({
        sleutel: e.id,
        tag: 'Erkenning' as const,
        tekst: `${e.naam} wacht op goedkeuring`,
        href: '/beheer/erkenning' as const,
      })),
    ...taken
      .filter((t) => t.status === 'concept')
      .slice(0, 2)
      .map((t) => ({
        sleutel: t.id,
        tag: 'Taakbibliotheek' as const,
        tekst: `Concept: ${t.titel}`,
        href: '/beheer/taken' as const,
      })),
  ];
}

export function procent(deel: number, totaal: number): number {
  return totaal === 0 ? 0 : Math.round((deel / totaal) * 100);
}

/** Waarden op de y-as: van 0 in ronde, gelijke stappen (hoogstens 5) tot op of boven de hoogste waarde. */
export function asStappen(waarden: number[]): number[] {
  const hoogste = Math.max(1, ...waarden);
  const ruw = Math.max(1, hoogste / 5);
  const macht = 10 ** Math.floor(Math.log10(ruw));
  const stap = macht * ([1, 2, 5].find((f) => f * macht >= ruw) ?? 10);
  return Array.from({ length: Math.ceil(hoogste / stap) + 1 }, (_, i) => i * stap);
}
