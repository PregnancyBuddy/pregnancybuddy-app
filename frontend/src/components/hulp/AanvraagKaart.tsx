/** Eén hulpaanvraag in V11: soort, status, moment, buddy en wat je er nog mee kan doen. */
import { router } from 'expo-router';
import { Calendar } from 'lucide-react-native';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { Button, Card, Tekst, TekstKnop } from '@/components/ui';
import { kleuren, lettertypen, tijdlijnKleuren, zwangerKleuren } from '@/constants/theme';
import { useLokaal } from '@/hooks/useLokaal';
import type { AuthFout } from '@/services/auth';
import { wijzigAanvraag, type Aanvraag, type AanvraagStatus } from '@/services/hulp';
import { bevestig } from '@/utils/bevestig';
import { momentTekst } from '@/utils/datum';

import { Avatar } from './Avatar';

const STATUS_KLEUR: Record<AanvraagStatus, { achtergrond: string; tekst: string }> = {
  aangevraagd: { achtergrond: zwangerKleuren.geelAchtergrond, tekst: '#8A5A00' },
  aanvaard: { achtergrond: zwangerKleuren.groenblauwHalo, tekst: zwangerKleuren.groenblauwTekst },
  geweigerd: { achtergrond: zwangerKleuren.alarmAchtergrond, tekst: zwangerKleuren.alarmTekst },
  gedaan: { achtergrond: kleuren.lilaLicht, tekst: kleuren.paarsAccent },
  geannuleerd: { achtergrond: tijdlijnKleuren.lijn, tekst: kleuren.tekstGrijs },
};

export function AanvraagKaart({ aanvraag, onGewijzigd }: { aanvraag: Aanvraag; onGewijzigd: () => Promise<void> }) {
  const { t, i18n } = useTranslation();
  const [reviews] = useLokaal('reviews');
  const [bezig, setBezig] = useState(false);
  const [fout, setFout] = useState<AuthFout | null>(null);
  const { id, status, soort, detail } = aanvraag;
  const naam = detail?.buddyNaam;
  const kleur = STATUS_KLEUR[status];

  async function wijzig(nieuw: 'gedaan' | 'geannuleerd') {
    const sleutel = nieuw === 'gedaan' ? 'gebeurd' : 'annuleer';
    if (!(await bevestig(t(`hulp.${sleutel}Titel`), t(`hulp.${sleutel}Uitleg`), t(`hulp.${sleutel}`)))) return;
    setBezig(true);
    const r = await wijzigAanvraag(id, nieuw);
    setFout(r.ok ? null : r.fout);
    await onGewijzigd();
    setBezig(false);
  }

  const naarGeenBuddy = (reden: 'open' | 'geweigerd') =>
    router.push({ pathname: '/geen-buddy', params: { reden, soort, start: detail?.start, einde: detail?.einde } });

  return (
    <Card style={styles.kaart}>
      <View style={styles.kop}>
        <Tekst style={styles.titel} accessibilityRole="header" maxFontSizeMultiplier={1.5}>
          {t(`hulp.soort.${soort}`)}
        </Tekst>
        <Tekst style={[styles.status, { backgroundColor: kleur.achtergrond, color: kleur.tekst }]}>{t(`hulp.status.${status}`)}</Tekst>
      </View>

      <View style={styles.rij}>
        <Calendar color={kleuren.paarsAccent} size={18} />
        <Tekst style={styles.moment}>
          {detail ? momentTekst(detail.start, detail.einde, i18n.language) : t('hulp.geenMoment')}
        </Tekst>
      </View>

      <View style={styles.rij}>
        <Avatar naam={naam} kleur="lila" grootte={36} />
        <View style={styles.buddy}>
          <Tekst style={styles.naam}>{naam ?? t('hulp.erkend')}</Tekst>
          <Tekst style={styles.uitleg}>
            {[naam ? t('hulp.erkend') : aanvraag.postcode, detail?.aantalKeer ? t('hulp.keerGeholpen', { count: detail.aantalKeer }) : null]
              .filter(Boolean)
              .join(' · ')}
          </Tekst>
        </View>
      </View>

      {status === 'aangevraagd' ? (
        <>
          <Tekst style={styles.uitleg}>{t('hulp.wacht')}</Tekst>
          <TekstKnop titel={t('hulp.geenReactie')} grootte={14} onPress={() => naarGeenBuddy('open')} />
        </>
      ) : null}
      {status === 'geweigerd' ? (
        <>
          <Tekst style={styles.uitleg}>{t('hulp.geweigerdUitleg')}</Tekst>
          <Button title={t('hulp.watNu')} variant="light" onPress={() => naarGeenBuddy('geweigerd')} />
        </>
      ) : null}
      {status === 'aanvaard' ? (
        <>
          <Button
            title={naam ? t('hulp.bericht', { naam }) : t('hulp.berichtBuddy')}
            variant="light"
            size="large"
            onPress={() => router.push({ pathname: '/bericht/[id]', params: { id } })}
          />
          <Button title={t('hulp.gebeurd')} variant="secondary" onPress={() => wijzig('gedaan')} bezig={bezig} />
        </>
      ) : null}
      {status === 'aangevraagd' || status === 'aanvaard' ? (
        <Button title={t('hulp.annuleer')} variant="ghost" onPress={() => wijzig('geannuleerd')} disabled={bezig} />
      ) : null}
      {status === 'gedaan' ? (
        <Button
          title={reviews[id]?.sterren ? t('hulp.reviewGegeven') : t('hulp.review')}
          variant="light"
          size="large"
          onPress={() => router.push({ pathname: '/review/[id]', params: { id } })}
        />
      ) : null}
      {fout ? (
        <Tekst style={styles.fout} accessibilityRole="alert">
          {t(`authFout.${fout}`)}
        </Tekst>
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  kaart: {
    gap: 10,
    padding: 18,
    borderRadius: 24,
  },
  kop: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  titel: {
    flexShrink: 1,
    fontFamily: lettertypen.tekstVet,
    fontSize: 16,
    color: kleuren.aubergine,
  },
  status: {
    fontFamily: lettertypen.tekstHalfvet,
    fontSize: 12,
    paddingVertical: 4,
    paddingHorizontal: 11,
    borderRadius: 13,
    overflow: 'hidden',
  },
  rij: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  moment: {
    flex: 1,
    fontFamily: lettertypen.tekst,
    fontSize: 14,
    lineHeight: 20,
    color: tijdlijnKleuren.tekstDonker,
  },
  buddy: {
    flex: 1,
  },
  naam: {
    fontFamily: lettertypen.tekstHalfvet,
    fontSize: 14,
    color: kleuren.aubergine,
  },
  uitleg: {
    fontFamily: lettertypen.tekst,
    fontSize: 13,
    lineHeight: 18,
    color: kleuren.tekstGrijs,
  },
  fout: {
    fontFamily: lettertypen.tekstHalfvet,
    fontSize: 13,
    color: kleuren.rozeDonker,
  },
});
