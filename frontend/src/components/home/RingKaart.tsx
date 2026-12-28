/** Paarse kaart van Home (V02): fruit-ring, "Week x van 40", trimester, weken te gaan, uitgerekend en volgende mijlpaal. */
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { ChevronRight, Flag } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';

import { Tekst, useGroteTekst, VruchtRing } from '@/components/ui';
import { kleuren, lettertypen, ringKaartVerloop, zwangerKleuren } from '@/constants/theme';
import { korteDatum } from '@/utils/datum';
import { berekenVoortgang } from '@/utils/zwangerschapsweek';

type RingKaartProps = {
  /** "2027-04-15", uit de onboarding. */
  uitgerekend: string;
};

export function RingKaart({ uitgerekend }: RingKaartProps) {
  const { t, i18n } = useTranslation();
  const groot = useGroteTekst();
  const v = berekenVoortgang(uitgerekend);
  const trimesterNaam = t(`home.trimesterNaam.t${v.trimester}`);
  const grootte = t('home.grootte', { fruit: t(`home.fruit.${v.fruit}`) });
  const mijlpaalWanneer =
    v.wekenTotMijlpaal === 0
      ? t('home.mijlpaalDezeWeek', { week: v.volgendeMijlpaal.week })
      : t('home.mijlpaalWanneer', { week: v.volgendeMijlpaal.week, count: v.wekenTotMijlpaal });

  return (
    <LinearGradient
      colors={ringKaartVerloop.kleuren}
      locations={ringKaartVerloop.posities}
      // Ongeveer 160 graden, zoals in het prototype: bijna van boven naar onder.
      start={{ x: 0.33, y: 0 }}
      end={{ x: 0.67, y: 1 }}
      style={styles.kaart}>
      {/* Twee doorzichtige bollen als versiering. */}
      <View style={[styles.bol, styles.bolBoven]} accessible={false} />
      <View style={[styles.bol, styles.bolOnder]} accessible={false} />

      <VruchtRing week={v.week} fruit={v.fruit} />

      {/* Eén voorleesblok: "Week 20 van 40, 2de trimester. Jouw kindje is nu ..." */}
      <View style={styles.weekBlok} accessible accessibilityLabel={`${t('home.ringLabel', { week: v.week, trimester: trimesterNaam })}. ${grootte}`}>
        <View style={styles.weekRij}>
          <Tekst style={styles.week}>
            {t('home.week')} {v.week}
          </Tekst>
          <Tekst style={styles.van40}>{t('home.van40')}</Tekst>
        </View>
        <Tekst style={styles.grootte}>{grootte}</Tekst>
      </View>

      <View style={[styles.vakjes, groot && styles.onderElkaar]}>
        <Vakje label={t('home.trimester')} waarde={`${v.trimester}/3`} />
        <Vakje label={t('home.nogWeken')} waarde={String(v.wekenTeGaan)} />
        <Vakje label={t('home.uitgerekend')} waarde={korteDatum(uitgerekend, i18n.language)} />
      </View>

      <Pressable
        onPress={() => router.navigate('/tijdlijn')}
        accessibilityRole="button"
        accessibilityLabel={`${t('home.mijlpaalTitel')}: ${t(`home.mijlpaal.${v.volgendeMijlpaal.naam}`)}, ${mijlpaalWanneer}`}
        style={({ pressed }) => [styles.mijlpaal, pressed && styles.ingedrukt]}>
        <View style={styles.vlagTegel}>
          <Flag color={kleuren.paarsAccent} size={20} />
        </View>
        <View style={styles.mijlpaalTekst}>
          <Tekst style={styles.mijlpaalTitel}>{t('home.mijlpaalTitel')}</Tekst>
          <Tekst style={styles.mijlpaalNaam}>{t(`home.mijlpaal.${v.volgendeMijlpaal.naam}`)}</Tekst>
          <Tekst style={styles.mijlpaalWanneer}>{mijlpaalWanneer}</Tekst>
        </View>
        <ChevronRight color={kleuren.grijsLicht} size={18} />
      </Pressable>
    </LinearGradient>
  );
}

/** Doorzichtig vakje met een klein label en een vette waarde. */
function Vakje({ label, waarde }: { label: string; waarde: string }) {
  const groot = useGroteTekst();
  return (
    <View style={[styles.vakje, groot && styles.vakjeBreed]} accessible accessibilityLabel={`${label}: ${waarde}`}>
      <Tekst style={styles.vakjeLabel}>{label}</Tekst>
      <Tekst style={styles.vakjeWaarde} numberOfLines={1} adjustsFontSizeToFit>
        {waarde}
      </Tekst>
    </View>
  );
}

const styles = StyleSheet.create({
  kaart: {
    overflow: 'hidden',
    alignItems: 'center',
    gap: 14,
    paddingTop: 18,
    paddingHorizontal: 16,
    paddingBottom: 16,
    borderRadius: 28,
  },
  bol: {
    position: 'absolute',
    borderRadius: 999,
  },
  bolBoven: {
    width: 180,
    height: 180,
    top: -70,
    right: -60,
    backgroundColor: 'rgba(255,255,255,0.07)',
  },
  bolOnder: {
    width: 120,
    height: 120,
    bottom: -50,
    left: -40,
    backgroundColor: 'rgba(255,255,255,0.06)',
  },
  weekBlok: {
    alignItems: 'center',
    gap: 4,
    marginTop: -4,
  },
  weekRij: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    alignItems: 'baseline',
    gap: 8,
  },
  week: {
    fontFamily: lettertypen.tekstExtraVet,
    fontSize: 34,
    letterSpacing: -1,
    color: kleuren.kaart,
  },
  van40: {
    fontFamily: lettertypen.tekst,
    fontSize: 15,
    color: 'rgba(255,255,255,0.85)',
  },
  grootte: {
    maxWidth: 280,
    fontFamily: lettertypen.tekstHalfvet,
    fontSize: 15,
    lineHeight: 20,
    textAlign: 'center',
    color: 'rgba(255,255,255,0.95)',
  },
  vakjes: {
    flexDirection: 'row',
    gap: 8,
    alignSelf: 'stretch',
  },
  onderElkaar: {
    flexDirection: 'column',
  },
  vakje: {
    flexGrow: 1,
    flexBasis: 0,
    alignItems: 'center',
    gap: 2,
    paddingVertical: 9,
    paddingHorizontal: 8,
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.16)',
  },
  vakjeBreed: {
    flexBasis: 'auto',
  },
  vakjeLabel: {
    fontFamily: lettertypen.tekst,
    fontSize: 11,
    color: 'rgba(255,255,255,0.8)',
  },
  vakjeWaarde: {
    fontFamily: lettertypen.tekstExtraVet,
    fontSize: 15,
    color: kleuren.kaart,
  },
  mijlpaal: {
    alignSelf: 'stretch',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 22,
    backgroundColor: kleuren.kaart,
  },
  ingedrukt: {
    opacity: 0.85,
  },
  vlagTegel: {
    width: 40,
    height: 40,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: zwangerKleuren.lilaZacht,
  },
  mijlpaalTekst: {
    flex: 1,
    gap: 2,
  },
  mijlpaalTitel: {
    fontFamily: lettertypen.tekst,
    fontSize: 12,
    color: kleuren.tekstGrijs,
  },
  mijlpaalNaam: {
    fontFamily: lettertypen.tekstExtraVet,
    fontSize: 15,
    color: kleuren.aubergine,
  },
  mijlpaalWanneer: {
    fontFamily: lettertypen.tekstVet,
    fontSize: 12,
    color: kleuren.paarsAccent,
  },
});
