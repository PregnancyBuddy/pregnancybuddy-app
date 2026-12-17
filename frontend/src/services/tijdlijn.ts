/** Taken en afspraken ophalen en bewaren: nep (standaard) of de echte backend, via EXPO_PUBLIC_USE_MOCK. */
// GDPR: taken en afspraken zijn gezondheidsdata. Nooit loggen.

import { nepAfspraken, type Afspraak } from '@/data/afspraken';
import { nepTaken, type Categorie, type Taak } from '@/data/taken';
import { overal } from '@/data/vertaald';

import { api, GEBRUIK_NEP } from './api';
import type { Resultaat } from './auth';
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
  async haalTaken(): Promise<Resultaat<Taak[]>> {
    try {
      const token = await laadToken();
      const zwangerschap = await api<{ id: string }>('/me/pregnancy', { token });
      const taken = await api<ApiTaak[]>(`/pregnancies/${zwangerschap.id}/tasks`, { token });
      return { ok: true, data: taken.map(vanApi) };
    } catch {
      return { ok: false, fout: 'geenVerbinding' };
    }
  },

  /** Afvinken of terugzetten. "Later", "Andere datum" en "Niet voor mij" bestaan nog niet in de API. */
  async zetKlaar(id: string, klaar: boolean): Promise<Resultaat<null>> {
    try {
      await api(`/tasks/${id}`, { methode: 'PATCH', body: { done: klaar }, token: await laadToken() });
      return { ok: true, data: null };
    } catch {
      return { ok: false, fout: 'geenVerbinding' };
    }
  },

  // TODO backend: nog geen endpoint voor afspraken; tot dan de nepdata.
  async haalAfspraken(): Promise<Resultaat<Afspraak[]>> {
    return { ok: true, data: nepAfspraken() };
  },
};

const wachtEven = () => new Promise((resolve) => setTimeout(resolve, 300));

const nep = {
  async haalTaken(): Promise<Resultaat<Taak[]>> {
    await wachtEven();
    return { ok: true, data: nepTaken() };
  },
  async zetKlaar(_id: string, _klaar: boolean): Promise<Resultaat<null>> {
    return { ok: true, data: null };
  },
  async haalAfspraken(): Promise<Resultaat<Afspraak[]>> {
    await wachtEven();
    return { ok: true, data: nepAfspraken() };
  },
};

const bron = GEBRUIK_NEP ? nep : echt;

export const haalTaken = bron.haalTaken;
export const zetTaakKlaar = bron.zetKlaar;
export const haalAfspraken = bron.haalAfspraken;
