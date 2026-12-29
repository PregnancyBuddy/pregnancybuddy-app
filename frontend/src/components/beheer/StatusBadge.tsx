/** Gekleurde pill voor een status, bv. "In afwachting" (oranje) of "Voltooid" (groen). */
import { StyleSheet, Text, View } from 'react-native';

import { afronding, badgeKleuren, lettertypen } from '@/constants/theme';

export type BadgeKleur = keyof typeof badgeKleuren;

type StatusBadgeProps = {
  tekst: string;
  kleur: BadgeKleur;
};

export function StatusBadge({ tekst, kleur }: StatusBadgeProps) {
  return (
    <View style={[styles.pil, { backgroundColor: badgeKleuren[kleur].achtergrond }]}>
      <Text style={[styles.tekst, { color: badgeKleuren[kleur].tekst }]}>{tekst}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  pil: {
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: afronding.pil,
  },
  tekst: {
    fontFamily: lettertypen.tekstVet,
    fontSize: 12,
    lineHeight: 16,
  },
});
