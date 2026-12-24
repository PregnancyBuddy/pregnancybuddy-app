/** "Nog te regelen na de geboorte" (V29), uit het prototype. De teksten staan in i18n: geboren.taak. */
// TODO backend: deze taken bestaan niet op de server.
export const NA_GEBOORTE = ['aangifte', 'kraamzorg', 'kennismaking'] as const;
export type NaGeboorteTaak = (typeof NA_GEBOORTE)[number];
