/** Vragen om mee te nemen naar de volgende afspraak (V06), met de voorbeelden uit het prototype voor de mock. */
import { v, type Vertaald } from './vertaald';

export type Vraag = {
  id: string;
  tekst: Vertaald;
  /** Al gesteld op de afspraak: doorstreept. */
  gesteld: boolean;
};

export function nepVragen(): Vraag[] {
  return [
    { id: 'nep-vraag-1', gesteld: false, tekst: v('Is mijn bloeddruk goed?', 'Ma tension est-elle bonne ?', 'Is my blood pressure OK?') },
    {
      id: 'nep-vraag-2',
      gesteld: false,
      tekst: v('Moet ik ook een RSV-vaccin nemen?', 'Dois-je aussi prendre un vaccin RSV ?', 'Should I also get an RSV vaccine?'),
    },
    {
      id: 'nep-vraag-3',
      gesteld: false,
      tekst: v('Mag ik nog sporten zoals vroeger?', 'Puis-je encore faire du sport comme avant ?', 'Can I still exercise like before?'),
    },
  ];
}
