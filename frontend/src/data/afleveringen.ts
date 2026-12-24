/** Afleveringen van Luisteren (V14): enkel titels uit het prototype. Er bestaan nog geen opnames. */
// TODO backend: er is geen endpoint voor podcasts.
import { v, type Vertaald } from './vertaald';

export type Aflevering = { nr: number; minuten: number; titel: Vertaald };

/** De voorbeeldspeler bovenaan. */
export const VOORBEELD: Aflevering & { week: number } = {
  nr: 4,
  minuten: 18,
  week: 20,
  titel: v('Je tweede trimester: wat nu?', 'Ton deuxième trimestre : et maintenant ?', 'Your second trimester: what now?'),
};

export const AFLEVERINGEN: Aflevering[] = [
  { nr: 3, minuten: 21, titel: v('Wat regel je allemaal voor de geboorte?', 'Que faut-il organiser avant la naissance ?', 'What do you arrange before the birth?') },
  { nr: 2, minuten: 15, titel: v('Durven vragen aan je vroedvrouw', 'Oser demander à ta sage-femme', 'Daring to ask your midwife') },
  { nr: 5, minuten: 24, titel: v('Bevallingsplan maken', 'Faire ton plan de naissance', 'Making a birth plan') },
  { nr: 6, minuten: 19, titel: v('De eerste weken thuis', 'Les premières semaines à la maison', 'The first weeks at home') },
];
