/** Scherm V12 Review: sterren en een tekst voor de buddy, of een probleem melden aan de beheerder. */
// TODO backend: er is geen endpoint voor reviews of meldingen. Ze blijven op de gsm; in API-modus zeggen we dat er niets verstuurd is.
import { useLocalSearchParams } from 'expo-router';
import { Star } from 'lucide-react-native';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, Pressable, StyleSheet, TextInput, View } from 'react-native';

import { SchermMetBalk } from '@/components/SchermMetBalk';
import { Bevestiging, Button, Card, Laadfout, NietVerbonden, Tekst, useTekstFactor } from '@/components/ui';
import { kleuren, lettertypen, zwangerKleuren } from '@/constants/theme';
import { useAanvragen } from '@/hooks/useAanvragen';
import { useLokaal } from '@/hooks/useLokaal';
import { GEBRUIK_NEP } from '@/services/api';
import type { Review } from '@/services/opslag';
import { momentTekst } from '@/utils/datum';

const PROBLEMEN = ['nietGekomen', 'onveilig', 'anders'] as const;
const LEEG: Review = { sterren: 0, tekst: '', verstuurd: false };

export default function ReviewScherm() {
  const { t, i18n } = useTranslation();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { aanvragen, fout, herlaad } = useAanvragen();
  const [reviews, zetReviews] = useLokaal('reviews');
  const bewaard = reviews[id] ?? LEEG;
  const [sterren, setSterren] = useState(bewaard.sterren);
  const [tekst, setTekst] = useState(bewaard.tekst);
  const [probleem, setProbleem] = useState<Review['probleem']>();
  const factor = useTekstFactor();
  const aanvraag = aanvragen?.find((a) => a.id === id);
  const naam = aanvraag?.detail?.buddyNaam;

  const bewaar = (wijziging: Partial<Review>) => zetReviews((oud) => ({ ...oud, [id]: { ...(oud[id] ?? LEEG), ...wijziging } }));

  if (!aanvraag) {
    return (
      <SchermMetBalk titel={t('hulp.review')} terugNaar="/hulp">
        {fout ? <Laadfout fout={fout} onOpnieuw={herlaad} /> : null}
        {!aanvragen && !fout ? <ActivityIndicator color={kleuren.paarsAccent} /> : null}
        {aanvragen ? <Tekst style={styles.uitleg}>{t('review.nietGevonden')}</Tekst> : null}
      </SchermMetBalk>
    );
  }

  const { detail } = aanvraag;
  return (
    <SchermMetBalk
      titel={naam ? t('review.titel', { naam }) : t('review.titelBuddy')}
      ondertitel={[t(`hulp.soort.${aanvraag.soort}`), detail ? momentTekst(detail.start, detail.einde, i18n.language) : null]
        .filter(Boolean)
        .join(' · ')}
      terugNaar="/hulp">
      <Card style={styles.kaart}>
        <View style={styles.sterren}>
          {[1, 2, 3, 4, 5].map((n) => (
            <Pressable
              key={n}
              onPress={() => setSterren(n)}
              disabled={bewaard.verstuurd}
              accessibilityRole="button"
              accessibilityLabel={t('review.sterren', { count: n })}
              accessibilityState={{ selected: n <= sterren, disabled: bewaard.verstuurd }}
              style={styles.ster}>
              <Star color={n <= sterren ? '#F2A900' : kleuren.grijsLicht} fill={n <= sterren ? '#F2A900' : 'none'} size={36} />
            </Pressable>
          ))}
        </View>
        {sterren === 0 ? <Tekst style={styles.tip}>{t('review.kiesSterren')}</Tekst> : null}
        <TextInput
          value={tekst}
          onChangeText={setTekst}
          editable={!bewaard.verstuurd}
          multiline
          maxLength={500}
          accessibilityLabel={t('review.tekst')}
          placeholder={t('review.tekst')}
          placeholderTextColor={kleuren.tekstGrijs}
          maxFontSizeMultiplier={2 / factor}
          style={[styles.invoer, { fontSize: 15 * factor }]}
        />
      </Card>
      {bewaard.verstuurd ? (
        GEBRUIK_NEP ? <Bevestiging tekst={t('review.bedankt')} /> : <NietVerbonden />
      ) : (
        <Button
          title={t('review.versturen')}
          variant="dark"
          size="large"
          disabled={sterren === 0}
          onPress={() => bewaar({ sterren, tekst: tekst.trim(), verstuurd: true })}
        />
      )}

      <Tekst style={styles.kop} accessibilityRole="header">
        {t('review.mis')}
      </Tekst>
      {bewaard.probleem ? (
        GEBRUIK_NEP ? <Bevestiging tekst={t('review.gemeld')} /> : <NietVerbonden />
      ) : (
        <>
          {PROBLEMEN.map((p) => (
            <Pressable
              key={p}
              onPress={() => setProbleem(p === probleem ? undefined : p)}
              accessibilityRole="button"
              accessibilityState={{ selected: p === probleem }}
              style={[styles.probleem, p === probleem && styles.probleemGekozen]}>
              <Tekst style={[styles.probleemTekst, p === probleem && styles.probleemTekstGekozen]}>{t(`review.probleem.${p}`)}</Tekst>
            </Pressable>
          ))}
          {probleem ? (
            <Pressable onPress={() => bewaar({ probleem })} accessibilityRole="button" style={styles.meld}>
              <Tekst style={styles.meldTekst}>{t('review.melden')}</Tekst>
            </Pressable>
          ) : null}
        </>
      )}
      <Tekst style={styles.uitleg}>{t('review.anoniem')}</Tekst>
    </SchermMetBalk>
  );
}

const styles = StyleSheet.create({
  kaart: {
    gap: 12,
    borderRadius: 24,
  },
  sterren: {
    flexDirection: 'row',
    justifyContent: 'center',
  },
  ster: {
    flex: 1,
    maxWidth: 56,
    height: 52,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tip: {
    textAlign: 'center',
    fontFamily: lettertypen.tekstMedium,
    fontSize: 13,
    color: kleuren.tekstGrijs,
  },
  invoer: {
    minHeight: 88,
    padding: 12,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#D6CCE6',
    textAlignVertical: 'top',
    fontFamily: lettertypen.tekst,
    color: kleuren.aubergine,
  },
  kop: {
    fontFamily: lettertypen.tekstVet,
    fontSize: 17,
    color: kleuren.aubergine,
  },
  probleem: {
    minHeight: 48,
    justifyContent: 'center',
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#D6CCE6',
    backgroundColor: kleuren.kaart,
  },
  probleemGekozen: {
    borderColor: zwangerKleuren.alarmTekst,
    backgroundColor: zwangerKleuren.alarmAchtergrond,
  },
  probleemTekst: {
    fontFamily: lettertypen.tekstMedium,
    fontSize: 15,
    color: kleuren.aubergine,
  },
  probleemTekstGekozen: {
    color: zwangerKleuren.alarmUitleg,
  },
  meld: {
    minHeight: 52,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 16,
    backgroundColor: zwangerKleuren.alarmTekst,
  },
  meldTekst: {
    textAlign: 'center',
    fontFamily: lettertypen.tekstHalfvet,
    fontSize: 16,
    color: kleuren.kaart,
  },
  uitleg: {
    fontFamily: lettertypen.tekst,
    fontSize: 13,
    lineHeight: 19,
    color: kleuren.tekstGrijs,
  },
});
