/** Rekenwerk van het dashboard: tellers, de lijst "Wacht op jou", percentages en de schaal van de grafiek. */
import type { BeheerData } from '@/services/beheerder';

export type WachtItem = {
  tag: 'Erkenning' | 'Meldingen' | 'Taakbibliotheek';
  tekst: string;
  href: '/beheer/erkenning' | '/beheer/meldingen' | '/beheer/taken';
};

export function telDashboard({ erkenningen, meldingen, taken, hulpaanvragen, statistieken }: BeheerData) {
  // Meldingen over een hulpbeurt. Een melding over een taak hoort bij de taakbibliotheek.
  const openMeldingen = meldingen.filter((m) => m.status === 'open' && m.onderwerp === 'buddy');
  // Open = nog niet afgelopen: er is nog geen buddy, of de buddy moet nog langsgaan.
  const openAanvragen = hulpaanvragen.filter((h) => h.status === 'open' || h.status === 'aanvaard');
  return {
    wachtendeBuddys: erkenningen.filter((e) => e.status === 'in_afwachting').length,
    // Wie je hier goedkeurt, telt meteen mee bij de erkende buddy's.
    erkendeBuddys: statistieken.erkendeBuddys + erkenningen.filter((e) => e.status === 'erkend').length,
    openMeldingen: openMeldingen.length,
    dringendeMeldingen: openMeldingen.filter((m) => m.dringend).length,
    takenNaTeKijken: taken.filter((t) => t.status !== 'nagekeken').length,
    openAanvragen: openAanvragen.length,
    zonderBuddy: openAanvragen.filter((h) => h.buddy === null).length,
  };
}

/** "1 buddy wacht" of "4 buddy's wachten". */
export function wachtendeBuddysTekst(aantal: number): string {
  return aantal === 1 ? '1 buddy wacht' : `${aantal} buddy's wachten`;
}

/** Eén regel per scherm waar nog iets te doen is. */
export function wachtOpJou(data: BeheerData): WachtItem[] {
  const { wachtendeBuddys, openMeldingen, takenNaTeKijken } = telDashboard(data);
  const items: (WachtItem & { aantal: number })[] = [
    {
      tag: 'Erkenning',
      aantal: wachtendeBuddys,
      tekst: `${wachtendeBuddysTekst(wachtendeBuddys)} op goedkeuring`,
      href: '/beheer/erkenning',
    },
    {
      tag: 'Meldingen',
      aantal: openMeldingen,
      tekst: `${openMeldingen} ${openMeldingen === 1 ? 'melding' : 'meldingen'} over een hulpbeurt`,
      href: '/beheer/meldingen',
    },
    {
      tag: 'Taakbibliotheek',
      aantal: takenNaTeKijken,
      tekst: `${takenNaTeKijken} ${takenNaTeKijken === 1 ? 'taak wacht' : 'taken wachten'} op een vroedvrouw`,
      href: '/beheer/taken',
    },
  ];
  return items.filter((i) => i.aantal > 0);
}

export function procent(deel: number, totaal: number): number {
  return totaal === 0 ? 0 : Math.round((deel / totaal) * 100);
}

/** Ronde waarden voor de lijnen van de y-as, van 0 tot net onder (of op) de hoogste waarde. */
export function asStappen(waarden: number[]): number[] {
  const hoogste = Math.max(1, ...waarden);
  const ruw = Math.max(1, hoogste / 4);
  const macht = 10 ** Math.floor(Math.log10(ruw));
  const stap = macht * ([1, 2, 5].find((f) => f * macht >= ruw) ?? 10);
  return Array.from({ length: Math.floor(hoogste / stap) + 1 }, (_, i) => i * stap);
}
