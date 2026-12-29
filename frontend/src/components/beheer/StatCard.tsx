/** KPI-kaart: gekleurd icoon met label, daaronder het grote getal en rechts een korte extra (bv. "+12 deze maand"). */
import type { LucideIcon } from 'lucide-react-native';
import { StyleSheet, Text, View } from 'react-native';

import { afstanden, badgeKleuren, kleuren, lettertypen } from '@/constants/theme';

import { BeheerKaart } from './BeheerKaart';
import type { BadgeKleur } from './StatusBadge';

type StatCardProps = {
  titel: string;
  waarde: number;
  icoon: LucideIcon;
  /** Kleur van het icoon. */
  kleur: BadgeKleur;
  /** goed = groen (bv. groei), aandacht = oranje (bv. dringend). */
  extra?: { tekst: string; soort: 'goed' | 'aandacht' };
};

export function StatCard({ titel, waarde, icoon: Icoon, kleur, extra }: StatCardProps) {
  return (
    <BeheerKaart style={styles.kaart}>
      <View style={styles.kop}>
        <View style={[styles.icoon, { backgroundColor: badgeKleuren[kleur].achtergrond }]}>
          <Icoon size={20} color={badgeKleuren[kleur].tekst} />
        </View>
        <Text style={styles.titel}>{titel}</Text>
      </View>
      <View style={styles.onder}>
        <Text style={styles.waarde}>{waarde}</Text>
        {extra ? (
          <Text style={[styles.extra, { color: badgeKleuren[extra.soort === 'goed' ? 'groen' : 'oranje'].tekst }]}>
            {extra.tekst}
          </Text>
        ) : null}
      </View>
    </BeheerKaart>
  );
}

const styles = StyleSheet.create({
  kaart: {
    // Samen op één rij als er plaats is, anders onder elkaar.
    flexGrow: 1,
    flexBasis: 200,
    paddingHorizontal: 18,
    paddingVertical: 18,
    gap: afstanden.md,
  },
  kop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  icoon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  titel: {
    flex: 1,
    fontFamily: lettertypen.tekstHalfvet,
    fontSize: 14,
    color: kleuren.tekstGrijs,
  },
  onder: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    columnGap: afstanden.sm,
  },
  waarde: {
    fontFamily: lettertypen.tekstExtraVet,
    fontSize: 32,
    lineHeight: 40,
    color: kleuren.aubergine,
  },
  extra: {
    fontFamily: lettertypen.tekstVet,
    fontSize: 12,
  },
});
