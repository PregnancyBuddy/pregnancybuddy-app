/** Lijngrafiek van het aantal per week. Ga over een week (of tik erop) om het aantal te zien; standaard de laatste week. */
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Line, Path } from 'react-native-svg';

import { AppText, Card } from '@/components/ui';
import { afstanden, kleuren, lettertypen, zwangerKleuren } from '@/constants/theme';
import { asStappen } from '@/utils/beheerDashboard';

type LijnGrafiekProps = {
  titel: string;
  punten: { week: string; aantal: number }[];
};

const HOOGTE = 190;
const BOVEN = 12;
const AS_BREEDTE = 32;

export function LijnGrafiek({ titel, punten }: LijnGrafiekProps) {
  const [breedte, setBreedte] = useState(0);
  const [gekozen, setGekozen] = useState<number | null>(null);

  const stappen = asStappen(punten.map((p) => p.aantal));
  const maximum = stappen[stappen.length - 1];
  const kolom = punten.length > 0 ? breedte / punten.length : 0;
  const x = (i: number) => kolom * (i + 0.5);
  const y = (aantal: number) => BOVEN + (HOOGTE - BOVEN) * (1 - aantal / maximum);

  const actief = gekozen ?? punten.length - 1;
  const punt = punten[actief];
  const lijn = punten.map((p, i) => `${i === 0 ? 'M' : 'L'}${x(i)} ${y(p.aantal)}`).join(' ');
  const vlak = `${lijn} L${x(punten.length - 1)} ${HOOGTE} L${x(0)} ${HOOGTE} Z`;
  // Smalle kolommen: enkel om de twee weken een label, zodat ze niet over elkaar vallen.
  const elkLabel = kolom >= 52 ? 1 : 2;

  return (
    <Card style={styles.kaart}>
      <View style={styles.kop}>
        <View>
          <AppText variant="subtitle" role="heading">
            {titel}
          </AppText>
          <AppText variant="caption">{`Laatste ${punten.length} weken`}</AppText>
        </View>
        {punt ? (
          <View style={styles.waarde} aria-live="polite">
            <Text style={styles.aantal}>{punt.aantal}</Text>
            <AppText variant="caption">{`week van ${punt.week}`}</AppText>
          </View>
        ) : null}
      </View>

      <View style={styles.grafiek}>
        <View style={styles.yAs}>
          {stappen.map((s) => (
            <Text key={s} style={[styles.asTekst, styles.yLabel, { top: y(s) - 8 }]}>
              {s}
            </Text>
          ))}
        </View>
        <View style={styles.plot} onLayout={(e) => setBreedte(e.nativeEvent.layout.width)}>
          {breedte > 0 && punt ? (
            <>
              <Svg width={breedte} height={HOOGTE + 8}>
                {stappen.map((s) => (
                  <Line key={s} x1={0} x2={breedte} y1={y(s)} y2={y(s)} stroke={zwangerKleuren.randLicht} strokeWidth={1} />
                ))}
                <Path d={vlak} fill={kleuren.paarsAccent} fillOpacity={0.1} />
                <Line x1={x(actief)} x2={x(actief)} y1={BOVEN} y2={HOOGTE} stroke={kleuren.grijsLicht} strokeWidth={1} />
                <Path
                  d={lijn}
                  fill="none"
                  stroke={kleuren.paarsAccent}
                  strokeWidth={2}
                  strokeLinejoin="round"
                  strokeLinecap="round"
                />
                <Circle
                  cx={x(actief)}
                  cy={y(punt.aantal)}
                  r={6}
                  fill={kleuren.paarsAccent}
                  stroke={kleuren.kaart}
                  strokeWidth={2}
                />
              </Svg>
              <View style={styles.kolommen}>
                {punten.map((p, i) => (
                  <Pressable
                    key={p.week}
                    role="button"
                    accessibilityLabel={`Week van ${p.week}: ${p.aantal}`}
                    onHoverIn={() => setGekozen(i)}
                    onHoverOut={() => setGekozen(null)}
                    onFocus={() => setGekozen(i)}
                    onBlur={() => setGekozen(null)}
                    onPress={() => setGekozen(i)}
                    style={styles.kolom}>
                    <Text style={[styles.asTekst, styles.xLabel]} numberOfLines={1}>
                      {(punten.length - 1 - i) % elkLabel === 0 ? p.week : ''}
                    </Text>
                  </Pressable>
                ))}
              </View>
            </>
          ) : null}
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
  kop: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: afstanden.md,
  },
  waarde: {
    marginLeft: 'auto',
    alignItems: 'flex-end',
  },
  aantal: {
    fontFamily: lettertypen.tekstExtraVet,
    fontSize: 22,
    lineHeight: 26,
    color: kleuren.aubergine,
  },
  grafiek: {
    flexDirection: 'row',
    height: HOOGTE + 28,
  },
  yAs: {
    width: AS_BREEDTE,
  },
  yLabel: {
    position: 'absolute',
    right: afstanden.sm,
  },
  // Vaste breedte: op een smal scherm mag het label buiten zijn kolom komen.
  xLabel: {
    width: 52,
    maxWidth: 52,
    textAlign: 'center',
  },
  asTekst: {
    fontFamily: lettertypen.tekstMedium,
    fontSize: 12,
    lineHeight: 16,
    color: kleuren.tekstGrijs,
  },
  plot: {
    flex: 1,
    minWidth: 0,
  },
  kolommen: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
  },
  kolom: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
});
