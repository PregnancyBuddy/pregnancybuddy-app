/** Vaste noodnummers en de soorten zorgverleners die de gebruiker zelf invult (V24, getoond in V07). */

export const NOODNUMMER = '112';
/** Uit het prototype (V20, V21). Werkdagen van 8 tot 20 u. */
export const KIND_EN_GEZIN_LIJN = '078150100';

export const CONTACT_SOORTEN = ['vroedvrouw', 'materniteit', 'huisarts', 'gynaecoloog'] as const;
export type ContactSoort = (typeof CONTACT_SOORTEN)[number];
export type Contact = { naam: string; telefoon: string };
