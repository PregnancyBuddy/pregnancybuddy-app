/** Nepdata voor de belknoppen in Alarmsignalen (V07): de zorgverleners van de gebruiker. */
// TODO V24 (Mijn contacten): de gebruiker vult deze nummers zelf in. Dit zijn de nepnummers uit het prototype.

export const NOODNUMMER = '112';
/** Uit het prototype (V20, V21). Werkdagen van 8 tot 20 u. */
export const KIND_EN_GEZIN_LIJN = '078150100';

export type Contact = {
  soort: 'vroedvrouw' | 'huisarts' | 'gynaecoloog';
  telefoon: string;
};

export function nepContacten(): Contact[] {
  return [
    { soort: 'vroedvrouw', telefoon: '+32470000000' },
    { soort: 'huisarts', telefoon: '+3220000001' },
    { soort: 'gynaecoloog', telefoon: '+3220000002' },
  ];
}
