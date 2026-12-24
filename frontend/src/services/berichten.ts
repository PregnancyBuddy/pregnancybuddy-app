/** Berichten met een buddy (V25) of een vroedvrouw (V31). */
// GDPR: berichten kunnen over gezondheid gaan. Nooit loggen.
// TODO backend: er is geen endpoint voor berichten. Alles blijft op de gsm; in API-modus zegt het scherm dat er niets verstuurd is.

import { v, type Vertaald } from '@/data/vertaald';
import { plusDagen } from '@/utils/datum';

import { GEBRUIK_NEP } from './api';
import { lees, zet } from './opslag';

export type Bericht = { id: string; van: 'ik' | 'ander'; tekst: Vertaald; tijd: string };

/** Berichten verdwijnen 30 dagen na de hulp; bij een vroedvrouw 30 dagen na het laatste bericht. */
const BEWAAR_DAGEN = 30;

/** Voor een gesprek met een buddy is de sleutel de id van de aanvraag, voor een vroedvrouw "vroedvrouw-<id>". */
export function verlopen(gespreksId: string, berichten: Bericht[], nu = new Date()): boolean {
  const aanvraag = lees('nepAanvragen')?.find((a) => a.id === gespreksId);
  const einde = aanvraag?.detail?.einde ?? lees('aanvraagDetails')[gespreksId]?.einde ?? berichten.at(-1)?.tijd;
  return !!einde && plusDagen(new Date(einde), BEWAAR_DAGEN) < nu;
}

/** Wist gesprekken die te oud zijn. Bij elke start en telkens je een gesprek opent. */
export function ruimGesprekkenOp(): void {
  const alle = Object.entries(lees('gesprekken'));
  const over = alle.filter(([id, berichten]) => !verlopen(id, berichten));
  if (over.length !== alle.length) zet('gesprekken', Object.fromEntries(over));
}

const nieuw = (van: Bericht['van'], tekst: Vertaald): Bericht => ({
  id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
  van,
  tekst,
  tijd: new Date().toISOString(),
});

export function stuurBericht(gespreksId: string, tekst: string): Promise<boolean> {
  const bericht = nieuw('ik', { nl: tekst, fr: tekst, en: tekst });
  return zet('gesprekken', (oud) => ({ ...oud, [gespreksId]: [...(oud[gespreksId] ?? []), bericht] }));
}

/** Enkel in de mock: het eerste bericht van de buddy of vroedvrouw, zoals in het prototype. */
export function begroet(gespreksId: string, wie: { naam: string; vroedvrouw: boolean }, ik: string): void {
  if (!GEBRUIK_NEP || lees('gesprekken')[gespreksId]) return;
  const tekst = wie.vroedvrouw
    ? v(
        `Dag ${ik}, ik ben ${wie.naam}, vroedvrouw. Je mag me hier al je vragen stellen. Ik antwoord meestal binnen de dag.`,
        `Bonjour ${ik}, je suis ${wie.naam}, sage-femme. Tu peux me poser toutes tes questions ici. Je réponds généralement dans la journée.`,
        `Hi ${ik}, I'm ${wie.naam}, a midwife. You can ask me all your questions here. I usually reply within the day.`,
      )
    : v(
        `Hallo ${ik}! Ik kom je graag helpen. Is er iets dat ik vooraf moet weten?`,
        `Bonjour ${ik} ! Je viens t'aider avec plaisir. Y a-t-il quelque chose que je dois savoir avant ?`,
        `Hi ${ik}! I'm happy to help. Is there anything I should know beforehand?`,
      );
  zet('gesprekken', (oud) => ({ ...oud, [gespreksId]: [nieuw('ander', tekst)] }));
}
