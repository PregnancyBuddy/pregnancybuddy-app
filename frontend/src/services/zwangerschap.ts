/** Gegevens van de zwangerschap uit de onboarding (V01): echte backend (/pregnancies) of nepfuncties, volgens EXPO_PUBLIC_USE_MOCK. */
// GDPR: de uitgerekende datum is gezondheidsdata. Nooit loggen.

import { naarIso, plusDagen, uitgerekendVanMenstruatie, vandaag, vanIso } from '@/utils/datum';

import { api, ApiFout, GEBRUIK_NEP } from './api';
import { naarFout, type Resultaat } from './auth';
import { lees, zet } from './opslag';
import { laadToken } from './tokenOpslag';

export const WERKSITUATIES = ['werknemer', 'zelfstandige', 'student', 'werkzoekend', 'andere'] as const;
export type Werksituatie = (typeof WERKSITUATIES)[number];

export type Zwangerschap = {
  id: string;
  /** "2027-04-15" */
  uitgerekend: string;
  /** null = niet ingevuld (de backend laat deze antwoorden optioneel). */
  eersteKind: boolean | null;
  werk: Werksituatie | null;
  gemeente: string;
  /** Ligt de gemeente in Brussel? Dan gelden de Brusselse regels. */
  brussel: boolean;
};

/** Wat de onboarding verstuurt: de id komt pas van de backend. */
export type OnboardingAntwoorden = Omit<Zwangerschap, 'id'>;

// ---------------------------------------------------------------------------
// Vertalen tussen de app en de backend

type ApiWerk = 'employee' | 'self_employed' | 'student' | 'job_seeker' | 'other';
type ApiZwangerschap = {
  id: string;
  due_date: string | null;
  last_period_date: string | null;
  first_child: boolean | null;
  work_situation: string | null;
  municipality: string | null;
  in_brussels: boolean;
};

const WERK_NAAR_API: Record<Werksituatie, ApiWerk> = {
  werknemer: 'employee',
  zelfstandige: 'self_employed',
  student: 'student',
  werkzoekend: 'job_seeker',
  andere: 'other',
};

function vanApi(z: ApiZwangerschap): Zwangerschap {
  const uitgerekend = z.due_date ?? (z.last_period_date ? naarIso(uitgerekendVanMenstruatie(vanIso(z.last_period_date))) : null);
  if (!uitgerekend) throw new Error('Zwangerschap zonder datum');
  return {
    id: z.id,
    uitgerekend,
    eersteKind: z.first_child,
    werk: WERKSITUATIES.find((w) => WERK_NAAR_API[w] === z.work_situation) ?? null,
    gemeente: z.municipality ?? '',
    brussel: z.in_brussels,
  };
}

/** De antwoorden die later nog mogen wijzigen (PATCH). De datum hoort daar bij de backend niet bij. */
function antwoordenNaarApi(z: OnboardingAntwoorden) {
  return {
    first_child: z.eersteKind,
    work_situation: z.werk ? WERK_NAAR_API[z.werk] : null,
    municipality: z.gemeente,
  };
}

// ---------------------------------------------------------------------------
// Echte backend

/** GET /me/pregnancy; 404 betekent: nog geen zwangerschap (null). Andere fouten gooien we door. */
async function haalVanApi(token: string | null): Promise<Zwangerschap | null> {
  try {
    return vanApi(await api<ApiZwangerschap>('/me/pregnancy', { token }));
  } catch (e) {
    if (e instanceof ApiFout && e.status === 404) return null;
    throw e;
  }
}

const echt = {
  async haal(_gebruikerId: string): Promise<Resultaat<Zwangerschap | null>> {
    try {
      return { ok: true, data: await haalVanApi(await laadToken()) };
    } catch (e) {
      return naarFout(e);
    }
  },

  async bewaar(_gebruikerId: string, z: OnboardingAntwoorden): Promise<Resultaat<Zwangerschap>> {
    try {
      const token = await laadToken();
      // Kwam een vorige poging toch aan (bv. timeout net na het bewaren)? Dan geen tweede zwangerschap maken.
      const bestaand = await haalVanApi(token);
      if (bestaand && bestaand.uitgerekend !== z.uitgerekend) return { ok: false, fout: 'zwangerschapBestaat' };
      const antwoord = bestaand
        ? await api<ApiZwangerschap>('/me/pregnancy', { methode: 'PATCH', token, body: antwoordenNaarApi(z) })
        : await api<ApiZwangerschap>('/pregnancies', {
            methode: 'POST',
            token,
            body: { due_date: z.uitgerekend, ...antwoordenNaarApi(z) },
          });
      return { ok: true, data: vanApi(antwoord) };
    } catch (e) {
      return naarFout(e);
    }
  },
};

// ---------------------------------------------------------------------------
// Nepfuncties: bewaard op de gsm, per gebruiker-id. Testaccount Sarah is altijd 20 weken zwanger (nog 140 dagen).

const nepSarah = (): Zwangerschap => ({
  id: 'nep-zwangerschap-sarah',
  uitgerekend: naarIso(plusDagen(vandaag(), 140)),
  eersteKind: true,
  werk: 'werknemer',
  gemeente: 'Anderlecht',
  brussel: true,
});

const wachtEven = () => new Promise((resolve) => setTimeout(resolve, 300));

const nep = {
  async haal(gebruikerId: string): Promise<Resultaat<Zwangerschap | null>> {
    await wachtEven();
    return { ok: true, data: lees('nepZwangerschappen')[gebruikerId] ?? (gebruikerId === 'nep-sarah' ? nepSarah() : null) };
  },
  async bewaar(gebruikerId: string, z: OnboardingAntwoorden): Promise<Resultaat<Zwangerschap>> {
    await wachtEven();
    const zwangerschap: Zwangerschap = { ...z, id: `nep-zwangerschap-${gebruikerId}` };
    await zet('nepZwangerschappen', (oud) => ({ ...oud, [gebruikerId]: zwangerschap }));
    return { ok: true, data: zwangerschap };
  },
};

const bron = GEBRUIK_NEP ? nep : echt;

/** De zwangerschap van deze gebruiker, of null als de onboarding nog niet gedaan is. */
export const haalZwangerschap = bron.haal;
/** Bewaart de antwoorden van de onboarding. De backend maakt dan ook meteen de taken aan. */
export const bewaarZwangerschap = bron.bewaar;
