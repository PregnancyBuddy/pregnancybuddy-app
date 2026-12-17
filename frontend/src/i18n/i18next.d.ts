/** Laat TypeScript de vertaalsleutels kennen, zodat een typfout in t('...') meteen opvalt. */
import 'i18next';

import type nl from './nl.json';

declare module 'i18next' {
  interface CustomTypeOptions {
    resources: { translation: typeof nl };
  }
}
