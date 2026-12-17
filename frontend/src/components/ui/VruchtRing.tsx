/** Voortgangsring van V02: hoeveel van de 40 weken voorbij is, met het fruit van deze week in het midden. */
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Defs, Line, LinearGradient, RadialGradient, Stop } from 'react-native-svg';

import { Fruit } from '@/components/Fruit';
import { kleuren } from '@/constants/theme';
import { TOTAAL_WEKEN, type FruitNaam } from '@/utils/zwangerschapsweek';

const GROOTTE = 220;
const MIDDEN = GROOTTE / 2;
const STRAAL = 94;
const OMTREK = 2 * Math.PI * STRAAL;
const SCHIJF = 150;
/** Streepjes op de grens van het 1ste/2de en 2de/3de trimester. */
const TRIMESTER_GRENZEN = [13, 27];

/** Punt op een cirkel rond het midden; week 0 staat bovenaan, en het gaat met de klok mee. */
function punt(week: number, straal: number) {
  const hoek = (week / TOTAAL_WEKEN) * 2 * Math.PI - Math.PI / 2;
  return { x: MIDDEN + straal * Math.cos(hoek), y: MIDDEN + straal * Math.sin(hoek) };
}

type VruchtRingProps = {
  week: number;
  fruit: FruitNaam;
};

export function VruchtRing({ week, fruit }: VruchtRingProps) {
  const lengte = (week / TOTAAL_WEKEN) * OMTREK;
  const stip = punt(week, STRAAL);
  // Het fruit groeit mee met de weken, zoals in het prototype.
  const fruitGrootte = Math.round(44 + week * 1.6);

  return (
    // De ring is decoratie: de tekst eronder ("Week 20 van 40") wordt voorgelezen.
    <View style={styles.ring} accessible={false} importantForAccessibility="no-hide-descendants">
      <Svg width={GROOTTE} height={GROOTTE} viewBox={`0 0 ${GROOTTE} ${GROOTTE}`}>
        <Defs>
          <LinearGradient id="ringVerloop" x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor="#FFFFFF" />
            <Stop offset="1" stopColor="#FFD3E6" />
          </LinearGradient>
          <RadialGradient id="schijfVerloop" cx="35%" cy="30%" r="75%">
            <Stop offset="0" stopColor="#FFFFFF" />
            <Stop offset="0.7" stopColor="#FBEFF6" />
            <Stop offset="1" stopColor="#F3E3F1" />
          </RadialGradient>
        </Defs>

        {/* Lege ring en het stuk dat al voorbij is (start bovenaan). */}
        <Circle cx={MIDDEN} cy={MIDDEN} r={STRAAL} fill="none" stroke="#FFFFFF" strokeOpacity={0.18} strokeWidth={16} />
        <Circle
          cx={MIDDEN}
          cy={MIDDEN}
          r={STRAAL}
          fill="none"
          stroke="url(#ringVerloop)"
          strokeWidth={16}
          strokeLinecap="round"
          strokeDasharray={`${lengte} ${OMTREK}`}
          transform={`rotate(-90 ${MIDDEN} ${MIDDEN})`}
        />

        {TRIMESTER_GRENZEN.map((w) => {
          const binnen = punt(w, 83);
          const buiten = punt(w, 105);
          return (
            <Line
              key={w}
              x1={binnen.x}
              y1={binnen.y}
              x2={buiten.x}
              y2={buiten.y}
              stroke="#FFFFFF"
              strokeOpacity={0.55}
              strokeWidth={2.5}
              strokeLinecap="round"
            />
          );
        })}

        {/* Stip op de huidige week. */}
        <Circle cx={stip.x} cy={stip.y} r={15} fill="#FFFFFF" fillOpacity={0.28} />
        <Circle cx={stip.x} cy={stip.y} r={9} fill="#FFFFFF" stroke={kleuren.rozeAccent} strokeWidth={4} />

        {/* Witte schijf in het midden. */}
        <Circle cx={MIDDEN} cy={MIDDEN} r={SCHIJF / 2} fill="url(#schijfVerloop)" />
      </Svg>

      <View style={styles.fruit}>
        <Fruit naam={fruit} grootte={fruitGrootte} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  ring: {
    width: GROOTTE,
    height: GROOTTE,
  },
  fruit: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
