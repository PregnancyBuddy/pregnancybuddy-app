/** Ligt een gemeente in het Brussels Hoofdstedelijk Gewest? De 19 gemeenten, in het Nederlands en het Frans. */

const BRUSSEL = [
  'anderlecht',
  'oudergem', 'auderghem',
  'sint-agatha-berchem', 'berchem-sainte-agathe',
  'brussel', 'bruxelles', 'brussels', 'stad brussel', 'ville de bruxelles',
  'etterbeek',
  'evere',
  'vorst', 'forest',
  'ganshoren',
  'elsene', 'ixelles',
  'jette',
  'koekelberg',
  'sint-jans-molenbeek', 'molenbeek-saint-jean', 'molenbeek',
  'sint-gillis', 'saint-gilles',
  'sint-joost-ten-node', 'saint-josse-ten-noode',
  'schaarbeek', 'schaerbeek',
  'ukkel', 'uccle',
  'watermaal-bosvoorde', 'watermael-boitsfort',
  'sint-lambrechts-woluwe', 'woluwe-saint-lambert',
  'sint-pieters-woluwe', 'woluwe-saint-pierre',
].map(normaliseer);

/** "Sint Gillis " en "saint-gilles" worden hetzelfde: kleine letters, zonder accenten, spaties als streepje. */
function normaliseer(naam: string): string {
  return naam
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .trim()
    .toLowerCase()
    .replace(/[\s-]+/g, '-');
}

export function ligtInBrussel(gemeente: string): boolean {
  return BRUSSEL.includes(normaliseer(gemeente));
}
