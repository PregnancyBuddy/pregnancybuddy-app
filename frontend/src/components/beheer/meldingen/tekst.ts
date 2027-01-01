/** Korte teksten over een melding, gedeeld door de lijst en het detail. */
import type { BeheerTaak, Melding } from '@/services/beheerder';
import { dagEnMaand } from '@/utils/datum';

/** Bv. "Begeleiding · 12 nov", of "Taak · 25 nov" voor een melding over een taak. */
export function meldingOndertitel(melding: Melding): string {
  const soort = melding.onderwerp === 'buddy' ? melding.soortHulp : 'Taak';
  return `${soort} · ${dagEnMaand(melding.datum)}`;
}

export function taakVanMelding(melding: Melding, taken: BeheerTaak[]): BeheerTaak | undefined {
  return melding.onderwerp === 'taak' ? taken.find((t) => t.id === melding.taakId) : undefined;
}
