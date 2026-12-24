/** Lijst met erkende buddy's in V10: kies er één, daarna een vrij moment uit de agenda van die buddy. */
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';

import { Keuzechip, Tekst } from '@/components/ui';
import { kleuren, lettertypen, zwangerKleuren } from '@/constants/theme';
import type { Buddy, Moment } from '@/services/hulp';
import { momentTekst } from '@/utils/datum';

import { Avatar } from './Avatar';

type BuddyKeuzeProps = {
  buddies: Buddy[];
  buddy: Buddy | null;
  moment: Moment | null;
  onBuddy: (buddy: Buddy) => void;
  onMoment: (moment: Moment) => void;
};

export function BuddyKeuze({ buddies, buddy, moment, onBuddy, onMoment }: BuddyKeuzeProps) {
  const { t, i18n } = useTranslation();

  return (
    <>
      <View style={styles.lijst}>
        <Tekst style={styles.kop} accessibilityRole="header">
          {t('hulpVragen.kiesBuddy')}
        </Tekst>
        {buddies.map((b) => {
          const gekozen = b.id === buddy?.id;
          const naam = b.naam ?? t('hulp.erkend');
          const waar = [b.postcode, b.talen?.join(', ')].filter(Boolean).join(' · ');
          const cijfers = [
            b.score ? `★ ${b.score.toLocaleString(i18n.language)}` : null,
            b.aantalKeer ? t('hulpVragen.keer', { count: b.aantalKeer }) : null,
          ]
            .filter(Boolean)
            .join(' · ');
          const momenten = t('hulpVragen.momenten', { count: b.momenten.length });
          return (
            <Pressable
              key={b.id}
              onPress={() => onBuddy(b)}
              accessibilityRole="button"
              accessibilityState={{ selected: gekozen }}
              accessibilityLabel={[naam, waar, b.score ? t('hulpVragen.score', { score: b.score }) : null, momenten].filter(Boolean).join('. ')}
              style={[styles.buddy, gekozen && styles.gekozen]}>
              <Avatar naam={b.naam} />
              <View style={styles.tekst}>
                <Tekst style={styles.naam}>{naam}</Tekst>
                <Tekst style={styles.uitleg}>{waar}</Tekst>
                {cijfers ? <Tekst style={styles.cijfers}>{cijfers}</Tekst> : null}
                <Tekst style={styles.momenten}>{momenten}</Tekst>
              </View>
            </Pressable>
          );
        })}
      </View>

      {buddy ? (
        <View style={styles.lijst}>
          <Tekst style={styles.kop} accessibilityRole="header">
            {t('hulpVragen.kiesMoment')}
          </Tekst>
          <View style={styles.chips}>
            {buddy.momenten.map((m) => (
              <Keuzechip
                key={m.id}
                kleur="donker"
                label={momentTekst(m.start, m.einde, i18n.language)}
                gekozen={m.id === moment?.id}
                onPress={() => onMoment(m)}
              />
            ))}
          </View>
        </View>
      ) : null}
    </>
  );
}

const styles = StyleSheet.create({
  lijst: {
    gap: 8,
  },
  kop: {
    fontFamily: lettertypen.tekstHalfvet,
    fontSize: 14,
    color: kleuren.aubergine,
  },
  buddy: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 20,
    borderWidth: 2,
    borderColor: zwangerKleuren.randLicht,
    backgroundColor: kleuren.kaart,
  },
  gekozen: {
    borderColor: kleuren.paarsDonker,
  },
  tekst: {
    flex: 1,
    gap: 1,
  },
  naam: {
    fontFamily: lettertypen.tekstVet,
    fontSize: 15,
    color: kleuren.aubergine,
  },
  uitleg: {
    fontFamily: lettertypen.tekst,
    fontSize: 12,
    color: kleuren.tekstGrijs,
  },
  cijfers: {
    fontFamily: lettertypen.tekstHalfvet,
    fontSize: 12,
    color: '#8A5A00',
  },
  momenten: {
    fontFamily: lettertypen.tekstHalfvet,
    fontSize: 12,
    color: zwangerKleuren.groenblauwTekst,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
});
