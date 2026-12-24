/** Hulp van buddy's (V10, V11, V20): buddy's en vrije momenten zoeken, hulp vragen, annuleren en afronden. Nep of echte backend. */
// GDPR: een hulpaanvraag zegt iets over iemands zwangerschap en adres. Nooit loggen.

import { v, type Vertaald } from '@/data/vertaald';
import { plusDagen, vandaag } from '@/utils/datum';

import { api, ApiFout, GEBRUIK_NEP } from './api';
import { naarFout, type Resultaat } from './auth';
import { lees, zet } from './opslag';
import { laadToken } from './tokenOpslag';

/** De soorten hulp die je in V10 kan kiezen, zoals in het prototype. */
export const HULPSOORTEN = ['boodschappen', 'poetsen', 'begeleiding'] as const;
export type Hulpsoort = (typeof HULPSOORTEN)[number];

export type AanvraagStatus = 'aangevraagd' | 'aanvaard' | 'geweigerd' | 'gedaan' | 'geannuleerd';

/** Een vrij moment in de agenda van een buddy. */
export type Moment = { id: string; start: string; einde: string };

export type Buddy = {
  id: string;
  // TODO backend: GET /buddies geeft geen naam, talen, score of aantal hulpbeurten.
  naam?: string;
  talen?: string[];
  score?: number;
  aantalKeer?: number;
  /** Korte zin, bv. "begeleidt vooral eerste zwangerschappen". */
  over?: Vertaald;
  postcode: string;
  momenten: Moment[];
};

/** Wat we zelf onthouden bij een aanvraag, omdat de API enkel de id van het moment teruggeeft. */
export type AanvraagDetail = { start: string; einde: string; buddyNaam?: string; aantalKeer?: number };

export type Aanvraag = {
  id: string;
  buddyId: string | null;
  soort: Hulpsoort;
  omschrijving: string;
  postcode: string;
  status: AanvraagStatus;
  gemaakt: string;
  detail?: AanvraagDetail;
};

export type NieuweAanvraag = { buddy: Buddy; moment: Moment; soort: Hulpsoort; omschrijving: string; postcode: string };

// ---------------------------------------------------------------------------
// Echte backend

type ApiBuddy = { id: string; recognized: boolean; postal_code: string; paid: boolean };
type ApiMoment = { id: string; starts_at: string; ends_at: string };
type ApiAanvraag = {
  id: string;
  buddy_id: string | null;
  slot_id: string | null;
  type: string;
  description: string | null;
  postal_code: string;
  status: string;
  created_at: string;
};

const SOORT_NAAR_API: Record<Hulpsoort, string> = {
  boodschappen: 'groceries',
  poetsen: 'household',
  begeleiding: 'accompaniment',
};
const SOORT_VAN_API: Record<string, Hulpsoort> = {
  groceries: 'boodschappen',
  household: 'poetsen',
  accompaniment: 'begeleiding',
  medical_visit: 'begeleiding',
};
const STATUS_VAN_API: Record<string, AanvraagStatus> = {
  requested: 'aangevraagd',
  accepted: 'aanvaard',
  declined: 'geweigerd',
  done: 'gedaan',
  cancelled: 'geannuleerd',
};

function vanApi(a: ApiAanvraag): Aanvraag {
  return {
    id: a.id,
    buddyId: a.buddy_id,
    soort: SOORT_VAN_API[a.type] ?? 'begeleiding',
    omschrijving: a.description ?? '',
    postcode: a.postal_code,
    status: STATUS_VAN_API[a.status] ?? 'aangevraagd',
    gemaakt: a.created_at,
    detail: lees('aanvraagDetails')[a.id],
  };
}

/** Bij hulp betekent 409: iemand anders nam dit moment, of de aanvraag is intussen al veranderd. */
function hulpFout(e: unknown, bij409: 'momentBezet' | 'aanvraagVeranderd'): Resultaat<never> {
  if (e instanceof ApiFout && e.status === 409) return { ok: false, fout: bij409 };
  return naarFout(e);
}

const echt = {
  async haalBuddies(postcode: string, soort: Hulpsoort): Promise<Resultaat<Buddy[]>> {
    try {
      const token = await laadToken();
      const filter = `postal_code=${postcode}&helper_type=buddy&help_type=${SOORT_NAAR_API[soort]}`;
      const gevonden = await api<ApiBuddy[]>(`/buddies?${filter}`, { token });
      // Hulp van buddy's is gratis: betalende hulp tonen we niet.
      const gratis = gevonden.filter((b) => b.recognized && !b.paid);
      const buddies = await Promise.all(
        gratis.map(async (b) => {
          const momenten = await api<ApiMoment[]>(`/buddies/${b.id}/slots`, { token });
          return {
            id: b.id,
            postcode: b.postal_code,
            momenten: momenten.map((m) => ({ id: m.id, start: m.starts_at, einde: m.ends_at })),
          };
        }),
      );
      return { ok: true, data: buddies };
    } catch (e) {
      return naarFout(e);
    }
  },

  async haalVroedvrouwen(postcode: string): Promise<Resultaat<Buddy[]>> {
    try {
      const gevonden = await api<ApiBuddy[]>(`/buddies?postal_code=${postcode}&helper_type=midwife`, { token: await laadToken() });
      const gratis = gevonden.filter((b) => b.recognized && !b.paid);
      return { ok: true, data: gratis.map((b) => ({ id: b.id, postcode: b.postal_code, momenten: [] })) };
    } catch (e) {
      return naarFout(e);
    }
  },

  async vraagHulp({ moment, soort, omschrijving, postcode }: NieuweAanvraag): Promise<Resultaat<Aanvraag>> {
    try {
      const a = await api<ApiAanvraag>('/help-requests', {
        methode: 'POST',
        token: await laadToken(),
        body: { slot_id: moment.id, type: SOORT_NAAR_API[soort], description: omschrijving || null, postal_code: postcode },
      });
      await zet('aanvraagDetails', (oud) => ({ ...oud, [a.id]: { start: moment.start, einde: moment.einde } }));
      return { ok: true, data: vanApi(a) };
    } catch (e) {
      return hulpFout(e, 'momentBezet');
    }
  },

  async haalAanvragen(): Promise<Resultaat<Aanvraag[]>> {
    try {
      const lijst = await api<ApiAanvraag[]>('/me/help-requests', { token: await laadToken() });
      return { ok: true, data: lijst.map(vanApi) };
    } catch (e) {
      return naarFout(e);
    }
  },

  async wijzigAanvraag(id: string, status: 'gedaan' | 'geannuleerd'): Promise<Resultaat<Aanvraag>> {
    try {
      const a = await api<ApiAanvraag>(`/help-requests/${id}`, {
        methode: 'PATCH',
        token: await laadToken(),
        body: { status: status === 'gedaan' ? 'done' : 'cancelled' },
      });
      return { ok: true, data: vanApi(a) };
    } catch (e) {
      return hulpFout(e, 'aanvraagVeranderd');
    }
  },
};

// ---------------------------------------------------------------------------
// Nepfuncties: fictieve buddy's uit het prototype. Youssef aanvaardt na 10 seconden, Fatima weigert dan.

/** Datum en uur op de klok van de gsm, als ISO-tekst. */
function opUur(dagen: number, uur: number): string {
  const d = plusDagen(vandaag(), dagen);
  d.setHours(uur);
  return d.toISOString();
}

/** De id hangt vast aan de datum: zo blijft een geboekt moment ook morgen geboekt. */
function nepMoment(buddyId: string, dagen: number, uur: number): Moment {
  const start = opUur(dagen, uur);
  return { id: `${buddyId}-${start}`, start, einde: opUur(dagen, uur + 2) };
}

const nepBuddies = (): (Buddy & { soorten: Hulpsoort[] })[] => [
  {
    id: 'nep-youssef',
    naam: 'Youssef',
    talen: ['NL', 'FR', 'AR'],
    score: 4.8,
    aantalKeer: 6,
    postcode: '1070',
    soorten: ['boodschappen', 'begeleiding'],
    momenten: [nepMoment('nep-youssef', 2, 14), nepMoment('nep-youssef', 4, 10), nepMoment('nep-youssef', 7, 14)],
  },
  {
    id: 'nep-fatima',
    naam: 'Fatima',
    talen: ['NL', 'AR'],
    score: 4.9,
    aantalKeer: 11,
    postcode: '1070',
    soorten: ['boodschappen', 'poetsen', 'begeleiding'],
    momenten: [nepMoment('nep-fatima', 3, 9), nepMoment('nep-fatima', 6, 13)],
  },
];

const NEP_VROEDVROUWEN: Buddy[] = [
  {
    id: 'nep-lotte',
    naam: 'Lotte Peeters',
    talen: ['NL', 'FR', 'EN'],
    over: v('begeleidt vooral eerste zwangerschappen', 'accompagne surtout les premières grossesses', 'mostly supports first pregnancies'),
    postcode: '1070',
    momenten: [],
  },
  {
    id: 'nep-nadia',
    naam: 'Nadia B.',
    talen: ['FR', 'AR'],
    over: v('ook na de bevalling', "aussi après l'accouchement", 'also after the birth'),
    postcode: '1050',
    momenten: [],
  },
];

/** De aanvragen uit V11, enkel voor testaccount Sarah. */
function nepAanvragenSarah(): Aanvraag[] {
  const basis = { postcode: '1070', gemaakt: opUur(-3, 9) };
  return [
    {
      ...basis,
      id: 'nep-boodschappen',
      buddyId: 'nep-youssef',
      soort: 'boodschappen',
      omschrijving: 'Boodschappen bij de supermarkt om de hoek, ongeveer 2 tassen.',
      status: 'aanvaard',
      detail: { start: opUur(3, 14), einde: opUur(3, 16), buddyNaam: 'Youssef', aantalKeer: 6 },
    },
    {
      ...basis,
      id: 'nep-poetsen',
      buddyId: 'nep-fatima',
      soort: 'poetsen',
      omschrijving: '',
      status: 'aangevraagd',
      detail: { start: opUur(9, 10), einde: opUur(9, 12), buddyNaam: 'Fatima', aantalKeer: 11 },
    },
    {
      ...basis,
      id: 'nep-begeleiding',
      buddyId: 'nep-lina',
      soort: 'begeleiding',
      omschrijving: '',
      status: 'gedaan',
      gemaakt: opUur(-20, 9),
      detail: { start: opUur(-14, 9), einde: opUur(-14, 11), buddyNaam: 'Lina', aantalKeer: 6 },
    },
  ];
}

/** De lijst op de gsm; de eerste keer de voorbeelden van Sarah, voor een ander account leeg. */
const nepLijst = (): Aanvraag[] => lees('nepAanvragen') ?? (lees('eigenaar') === 'nep-sarah' ? nepAanvragenSarah() : []);

const NEP_ANTWOORD_NA_MS = 10_000;

/** Een nieuwe aanvraag krijgt na 10 seconden antwoord, zodat je beide gevallen kan testen. */
function metAntwoord(a: Aanvraag): Aanvraag {
  const nieuw = a.id.startsWith('nep-nieuw-') && a.status === 'aangevraagd';
  if (!nieuw || Date.now() - Date.parse(a.gemaakt) < NEP_ANTWOORD_NA_MS) return a;
  return { ...a, status: a.buddyId === 'nep-fatima' ? 'geweigerd' : 'aanvaard' };
}

const wachtEven = () => new Promise((resolve) => setTimeout(resolve, 300));
const bezet = (a: Aanvraag) => a.status === 'aangevraagd' || a.status === 'aanvaard';

const nep = {
  async haalBuddies(postcode: string, soort: Hulpsoort): Promise<Resultaat<Buddy[]>> {
    await wachtEven();
    const geboekt = nepLijst().filter(bezet).map((a) => `${a.buddyId}-${a.detail?.start}`);
    const gevonden = nepBuddies().filter((b) => b.postcode === postcode && b.soorten.includes(soort));
    return { ok: true, data: gevonden.map((b) => ({ ...b, momenten: b.momenten.filter((m) => !geboekt.includes(m.id)) })) };
  },

  async haalVroedvrouwen(postcode: string): Promise<Resultaat<Buddy[]>> {
    await wachtEven();
    return { ok: true, data: NEP_VROEDVROUWEN.filter((b) => b.postcode === postcode) };
  },

  async vraagHulp({ buddy, moment, soort, omschrijving, postcode }: NieuweAanvraag): Promise<Resultaat<Aanvraag>> {
    await wachtEven();
    const aanvraag: Aanvraag = {
      id: `nep-nieuw-${Date.now()}`,
      buddyId: buddy.id,
      soort,
      omschrijving,
      postcode,
      status: 'aangevraagd',
      gemaakt: new Date().toISOString(),
      detail: { start: moment.start, einde: moment.einde, buddyNaam: buddy.naam, aantalKeer: buddy.aantalKeer },
    };
    await zet('nepAanvragen', [aanvraag, ...nepLijst()]);
    return { ok: true, data: aanvraag };
  },

  async haalAanvragen(): Promise<Resultaat<Aanvraag[]>> {
    await wachtEven();
    const bijgewerkt = nepLijst().map(metAntwoord);
    await zet('nepAanvragen', bijgewerkt);
    return { ok: true, data: bijgewerkt };
  },

  async wijzigAanvraag(id: string, status: 'gedaan' | 'geannuleerd'): Promise<Resultaat<Aanvraag>> {
    await wachtEven();
    const oud = lees('nepAanvragen')?.find((a) => a.id === id);
    if (!oud || !bezet(oud)) return { ok: false, fout: 'aanvraagVeranderd' };
    const nieuw = { ...oud, status };
    await zet('nepAanvragen', (lijst) => (lijst ?? []).map((a) => (a.id === id ? nieuw : a)));
    return { ok: true, data: nieuw };
  },
};

const bron = GEBRUIK_NEP ? nep : echt;

/** GET /buddies en GET /buddies/{id}/slots: gratis erkende buddy's met deze postcode en hun vrije momenten. */
export const haalBuddies = bron.haalBuddies;
/** GET /buddies met helper_type=midwife. */
export const haalVroedvrouwen = bron.haalVroedvrouwen;
/** POST /help-requests: boekt een vrij moment. */
export const vraagHulp = bron.vraagHulp;
/** GET /me/help-requests */
export const haalAanvragen = bron.haalAanvragen;
/** PATCH /help-requests/{id} */
export const wijzigAanvraag = bron.wijzigAanvraag;
