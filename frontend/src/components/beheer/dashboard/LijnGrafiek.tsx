/** Lijngrafiek van het aantal per week. Ga over een punt (of tik erop) om het aantal te zien. */
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Defs, Line, LinearGradient, Path, Stop } from 'react-native-svg';

import { kleuren, lettertypen, zwangerKleuren } from '@/constants/theme';
import { asStappen } from '@/utils/beheerDashboard';

import { BeheerKaart } from '../BeheerKaart';
import { KaartTitel } from './KaartTitel';

type LijnGrafiekProps = {
  titel: string;
  punten: { week: number; aantal: number }[];
};

const HOOGTE = 150;
/** Ruimte boven de lijn voor het label van het gekozen punt. */
const BOVEN = 30;
/** Ruimte links en rechts, zodat de eerste en laatste stip niet afgesneden worden. */
const ZIJ = 14;
const LABEL_BREEDTE = 44;

export function LijnGrafiek({ titel, punten }: LijnGrafiekProps) {
  const [breedte, setBreedte] = useState(0);
  const [gekozen, setGekozen] = useState<number | null>(null);

  const aantallen = punten.map((p) => p.aantal);
  const stappen = asStappen(aantallen);
  const maximum = Math.max(1, ...aantallen);
  const afstand = punten.length > 1 ? (breedte - 2 * ZIJ) / (punten.length - 1) : 0;
  const x = (i: number) => ZIJ + afstand * i;
  const y = (aantal: number) => BOVEN + (HOOGTE - BOVEN) * (1 - aantal / maximum);

  const lijn = punten.map((p, i) => `${i === 0 ? 'M' : 'L'}${x(i)} ${y(p.aantal)}`).join(' ');
  const vlak = `${lijn} L${x(punten.length - 1)} ${HOOGTE} L${x(0)} ${HOOGTE} Z`;
  const punt = gekozen === null ? undefined : punten[gekozen];

  return (
    <BeheerKaart style={styles.kaart}>
      <KaartTitel titel={titel} rechts={`laatste ${punten.length} weken`} />
      <View style={styles.grafiek}>
        <View style={styles.yAs}>
          {stappen.map((s) => (
            <Text key={s} style={[styles.asTekst, styles.yLabel, { top: y(s) - 8 }]}>
              {s}
            </Text>
          ))}
        </View>
        <View style={styles.plot} onLayout={(e) => setBreedte(e.nativeEvent.layout.width)}>
          {breedte > 0 && punten.length > 0 ? (
            <>
              <Svg width={breedte} height={HOOGTE + 1}>
                <Defs>
                  <LinearGradient id="lijnVlak" x1="0" y1="0" x2="0" y2="1">
                    <Stop offset="0" stopColor={kleuren.paarsAccent} stopOpacity={0.24} />
                    <Stop offset="1" stopColor={kleuren.paarsAccent} stopOpacity={0} />
                  </LinearGradient>
                </Defs>
                {stappen.map((s) => (
                  <Line key={s} x1={ZIJ} x2={breedte - ZIJ} y1={y(s)} y2={y(s)} stroke={zwangerKleuren.randLicht} strokeWidth={1} />
                ))}
                <Path d={vlak} fill="url(#lijnVlak)" />
                <Path d={lijn} fill="none" stroke={kleuren.paarsAccent} strokeWidth={2.5} strokeLinejoin="round" strokeLinecap="round" />
                {punten.map((p, i) => (
                  <Circle
                    key={p.week}
                    cx={x(i)}
                    cy={y(p.aantal)}
                    r={i === gekozen ? 6 : 4}
                    fill={i === gekozen ? kleuren.paarsAccent : kleuren.kaart}
                    stroke={kleuren.paarsAccent}
                    strokeWidth={2}
                  />
                ))}
              </Svg>
              {punten.map((p, i) => (
                <Pressable
                  key={p.week}
                  role="button"
                  accessibilityLabel={`Week ${p.week}: ${p.aantal} aanvragen`}
                  onHoverIn={() => setGekozen(i)}
                  onHoverOut={() => setGekozen(null)}
                  onFocus={() => setGekozen(i)}
                  onBlur={() => setGekozen(null)}
                  onPress={() => setGekozen(i)}
                  style={[styles.kolom, { left: x(i) - afstand / 2, width: afstand }]}>
                  <Text style={[styles.asTekst, styles.xLabel]}>{i === 0 ? `wk ${p.week}` : p.week}</Text>
                </Pressable>
              ))}
              {punt && gekozen !== null ? (
                <View style={[styles.label, { left: x(gekozen) - LABEL_BREEDTE / 2, top: y(punt.aantal) - 30 }]}>
                  <Text style={styles.labelTekst} testID="gekozen-aantal">
                    {punt.aantal}
                  </Text>
                </View>
              ) : null}
            </>
          ) : null}
        </View>
      </View>
    </BeheerKaart>
  );
}

const styles = StyleSheet.create({
  kaart: {
    flexGrow: 1,
    gap: 4,
  },
  grafiek: {
    flexDirection: 'row',
    height: HOOGTE + 26,
  },
  yAs: {
    width: 24,
  },
  yLabel: {
    position: 'absolute',
    right: 0,
  },
  asTekst: {
    fontFamily: lettertypen.tekst,
    fontSize: 12,
    lineHeight: 16,
    color: kleuren.tekstGrijs,
  },
  plot: {
    flex: 1,
    minWidth: 0,
  },
  kolom: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
  // Vaste breedte: op een smal scherm mag het label buiten zijn kolom komen.
  xLabel: {
    width: 44,
    textAlign: 'center',
  },
  label: {
    position: 'absolute',
    width: LABEL_BREEDTE,
    alignItems: 'center',
    pointerEvents: 'none',
  },
  labelTekst: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
    overflow: 'hidden',
    backgroundColor: kleuren.paarsDonker,
    fontFamily: lettertypen.tekstVet,
    fontSize: 12,
    lineHeight: 16,
    color: kleuren.kaart,
  },
});
