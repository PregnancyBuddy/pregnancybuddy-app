/** Laat familie meevolgen (V15): volglinks maken, tonen en intrekken. Nep of echte backend. */
// GDPR: wie de link heeft, ziet gegevens over de zwangerschap. Nooit loggen.

import { naarIso, plusDagen, vandaag } from '@/utils/datum';

import { api, ApiFout, GEBRUIK_NEP } from './api';
import { naarFout, type Resultaat } from './auth';
import { lees, zet } from './opslag';
import { laadToken } from './tokenOpslag';

export type Volglink = {
  id: string;
  naam: string;
  url: string;
  /** Je week en mijlpalen. */
  opvolging: boolean;
  /** Je open taken. */
  planning: boolean;
  /** "2026-11-02" */
  sinds: string;
};
export type NieuweVolglink = Pick<Volglink, 'naam' | 'opvolging' | 'planning'>;

type ApiVolglink = { id: string; name: string; url: string; show_timeline: boolean; show_planning: boolean; created_at: string };

const vanApi = (l: ApiVolglink): Volglink => ({
  id: l.id,
  naam: l.name,
  url: l.url,
  opvolging: l.show_timeline,
  planning: l.show_planning,
  sinds: naarIso(new Date(l.created_at)),
});

const echt = {
  async haalLinks(zwangerschapId: string): Promise<Resultaat<Volglink[]>> {
    try {
      const links = await api<ApiVolglink[]>(`/pregnancies/${zwangerschapId}/follow-links`, { token: await laadToken() });
      return { ok: true, data: links.map(vanApi) };
    } catch (e) {
      return naarFout(e);
    }
  },
  async maakLink(zwangerschapId: string, link: NieuweVolglink): Promise<Resultaat<Volglink>> {
    try {
      const nieuw = await api<ApiVolglink>(`/pregnancies/${zwangerschapId}/follow-links`, {
        methode: 'POST',
        token: await laadToken(),
        body: { name: link.naam, show_timeline: link.opvolging, show_planning: link.planning },
      });
      return { ok: true, data: vanApi(nieuw) };
    } catch (e) {
      return naarFout(e);
    }
  },
  async trekLinkIn(id: string): Promise<Resultaat<null>> {
    try {
      await api(`/follow-links/${id}`, { methode: 'DELETE', token: await laadToken() });
      return { ok: true, data: null };
    } catch (e) {
      // 404: die link was al weg, en dat is wat we willen.
      return e instanceof ApiFout && e.status === 404 ? { ok: true, data: null } : naarFout(e);
    }
  },
};

/** Karim uit het prototype, enkel voor testaccount Sarah. */
const nepKarim = (): Volglink => ({
  id: 'nep-link-karim',
  naam: 'Karim',
  url: 'https://pregnancybuddy.be/volg/voorbeeld-karim',
  opvolging: true,
  planning: true,
  sinds: naarIso(plusDagen(vandaag(), -30)),
});
const nepLinks = () => lees('nepLinks') ?? (lees('eigenaar') === 'nep-sarah' ? [nepKarim()] : []);
const wachtEven = () => new Promise((resolve) => setTimeout(resolve, 300));

const nep = {
  async haalLinks(_zwangerschapId: string): Promise<Resultaat<Volglink[]>> {
    await wachtEven();
    return { ok: true, data: nepLinks() };
  },
  async maakLink(_zwangerschapId: string, link: NieuweVolglink): Promise<Resultaat<Volglink>> {
    await wachtEven();
    const id = `${Date.now()}`;
    const nieuw = { ...link, id, url: `https://pregnancybuddy.be/volg/voorbeeld-${id}`, sinds: naarIso(vandaag()) };
    await zet('nepLinks', [...nepLinks(), nieuw]);
    return { ok: true, data: nieuw };
  },
  async trekLinkIn(id: string): Promise<Resultaat<null>> {
    await wachtEven();
    await zet('nepLinks', nepLinks().filter((l) => l.id !== id));
    return { ok: true, data: null };
  },
};

const bron = GEBRUIK_NEP ? nep : echt;

/** GET /pregnancies/{id}/follow-links */
export const haalLinks = bron.haalLinks;
/** POST /pregnancies/{id}/follow-links */
export const maakLink = bron.maakLink;
/** DELETE /follow-links/{id} */
export const trekLinkIn = bron.trekLinkIn;
