/** Nepdata voor Home (V02): of er nieuwe meldingen zijn. Taken en afspraken komen uit useTijdlijn. */
// TODO backend: nog geen endpoint voor meldingen.

export type HomeData = {
  nieuweMeldingen: boolean;
};

export function nepHomeData(): HomeData {
  return { nieuweMeldingen: true };
}
