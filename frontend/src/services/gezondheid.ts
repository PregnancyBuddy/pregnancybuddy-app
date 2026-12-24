/** Basisinstellingen (V32): allergieën, aandoeningen en voeding, optioneel. Nep of GET/PUT/DELETE /me/health-settings. */
// GDPR: medische gegevens. Nooit loggen, en in API-modus niet op de gsm bewaren.

import { api, ApiFout, GEBRUIK_NEP } from './api';
import { naarFout, type Resultaat } from './auth';
import { lees, zet } from './opslag';
import { laadToken } from './tokenOpslag';

/** Code in de app → tekst op de server, in het Nederlands: een vroedvrouw moet het later kunnen lezen. */
const AANDOENING = {
  zwangerschapsdiabetes: 'Zwangerschapsdiabetes',
  diabetes: 'Diabetes type 1 of 2',
  bloeddruk: 'Hoge bloeddruk',
  schildklier: 'Schildklierprobleem',
  tweeling: 'Tweeling',
} as const;
const VOEDING = { vegetarisch: 'Vegetarisch', veganistisch: 'Veganistisch', halal: 'Halal', lactosevrij: 'Lactosevrij' } as const;
const VOOR_VOEDING = 'Voeding: ';

export type Aandoening = keyof typeof AANDOENING;
export type Voeding = keyof typeof VOEDING;
export const AANDOENINGEN = Object.keys(AANDOENING) as Aandoening[];
export const VOEDINGEN = Object.keys(VOEDING) as Voeding[];

export type Gezondheid = { allergie: string; aandoeningen: Aandoening[]; voeding: Voeding[] };

type ApiGezondheid = { allergies: string | null; conditions: string | null; note: string | null };

function vanApi(a: ApiGezondheid): Gezondheid | null {
  if (!a.allergies && !a.conditions && !a.note) return null;
  return {
    allergie: a.allergies ?? '',
    aandoeningen: AANDOENINGEN.filter((x) => a.conditions?.includes(AANDOENING[x])),
    voeding: VOEDINGEN.filter((x) => a.note?.includes(VOEDING[x])),
  };
}

const naarApi = (g: Gezondheid): ApiGezondheid => ({
  allergies: g.allergie || null,
  conditions: g.aandoeningen.map((x) => AANDOENING[x]).join(', ') || null,
  note: g.voeding.length ? VOOR_VOEDING + g.voeding.map((x) => VOEDING[x]).join(', ') : null,
});

const PAD = '/me/health-settings';

const echt = {
  async haal(): Promise<Resultaat<Gezondheid | null>> {
    try {
      return { ok: true, data: vanApi(await api<ApiGezondheid>(PAD, { token: await laadToken() })) };
    } catch (e) {
      return e instanceof ApiFout && e.status === 404 ? { ok: true, data: null } : naarFout(e);
    }
  },
  async bewaar(g: Gezondheid): Promise<Resultaat<null>> {
    try {
      await api(PAD, { methode: 'PUT', body: naarApi(g), token: await laadToken() });
      return { ok: true, data: null };
    } catch (e) {
      return naarFout(e);
    }
  },
  async wis(): Promise<Resultaat<null>> {
    try {
      await api(PAD, { methode: 'DELETE', token: await laadToken() });
      return { ok: true, data: null };
    } catch (e) {
      // 404: er stond niets.
      return e instanceof ApiFout && e.status === 404 ? { ok: true, data: null } : naarFout(e);
    }
  },
};

const bewaard = (gelukt: boolean): Resultaat<null> => (gelukt ? { ok: true, data: null } : { ok: false, fout: 'nietBewaard' });

const nep = {
  async haal(): Promise<Resultaat<Gezondheid | null>> {
    return { ok: true, data: lees('nepGezondheid') };
  },
  async bewaar(g: Gezondheid): Promise<Resultaat<null>> {
    return bewaard(await zet('nepGezondheid', g));
  },
  async wis(): Promise<Resultaat<null>> {
    return bewaard(await zet('nepGezondheid', null));
  },
};

const bron = GEBRUIK_NEP ? nep : echt;

export const haalGezondheid = bron.haal;
export const bewaarGezondheid = bron.bewaar;
export const wisGezondheid = bron.wis;
