/** KPI-kaart: icoon, groot getal, label en een korte extra regel (bv. "+14 deze maand"). */
import type { LucideIcon } from 'lucide-react-native';
import { StyleSheet, Text, View } from 'react-native';

import { Card } from '@/components/ui';
import { afstanden, kleuren, lettertypen } from '@/constants/theme';

type StatCardProps = {
  titel: string;
  waarde: number;
  icoon: LucideIcon;
  extra?: string;
};

export function StatCard({ titel, waarde, icoon: Icoon, extra }: StatCardProps) {
  return (
    <Card style={styles.kaart}>
      <View style={styles.kop}>
        <Text style={styles.titel}>{titel}</Text>
        <View style={styles.icoon}>
          <Icoon size={18} color={kleuren.paarsAccent} />
        </View>
      </View>
      <Text style={styles.waarde}>{waarde}</Text>
      {extra ? <Text style={styles.extra}>{extra}</Text> : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  kaart: {
    // Samen op één rij als er plaats is, anders onder elkaar.
    flexGrow: 1,
    flexBasis: 200,
    gap: afstanden.xs,
  },
  kop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: afstanden.sm,
  },
  titel: {
    flex: 1,
    fontFamily: lettertypen.tekstMedium,
    fontSize: 14,
    color: kleuren.tekstGrijs,
  },
  icoon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: kleuren.lilaLicht,
  },
  waarde: {
    fontFamily: lettertypen.tekstExtraVet,
    fontSize: 30,
    color: kleuren.aubergine,
  },
  extra: {
    fontFamily: lettertypen.tekstMedium,
    fontSize: 13,
    color: kleuren.rozeDonker,
  },
});
