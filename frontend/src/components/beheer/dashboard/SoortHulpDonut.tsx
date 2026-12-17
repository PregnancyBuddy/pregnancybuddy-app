/** Donut "Soort hulp": het totaal in het midden, en een legende met naam, aantal en percentage. */
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, G } from 'react-native-svg';

import { AppText, Card } from '@/components/ui';
import { afstanden, kleuren, lettertypen, soortHulpKleuren } from '@/constants/theme';
import type { BeheerStatistieken } from '@/services/beheerder';
import { procent } from '@/utils/beheerDashboard';

const MAAT = 168;
const DIKTE = 22;
const STRAAL = (MAAT - DIKTE) / 2;
const OMTREK = 2 * Math.PI * STRAAL;
/** Witruimte tussen twee stukken. */
const SPLEET = 3;

export function SoortHulpDonut({ verdeling }: { verdeling: BeheerStatistieken['soortHulp'] }) {
  const totaal = verdeling.reduce((som, v) => som + v.aantal, 0);
  const stukken = verdeling.map((v, i) => ({
    ...v,
    lengte: totaal === 0 ? 0 : (v.aantal / totaal) * OMTREK,
    begin: totaal === 0 ? 0 : (verdeling.slice(0, i).reduce((som, w) => som + w.aantal, 0) / totaal) * OMTREK,
  }));

  return (
    <Card style={styles.kaart}>
      <View>
        <AppText variant="subtitle" role="heading">
          Soort hulp
        </AppText>
        <AppText variant="caption">Laatste 8 weken</AppText>
      </View>
      <View style={styles.inhoud}>
        <View style={styles.donut}>
          <Svg width={MAAT} height={MAAT}>
            <G transform={`rotate(-90 ${MAAT / 2} ${MAAT / 2})`}>
              {stukken.map((s) => (
                <Circle
                  key={s.soort}
                  cx={MAAT / 2}
                  cy={MAAT / 2}
                  r={STRAAL}
                  fill="none"
                  stroke={soortHulpKleuren[s.soort]}
                  strokeWidth={DIKTE}
                  strokeDasharray={[Math.max(0, s.lengte - SPLEET), OMTREK]}
                  strokeDashoffset={-s.begin}
                />
              ))}
            </G>
          </Svg>
          <View style={styles.midden}>
            <Text style={styles.totaal} testID="donut-totaal">
              {totaal}
            </Text>
            <AppText variant="caption">aanvragen</AppText>
          </View>
        </View>
        <View style={styles.legende}>
          {verdeling.map((v) => (
            <View key={v.soort} style={styles.regel}>
              <View style={[styles.bol, { backgroundColor: soortHulpKleuren[v.soort] }]} />
              <View style={styles.naam}>
                <AppText style={styles.soort}>{v.soort}</AppText>
                <AppText variant="caption">{`${v.aantal} aanvragen`}</AppText>
              </View>
              <Text style={styles.procent}>{`${procent(v.aantal, totaal)}%`}</Text>
            </View>
          ))}
        </View>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  kaart: {
    flexGrow: 1,
    gap: afstanden.lg,
  },
  inhoud: {
    flexGrow: 1,
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'center',
    gap: afstanden.xl,
  },
  donut: {
    width: MAAT,
    height: MAAT,
  },
  midden: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    right: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  totaal: {
    fontFamily: lettertypen.tekstExtraVet,
    fontSize: 30,
    lineHeight: 36,
    color: kleuren.aubergine,
  },
  legende: {
    flexGrow: 1,
    flexBasis: 180,
    gap: afstanden.md,
  },
  regel: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: afstanden.md,
  },
  bol: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  naam: {
    flex: 1,
  },
  soort: {
    fontFamily: lettertypen.tekstHalfvet,
    fontSize: 14,
    lineHeight: 20,
  },
  procent: {
    fontFamily: lettertypen.tekstVet,
    fontSize: 16,
    color: kleuren.aubergine,
  },
});
