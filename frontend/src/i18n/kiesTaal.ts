/** Wisselt de taal van de hele app en onthoudt de keuze op de gsm. */
import { zet } from '@/services/opslag';

import i18n, { type Taal } from './index';

export function kiesTaal(taal: Taal): void {
  i18n.changeLanguage(taal);
  zet('taal', taal);
}
