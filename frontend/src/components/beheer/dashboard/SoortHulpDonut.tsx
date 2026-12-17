/** Donut "Soort hulp": het totaal in het midden, en een legende met naam en percentage. */
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, G } from 'react-native-svg';

import { afstanden, kleuren, lettertypen, soortHulpKleuren } from '@/constants/theme';
import type { BeheerStatistieken } from '@/services/beheerder';
import { procent } from '@/utils/beheerDashboard';

import { BeheerKaart } from '../BeheerKaart';
import { KaartTitel } from './KaartTitel';

const MAAT = 128;
const DIKTE = 20;
const STRAAL = (MAAT - DIKTE) / 2;
const OMTREK = 2 * Math.PI * STRAAL;
/** Witruimte tussen twee stukken. */
const SPLEET = 2;

export function SoortHulpDonut({ verdeling }: { verdeling: BeheerStatistieken['soortHulp'] }) {
  const totaal = verdeling.reduce((som, v) => som + v.aantal, 0);
  const stukken = verdeling.map((v, i) => ({
    ...v,
    lengte: totaal === 0 ? 0 : (v.aantal / totaal) * OMTREK,
    begin: totaal === 0 ? 0 : (verdeling.slice(0, i).reduce((som, w) => som + w.aantal, 0) / totaal) * OMTREK,
  }));

  return (
    <BeheerKaart style={styles.kaart}>
      <KaartTitel titel="Soort hulp" />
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
            <Text style={styles.klein}>aanvragen</Text>
          </View>
        </View>
        <View style={styles.legende}>
          {verdeling.map((v) => (
            <View key={v.soort} style={styles.regel}>
              <View style={[styles.bol, { backgroundColor: soortHulpKleuren[v.soort] }]} />
              <Text style={styles.soort}>{v.soort}</Text>
              <Text style={styles.procent}>{`${procent(v.aantal, totaal)}%`}</Text>
            </View>
          ))}
        </View>
      </View>
    </BeheerKaart>
  );
}

const styles = StyleSheet.create({
  kaart: {
    flexGrow: 1,
  },
  inhoud: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 20,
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
    fontSize: 24,
    lineHeight: 28,
    color: kleuren.aubergine,
  },
  klein: {
    fontFamily: lettertypen.tekst,
    fontSize: 12,
    color: kleuren.tekstGrijs,
  },
  legende: {
    flexGrow: 1,
    flexBasis: 150,
    gap: afstanden.sm,
  },
  regel: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: afstanden.sm,
  },
  bol: {
    width: 10,
    height: 10,
    borderRadius: 3,
  },
  soort: {
    flex: 1,
    fontFamily: lettertypen.tekst,
    fontSize: 14,
    color: kleuren.aubergine,
  },
  procent: {
    fontFamily: lettertypen.tekstVet,
    fontSize: 14,
    color: kleuren.aubergine,
  },
});
