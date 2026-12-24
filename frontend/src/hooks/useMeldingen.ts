/** Meldingen in de app (V09), afgeleid uit eigen gegevens: de taak van deze week en antwoorden van buddy's. */
// TODO backend: er is geen endpoint voor meldingen.
import { useTranslation } from 'react-i18next';

import { useAanvragen } from '@/hooks/useAanvragen';
import { useAuth } from '@/hooks/useAuth';
import { useLokaal } from '@/hooks/useLokaal';
import { useTijdlijn } from '@/hooks/useTijdlijn';
import type { Taal } from '@/i18n';
import { momentTekst } from '@/utils/datum';
import { volgendeTaak } from '@/utils/tijdlijn';
import { berekenVoortgang } from '@/utils/zwangerschapsweek';

export type Melding = { id: string; soort: 'taak' | 'aanvaard' | 'geweigerd'; titel: string; uitleg: string; taakId?: string };

export function useMeldingen() {
  const { t, i18n } = useTranslation();
  const taal = i18n.language as Taal;
  const { uitgerekend, fase } = useAuth();
  const { taken } = useTijdlijn();
  const { aanvragen } = useAanvragen();
  const [gezien, zetGezien] = useLokaal('meldingenGezien');

  // Na de geboorte (V29) zijn er geen weekmeldingen meer.
  const taak = uitgerekend && fase?.soort !== 'geboren' ? volgendeTaak(taken, berekenVoortgang(uitgerekend).week) : null;
  const meldingen: Melding[] = [];
  if (taak) {
    meldingen.push({
      id: `taak-${taak.id}`,
      soort: 'taak',
      titel: t('meldingen.taak', { taak: taak.titel[taal] }),
      uitleg: t('meldingen.taakUitleg'),
      taakId: taak.id,
    });
  }
  for (const a of aanvragen ?? []) {
    if (a.status !== 'aanvaard' && a.status !== 'geweigerd') continue;
    const moment = a.detail ? momentTekst(a.detail.start, a.detail.einde, taal) : null;
    meldingen.push({
      id: `${a.status}-${a.id}`,
      soort: a.status,
      titel: t(`meldingen.${a.status}`, { naam: a.detail?.buddyNaam ?? t('meldingen.jeBuddy') }),
      uitleg: [t(`hulp.soort.${a.soort}`), moment].filter(Boolean).join(' · '),
    });
  }

  const nieuw = meldingen.filter((m) => !gezien.includes(m.id));
  /** Alles gelezen: het bolletje op Home gaat weg. */
  function markeerGezien() {
    if (nieuw.length > 0) zetGezien((oud) => [...oud, ...nieuw.map((m) => m.id)]);
  }

  return { meldingen, ongelezen: nieuw.length > 0, markeerGezien };
}
