/** Paarse kaart bovenaan de tijdlijn (V03): "Week 20", weken te gaan en een balk met de drie trimesters. */
import { LinearGradient } from 'expo-linear-gradient';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { Tekst } from '@/components/ui';
import { kleuren, lettertypen, weekKaartVerloop } from '@/constants/theme';
import { TRIMESTER_EINDE, type Voortgang } from '@/utils/zwangerschapsweek';

/** Hoeveel weken elk trimester telt (13, 14, 13): zo breed is elk stuk van de balk. */
const TRIMESTER_WEKEN = [13, 14, 13];

export function WeekKaart({ voortgang }: { voortgang: Voortgang }) {
  const { t } = useTranslation();
  const { week, trimester, wekenTeGaan } = voortgang;
  const label = t('tijdlijn.weekLabel', { week, trimester: t(`tijdlijn.trimester.t${trimester}`) });

  return (
    <LinearGradient
      colors={weekKaartVerloop.kleuren}
      locations={weekKaartVerloop.posities}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={styles.kaart}
      // Voor de schermlezer is de hele kaart één zin: "Week 20 van 40, 2de trimester".
      accessible
      accessibilityRole="image"
      accessibilityLabel={label}>
      <View style={styles.kop}>
        <Tekst style={styles.week}>{t('tijdlijn.week', { week })}</Tekst>
        <Tekst style={styles.teGaan}>{t('tijdlijn.wekenTeGaan', { count: wekenTeGaan })}</Tekst>
      </View>

      <View style={styles.balk}>
        {TRIMESTER_WEKEN.map((aantal, i) => {
          const nr = i + 1;
          const start = i === 0 ? 0 : TRIMESTER_EINDE[i - 1];
          // Voorbij: vol. Huidig: deels gevuld. Later: leeg.
          const deel = nr < trimester ? 1 : nr > trimester ? 0 : (week - start) / aantal;
          return (
            <View key={nr} style={[styles.stuk, { flex: aantal }]}>
              <View style={[styles.vulling, { width: `${deel * 100}%` }]} />
              {nr === trimester ? <View style={[styles.stip, { left: `${deel * 100}%` }]} /> : null}
            </View>
          );
        })}
      </View>

      <View style={styles.labels}>
        {TRIMESTER_WEKEN.map((aantal, i) => (
          <Tekst key={i} style={[styles.trimLabel, { flex: aantal }, i + 1 === trimester && styles.trimLabelNu]}>
            {t(`tijdlijn.trimKort.t${i + 1}` as 'tijdlijn.trimKort.t1')}
          </Tekst>
        ))}
      </View>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  kaart: {
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderRadius: 22,
    gap: 10,
  },
  kop: {
    flexDirection: 'row',
    // Bij grote tekst gaat "nog 20 weken" naar een tweede regel.
    flexWrap: 'wrap',
    columnGap: 12,
    alignItems: 'baseline',
    justifyContent: 'space-between',
  },
  week: {
    fontFamily: lettertypen.tekstExtraVet,
    fontSize: 22,
    color: kleuren.kaart,
  },
  teGaan: {
    fontFamily: lettertypen.tekst,
    fontSize: 13,
    color: kleuren.kaart,
    opacity: 0.85,
  },
  balk: {
    flexDirection: 'row',
    gap: 4,
    alignItems: 'center',
    height: 18,
  },
  stuk: {
    height: 10,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.25)',
  },
  vulling: {
    height: 10,
    borderRadius: 999,
    backgroundColor: kleuren.kaart,
  },
  // Witte stip met een roze rand op de huidige week.
  stip: {
    position: 'absolute',
    top: -4,
    width: 18,
    height: 18,
    marginLeft: -9,
    borderRadius: 9,
    borderWidth: 4,
    borderColor: kleuren.rozeAccent,
    backgroundColor: kleuren.kaart,
  },
  labels: {
    flexDirection: 'row',
    gap: 4,
  },
  trimLabel: {
    fontFamily: lettertypen.tekst,
    fontSize: 11,
    color: kleuren.kaart,
    opacity: 0.85,
  },
  trimLabelNu: {
    fontFamily: lettertypen.tekstVet,
    opacity: 1,
  },
});
