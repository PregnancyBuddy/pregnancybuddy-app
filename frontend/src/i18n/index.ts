/** Zet i18next op met NL, FR en EN: kiest de taal van het toestel, anders Nederlands. */
import { getLocales } from 'expo-localization';
import { createInstance } from 'i18next';
import { initReactI18next } from 'react-i18next';

import en from './en.json';
import fr from './fr.json';
import nl from './nl.json';

export const talen = ['nl', 'fr', 'en'] as const;
export type Taal = (typeof talen)[number];

/** Neemt de taal van het toestel als we die ondersteunen, anders 'nl'. */
function toestelTaal(): Taal {
  const code = getLocales()[0]?.languageCode;
  return talen.find((taal) => taal === code) ?? 'nl';
}

const i18n = createInstance();

i18n.use(initReactI18next).init({
  resources: {
    nl: { translation: nl },
    fr: { translation: fr },
    en: { translation: en },
  },
  lng: toestelTaal(),
  fallbackLng: 'nl',
  supportedLngs: talen,
  // React beschermt zelf al tegen HTML-injectie.
  interpolation: { escapeValue: false },
});

export default i18n;
