/** Klein gekleurd label voor een status of korte aanduiding. */
import { StyleSheet, Text, View } from 'react-native';

import { afronding, kleuren, lettertypen } from '@/constants/theme';

export type BadgeKleur = 'lila' | 'roze' | 'mint' | 'geel' | 'grijs';

const tinten: Record<BadgeKleur, { achtergrond: string; tekst: string }> = {
  lila: { achtergrond: kleuren.lilaLicht, tekst: kleuren.paarsAccent },
  roze: { achtergrond: kleuren.rozeLicht, tekst: '#A3285A' },
  mint: { achtergrond: '#D8F1EA', tekst: '#1E6B5E' },
  geel: { achtergrond: '#FFF1D6', tekst: '#8A5A00' },
  grijs: { achtergrond: '#EEEAF3', tekst: kleuren.tekstGrijs },
};

type BadgeProps = {
  label: string;
  kleur?: BadgeKleur;
};

export function Badge({ label, kleur = 'lila' }: BadgeProps) {
  const tint = tinten[kleur];
  return (
    <View style={[styles.badge, { backgroundColor: tint.achtergrond }]}>
      <Text style={[styles.tekst, { color: tint.tekst }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: afronding.pil,
  },
  tekst: {
    fontFamily: lettertypen.tekstVet,
    fontSize: 12,
  },
});