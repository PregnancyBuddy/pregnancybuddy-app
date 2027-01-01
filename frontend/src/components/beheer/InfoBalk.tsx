/** Smalle balk met een icoon en een korte uitleg of waarschuwing boven een tabel. */
import type { LucideIcon } from 'lucide-react-native';
import { StyleSheet, Text, View } from 'react-native';

import { badgeKleuren, beheerMaten, lettertypen } from '@/constants/theme';

type InfoBalkProps = {
  tekst: string;
  icoon: LucideIcon;
  /** paars = uitleg, oranje = waarschuwing. */
  kleur?: 'paars' | 'oranje';
};

export function InfoBalk({ tekst, icoon: Icoon, kleur = 'paars' }: InfoBalkProps) {
  const { achtergrond, tekst: tekstKleur } = badgeKleuren[kleur];
  return (
    <View role={kleur === 'oranje' ? 'alert' : undefined} style={[styles.balk, { backgroundColor: achtergrond }]}>
      <Icoon size={18} color={tekstKleur} />
      <Text style={[styles.tekst, { color: kleur === 'oranje' ? tekstKleur : '#3D3358' }]}>{tekst}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  balk: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderRadius: beheerMaten.veldHoek,
  },
  tekst: {
    flex: 1,
    fontFamily: lettertypen.tekstMedium,
    fontSize: 14,
    lineHeight: 20,
  },
});
