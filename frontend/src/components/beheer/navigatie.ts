/** Menu van het beheer: groepen en links van de zijbalk. */
import { Flag, Heart, LayoutGrid, List, ShieldCheck, type LucideIcon } from 'lucide-react-native';

export type BeheerHref =
  | '/beheer'
  | '/beheer/erkenning'
  | '/beheer/meldingen'
  | '/beheer/taken'
  | '/beheer/hulpaanvragen';

type NavItem = { titel: string; href: BeheerHref; icoon: LucideIcon };

export const beheerNavigatie: { groep: string; items: NavItem[] }[] = [
  { groep: 'OVERZICHT', items: [{ titel: 'Dashboard', href: '/beheer', icoon: LayoutGrid }] },
  {
    groep: 'BEHEER',
    items: [
      { titel: 'Erkenning', href: '/beheer/erkenning', icoon: ShieldCheck },
      { titel: 'Meldingen', href: '/beheer/meldingen', icoon: Flag },
      { titel: 'Taakbibliotheek', href: '/beheer/taken', icoon: List },
      { titel: 'Hulpaanvragen', href: '/beheer/hulpaanvragen', icoon: Heart },
    ],
  },
];

/** Dashboard is enkel actief op /beheer zelf; de andere ook op hun subpagina's (bv. een taak bewerken). */
export function isActief(pad: string, href: BeheerHref): boolean {
  return pad === href || (href !== '/beheer' && pad.startsWith(`${href}/`));
}
