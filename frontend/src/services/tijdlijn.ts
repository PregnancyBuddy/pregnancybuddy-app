/** Taken en afspraken ophalen en bewaren: nep (standaard) of de echte backend, via EXPO_PUBLIC_USE_MOCK. */
// GDPR: taken en afspraken zijn gezondheidsdata. Nooit loggen.

import { nepAfspraken, type Afspraak } from '@/data/afspraken';
import { nepTaken, type Categorie, type Taak } from '@/data/taken';
import { overal } from '@/data/vertaald';
import { nepVragen, type Vraag } from '@/data/vragen';

import { api, GEBRUIK_NEP } from './api';
import { naarFout, type Resultaat } from './auth';
import { laadToken } from './tokenOpslag';

/** Een taak zoals GET /pregnancies/{id}/tasks ze stuurt. */
type ApiTaak = {
  id: string;
  title: string;
  type: string;
  week_from: number;
  week_to: number;
  deadline: string;
  done: boolean;
};

/** Soort van de backend → categorie van de app. */
const CATEGORIE: Record<string, Categorie> = {
  exam: 'medisch',
  vaccine: 'medisch',
  admin: 'administratie',
  preparation: 'ziekenhuistas',
};

function vanApi(t: ApiTaak): Taak {
  return {
    id: t.id,
    // De backend stuurt (nog) één taal.
    titel: overal(t.title),
    categorie: CATEGORIE[t.type] ?? 'eigen',
    weekVan: t.week_from,
    weekTot: t.week_to !== t.week_from ? t.week_to : undefined,
    stappen: [],
    vragen: [],
    klaar: t.done,
    verborgen: false,
    deadline: t.deadline,
  };
}

const echt = {
  async haalTaken(zwangerschapId: string): Promise<Resultaat<Taak[]>> {
    try {
      const taken = await api<ApiTaak[]>(`/pregnancies/${zwangerschapId}/tasks`, { token: await laadToken() });
      return { ok: true, data: taken.map(vanApi) };
    } catch (e) {
      return naarFout(e);
    }
  },

  /** Afvinken of terugzetten. "Later", "Andere datum" en "Niet voor mij" bestaan nog niet in de API. */
  async zetKlaar(id: string, klaar: boolean): Promise<Resultaat<null>> {
    try {
      await api(`/tasks/${id}`, { methode: 'PATCH', body: { done: klaar }, token: await laadToken() });
      return { ok: true, data: null };
    } catch (e) {
      return naarFout(e);
    }
  },

  // TODO backend: nog geen endpoint voor afspraken. Leeg beginnen: voorbeelddata hoort enkel in de mock.
  async haalAfspraken(_zwangerschapId: string): Promise<Resultaat<Afspraak[]>> {
    return { ok: true, data: [] };
  },
  // TODO backend: nog geen endpoint voor vragen (V06).
  async haalVragen(_zwangerschapId: string): Promise<Resultaat<Vraag[]>> {
    return { ok: true, data: [] };
  },
};

/** De zwangerschap van testaccount Sarah: enkel daar staat voorbeelddata bij. */
const NEP_SARAH = 'nep-zwangerschap-sarah';

const wachtEven = () => new Promise((resolve) => setTimeout(resolve, 300));

const nep = {
  async haalTaken(zwangerschapId: string): Promise<Resultaat<Taak[]>> {
    await wachtEven();
    // Enkel Sarah heeft al taken afgevinkt; een nieuw account begint met een lege checklist.
    const vanSarah = zwangerschapId === NEP_SARAH;
    return { ok: true, data: nepTaken().map((t) => ({ ...t, klaar: vanSarah && t.klaar })) };
  },
  async zetKlaar(_id: string, _klaar: boolean): Promise<Resultaat<null>> {
    return { ok: true, data: null };
  },
  async haalAfspraken(zwangerschapId: string): Promise<Resultaat<Afspraak[]>> {
    await wachtEven();
    return { ok: true, data: zwangerschapId === NEP_SARAH ? nepAfspraken() : [] };
  },
  async haalVragen(zwangerschapId: string): Promise<Resultaat<Vraag[]>> {
    return { ok: true, data: zwangerschapId === NEP_SARAH ? nepVragen() : [] };
  },
};

const bron = GEBRUIK_NEP ? nep : echt;

export const haalTaken = bron.haalTaken;
export const zetTaakKlaar = bron.zetKlaar;
export const haalAfspraken = bron.haalAfspraken;
export const haalVragen = bron.haalVragen;
