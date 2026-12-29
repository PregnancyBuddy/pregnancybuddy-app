/** Buddy-05: Mijn hulp. Tegels met hulpbeurten en score, geplande hulp, nieuws van de vzw en reviews. */
import { router, useFocusEffect } from 'expo-router';
import { CalendarDays, ChevronRight, MessageSquare, Star } from 'lucide-react-native';
import { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, Alert, Pressable, StyleSheet, View } from 'react-native';

import { AppText, Card, FormulierScherm, GradientHeader } from '@/components/ui';
import { kleuren, lettertypen, zwangerKleuren } from '@/constants/theme';
import { haalMijnAanvragen, haalReviews, type Aanvraag, type Review } from '@/services/buddy';
import { buddyLocale, dagMaand } from '@/utils/buddyDatum';
import { korteWeekdag, langeDatum } from '@/utils/datum';

/** Zelfde sterkleur als het reviewscherm van de zwangere vrouw (app/review/[id].tsx). */
const STER_KLEUR = '#F2A900';

export default function BuddyHulpTab() {
  const { t, i18n } = useTranslation();
  const [gepland, setGepland] = useState<Aanvraag[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [laden, setLaden] = useState(true);

  // Opnieuw laden telkens de tab in beeld komt: een net aanvaarde aanvraag staat dan meteen bij Gepland.
  useFocusEffect(
    useCallback(() => {
      let gemonteerd = true;
      Promise.all([haalMijnAanvragen(), haalReviews()])
        .then(([mijn, ontvangen]) => {
          if (!gemonteerd) return;
          setGepland(mijn.filter((aanvraag) => aanvraag.status === 'aanvaard'));
          setReviews(ontvangen);
        })
        .finally(() => {
          if (gemonteerd) setLaden(false);
        });
      return () => {
        gemonteerd = false;
      };
    }, []),
  );

  // Elke review hoort bij een afgeronde hulpbeurt; de nepdata kent (nog) geen apart aantal.
  const aantalHulpbeurten = reviews.length;
  const gemiddelde = reviews.length > 0 ? reviews.reduce((som, review) => som + review.sterren, 0) / reviews.length : null;
  const scoreTekst =
    gemiddelde === null
      ? '–'
      : gemiddelde.toLocaleString(buddyLocale(i18n.language), { minimumFractionDigits: 1, maximumFractionDigits: 1 });

  function geplandTitel(aanvraag: Aanvraag) {
    return t('buddyHulp.geplandTitel', { soort: t(`hulp.soort.${aanvraag.soort}`), naam: aanvraag.voornaam ?? '' });
  }

  return (
    <FormulierScherm header={<GradientHeader title={t('buddySchermen.tabs.mijnHulp')} />} bottomBar={null}>
      {laden ? (
        <ActivityIndicator style={styles.laadIndicator} color={kleuren.paarsAccent} />
      ) : (
        <>
          <View style={styles.tegels}>
            <Card style={styles.tegel}>
              <AppText style={styles.tegelGetal}>{aantalHulpbeurten}</AppText>
              <AppText variant="body" color={kleuren.tekstGrijs}>
                {t('buddyHulp.hulpbeurten', { count: aantalHulpbeurten })}
              </AppText>
            </Card>
            <Card style={styles.tegel}>
              <AppText style={styles.tegelGetal}>{scoreTekst}</AppText>
              <AppText variant="body" color={kleuren.tekstGrijs}>
                {t(gemiddelde === null ? 'buddyHulp.geenScore' : 'buddyHulp.score')}
              </AppText>
            </Card>
          </View>

          <AppText variant="subtitle" style={styles.sectieTitel} accessibilityRole="header">
            {t('buddyHulp.gepland')}
          </AppText>
          {gepland.length === 0 ? (
            <Card style={styles.kaart}>
              <AppText variant="body" color={kleuren.tekstGrijs}>
                {t('buddyHulp.geenGepland')}
              </AppText>
            </Card>
          ) : (
            gepland.map((aanvraag) => (
              <Pressable
                key={aanvraag.id}
                onPress={() => router.push({ pathname: '/buddy/bericht/[id]', params: { id: aanvraag.id } })}
                accessibilityRole="button">
                <Card style={[styles.kaart, styles.rij]}>
                  <CalendarDays size={24} color={kleuren.paarsAccent} />
                  <View style={styles.rijTekst}>
                    <AppText variant="subtitle">{geplandTitel(aanvraag)}</AppText>
                    <AppText variant="body" color={kleuren.tekstGrijs}>
                      {t('buddyHulp.geplandDetail', {
                        dag: korteWeekdag(aanvraag.datum, i18n.language),
                        datum: dagMaand(aanvraag.datum, i18n.language),
                        van: aanvraag.van,
                        gemeente: aanvraag.gemeente,
                      })}
                    </AppText>
                  </View>
                </Card>
              </Pressable>
            ))
          )}

          <Pressable
            onPress={() => Alert.alert(t('buddyHulp.nieuwsTitel'), t('buddyHulp.nieuwsVolgt'))}
            accessibilityRole="button"
            style={({ pressed }) => [styles.nieuws, pressed && styles.ingedrukt]}>
            <MessageSquare size={24} color={zwangerKleuren.groenblauwDonker} />
            <View style={styles.rijTekst}>
              <AppText style={styles.nieuwsTitel}>{t('buddyHulp.nieuwsTitel')}</AppText>
              <AppText style={styles.nieuwsUitleg}>{t('buddyHulp.nieuwsUitleg')}</AppText>
            </View>
            <ChevronRight size={22} color={zwangerKleuren.groenblauwDonker} />
          </Pressable>

          <AppText variant="subtitle" style={styles.sectieTitel} accessibilityRole="header">
            {t('buddyHulp.reviews')}
          </AppText>
          {reviews.length === 0 ? (
            <Card style={styles.kaart}>
              <AppText variant="body" color={kleuren.tekstGrijs}>
                {t('buddyHulp.geenReviews')}
              </AppText>
            </Card>
          ) : (
            reviews.map((review) => <ReviewKaart key={review.id} review={review} taal={i18n.language} />)
          )}
        </>
      )}
    </FormulierScherm>
  );
}

function ReviewKaart({ review, taal }: { review: Review; taal: string }) {
  const { t } = useTranslation();
  return (
    <Card style={styles.kaart}>
      <View style={styles.reviewKop}>
        <AppText variant="subtitle" style={styles.rijTekst}>
          {review.voornaam}
        </AppText>
        {/* Eén voorleeslabel voor de hele rij sterren, bv. "4 sterren". */}
        <View style={styles.sterren} accessible accessibilityLabel={t('review.sterren', { count: review.sterren })}>
          {[1, 2, 3, 4, 5].map((n) => (
            <Star
              key={n}
              size={20}
              color={n <= review.sterren ? STER_KLEUR : kleuren.tekstGrijs}
              fill={n <= review.sterren ? STER_KLEUR : 'none'}
              strokeWidth={n <= review.sterren ? 2 : 1.5}
            />
          ))}
        </View>
      </View>
      <AppText variant="body">{review.tekst}</AppText>
      <AppText variant="caption" color={kleuren.tekstGrijs}>
        {langeDatum(review.datum, taal)}
      </AppText>
    </Card>
  );
}

const styles = StyleSheet.create({
  laadIndicator: {
    marginTop: 36,
  },
  tegels: {
    flexDirection: 'row',
    gap: 14,
  },
  tegel: {
    flex: 1,
    gap: 2,
    padding: 20,
    borderRadius: 24,
  },
  tegelGetal: {
    fontFamily: lettertypen.tekstExtraVet,
    fontSize: 32,
    lineHeight: 38,
    color: kleuren.aubergine,
  },
  sectieTitel: {
    marginTop: 8,
  },
  kaart: {
    gap: 10,
    padding: 20,
    borderRadius: 24,
  },
  rij: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  rijTekst: {
    flex: 1,
  },
  nieuws: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    padding: 20,
    borderRadius: 24,
    backgroundColor: zwangerKleuren.groenblauwLicht,
  },
  ingedrukt: {
    opacity: 0.8,
  },
  nieuwsTitel: {
    fontFamily: lettertypen.tekstVet,
    fontSize: 16,
    color: zwangerKleuren.groenblauwDonker,
  },
  nieuwsUitleg: {
    fontFamily: lettertypen.tekst,
    fontSize: 13,
    lineHeight: 18,
    color: zwangerKleuren.groenblauwDonker,
  },
  reviewKop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  sterren: {
    flexDirection: 'row',
    gap: 3,
  },
});
