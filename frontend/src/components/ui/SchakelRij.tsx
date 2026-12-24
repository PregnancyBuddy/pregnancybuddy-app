/** Rij met een titel, uitleg en een aan/uit-schakelaar (V09, V16). De hele rij is aantikbaar. */
import type { LucideIcon } from 'lucide-react-native';
import { Pressable, StyleSheet, View } from 'react-native';

import { kleuren, lettertypen, tijdlijnKleuren, zwangerKleuren } from '@/constants/theme';

import { Tekst, useGroteTekst } from './Tekst';

type SchakelRijProps = {
  icoon?: LucideIcon;
  titel: string;
  uitleg?: string;
  aan: boolean;
  onWissel: (aan: boolean) => void;
  laatste?: boolean;
};

export function SchakelRij({ icoon: Icoon, titel, uitleg, aan, onWissel, laatste = false }: SchakelRijProps) {
  // Bij heel grote tekst krijgt de tekst de plaats van het icoon.
  const groot = useGroteTekst();
  return (
    <Pressable
      onPress={() => onWissel(!aan)}
      accessibilityRole="switch"
      accessibilityState={{ checked: aan }}
      accessibilityLabel={titel}
      accessibilityHint={uitleg}
      style={[styles.rij, !laatste && styles.lijn]}>
      {Icoon && !groot ? (
        <View style={styles.vak}>
          <Icoon color={kleuren.paarsAccent} size={18} />
        </View>
      ) : null}
      <View style={styles.tekst}>
        <Tekst style={styles.titel}>{titel}</Tekst>
        {uitleg ? <Tekst style={styles.uitleg}>{uitleg}</Tekst> : null}
      </View>
      <View style={[styles.schakelaar, aan && styles.schakelaarAan]}>
        <View style={styles.bol} />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  rij: {
    minHeight: 56,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 10,
  },
  lijn: {
    borderBottomWidth: 1,
    borderBottomColor: tijdlijnKleuren.lijn,
  },
  vak: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: kleuren.lilaLicht,
  },
  tekst: {
    flex: 1,
    gap: 2,
  },
  titel: {
    fontFamily: lettertypen.tekstMedium,
    fontSize: 15,
    lineHeight: 20,
    color: kleuren.aubergine,
  },
  uitleg: {
    fontFamily: lettertypen.tekst,
    fontSize: 12,
    lineHeight: 17,
    color: kleuren.tekstGrijs,
  },
  schakelaar: {
    width: 52,
    height: 32,
    padding: 3,
    borderRadius: 16,
    alignItems: 'flex-start',
    // Donker genoeg om ook in de uit-stand op te vallen.
    backgroundColor: kleuren.grijsLicht,
  },
  schakelaarAan: {
    alignItems: 'flex-end',
    backgroundColor: zwangerKleuren.groenblauw,
  },
  bol: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: kleuren.kaart,
  },
});
