/** Zwangerschap afsluiten (V21): stopt alles wat nog loopt, op de server en op de gsm. */
// GDPR: dit is heel gevoelige informatie. Nooit loggen.

import { stopFeed } from './agenda';
import { api, ApiFout, GEBRUIK_NEP } from './api';
import { naarFout, type Resultaat } from './auth';
import { haalAanvragen, wijzigAanvraag } from './hulp';
import { zet } from './opslag';
import { laadToken } from './tokenOpslag';

/** Annuleert de lopende hulpaanvragen. Intussen al veranderd (409)? Dan is er niets meer te annuleren. */
async function annuleerAanvragen(): Promise<Resultaat<null>> {
  const r = await haalAanvragen();
  if (!r.ok) return r;
  for (const a of r.data.filter((x) => x.status === 'aangevraagd' || x.status === 'aanvaard')) {
    const klaar = await wijzigAanvraag(a.id, 'geannuleerd');
    if (!klaar.ok && klaar.fout !== 'aanvraagVeranderd') return klaar;
  }
  return { ok: true, data: null };
}

/** Trekt alle volglinks in (familie en partner), zodat niemand nog iets ziet. */
async function trekLinksIn(zwangerschapId: string): Promise<Resultaat<null>> {
  if (GEBRUIK_NEP) return { ok: true, data: null };
  try {
    const token = await laadToken();
    const links = await api<{ id: string }[]>(`/pregnancies/${zwangerschapId}/follow-links`, { token });
    for (const link of links) {
      await api(`/follow-links/${link.id}`, { methode: 'DELETE', token }).catch((e) => {
        // 404: die link was al weg.
        if (!(e instanceof ApiFout && e.status === 404)) throw e;
      });
    }
    return { ok: true, data: null };
  } catch (e) {
    return naarFout(e);
  }
}

/** Stopt alles. Lukt één stap niet, dan krijg je de fout en mag je het opnieuw proberen: wat al gestopt is, blijft gestopt. */
export async function stopAlles(gebruikerId: string, zwangerschapId: string | null): Promise<Resultaat<null>> {
  const aanvragen = await annuleerAanvragen();
  if (!aanvragen.ok) return aanvragen;
  if (zwangerschapId) {
    const links = await trekLinksIn(zwangerschapId);
    if (!links.ok) return links;
  }
  const feed = await stopFeed(gebruikerId);
  if (!feed.ok) return feed;
  await zet('agenda', null);
  return { ok: true, data: null };
}
