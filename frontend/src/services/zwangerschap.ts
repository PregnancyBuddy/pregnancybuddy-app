/** Gegevens van de zwangerschap uit de onboarding (V01). Voorlopig enkel nep, in het geheugen. */
// GDPR: de uitgerekende datum is gezondheidsdata. Nooit loggen.
// TODO backend: koppelen aan POST /pregnancies en een GET voor de eigen zwangerschap, zodra die de token gebruiken.

import { naarIso, plusDagen, vandaag } from '@/utils/datum';

import type { Resultaat } from './auth';

export const WERKSITUATIES = ['werknemer', 'zelfstandige', 'student', 'werkzoekend', 'andere'] as const;
export type Werksituatie = (typeof WERKSITUATIES)[number];

export type Zwangerschap = {
  /** "2027-04-15" */
  uitgerekend: string;
  eersteKind: boolean;
  werk: Werksituatie;
  gemeente: string;
  /** Ligt de gemeente in Brussel? Dan gelden de Brusselse regels. */
  brussel: boolean;
};

/** Nep-opslag per gebruiker-id. Testaccount Sarah is 20 weken zwanger (nog 140 dagen). */
const nepZwangerschappen = new Map<string, Zwangerschap>([
  [
    'nep-sarah',
    { uitgerekend: naarIso(plusDagen(vandaag(), 140)), eersteKind: true, werk: 'werknemer', gemeente: 'Anderlecht', brussel: true },
  ],
]);

const wachtEven = () => new Promise((resolve) => setTimeout(resolve, 300));

/** De zwangerschap van deze gebruiker, of null als de onboarding nog niet gedaan is. */
export async function haalZwangerschap(gebruikerId: string): Promise<Resultaat<Zwangerschap | null>> {
  await wachtEven();
  return { ok: true, data: nepZwangerschappen.get(gebruikerId) ?? null };
}

/** Bewaart de antwoorden van de onboarding. */
export async function bewaarZwangerschap(gebruikerId: string, z: Zwangerschap): Promise<Resultaat<Zwangerschap>> {
  await wachtEven();
  nepZwangerschappen.set(gebruikerId, z);
  return { ok: true, data: z };
}
