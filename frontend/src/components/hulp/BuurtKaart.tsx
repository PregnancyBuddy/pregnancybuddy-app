/** Getekend kaartje met bolletjes (V10): hoeveel buddy's er in de buurt zijn. Enkel decoratie, nooit echte plaatsen. */
import { MapPin } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Path, Rect } from 'react-native-svg';

import { Card, Tekst } from '@/components/ui';
import { kleuren, lettertypen, zwangerKleuren } from '@/constants/theme';

/** Vaste plekken op de tekening. */
const PLEKKEN = [
  [70, 52],
  [262, 44],
  [120, 140],
  [300, 128],
  [214, 86],
] as const;

export function BuurtKaart({ aantal }: { aantal: number }) {
  const { t } = useTranslation();
  return (
    <Card style={styles.kaart}>
      <View style={styles.tekening} accessible={false} importantForAccessibility="no-hide-descendants">
        <Svg width="100%" height="100%" viewBox="0 0 350 180" preserveAspectRatio="xMidYMid slice">
          <Rect width={350} height={180} fill="#F1ECF8" />
          <Path d="M-10 60 L150 90 L360 30 M60 -10 L100 190 M230 -10 L200 190 M-10 150 L360 120" stroke="#FFFFFF" strokeWidth={10} fill="none" />
          <Path d="M290 190 Q310 110 360 90" stroke="#CFE3F5" strokeWidth={16} fill="none" />
          {PLEKKEN.slice(0, aantal).map(([x, y]) => (
            <Circle key={x} cx={x} cy={y} r={18} fill={zwangerKleuren.groenblauw} fillOpacity={0.22} />
          ))}
          {PLEKKEN.slice(0, aantal).map(([x, y]) => (
            <Circle key={x} cx={x} cy={y} r={7} fill={zwangerKleuren.groenblauw} stroke="#FFFFFF" strokeWidth={2} />
          ))}
          <Circle cx={172} cy={104} r={12} fill="#2F5DA8" stroke="#FFFFFF" strokeWidth={4} />
        </Svg>
      </View>
      <View style={styles.rij}>
        <MapPin color={kleuren.paarsAccent} size={20} />
        <View style={styles.tekst}>
          <Tekst style={styles.titel}>{t('hulpVragen.inBuurt', { count: aantal })}</Tekst>
          <Tekst style={styles.uitleg}>{t('hulpVragen.geenAdres')}</Tekst>
        </View>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  kaart: {
    padding: 0,
    overflow: 'hidden',
  },
  tekening: {
    height: 150,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    overflow: 'hidden',
  },
  rij: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 14,
  },
  tekst: {
    flex: 1,
  },
  titel: {
    fontFamily: lettertypen.tekstVet,
    fontSize: 15,
    color: kleuren.aubergine,
  },
  uitleg: {
    fontFamily: lettertypen.tekst,
    fontSize: 12,
    color: kleuren.tekstGrijs,
  },
});
