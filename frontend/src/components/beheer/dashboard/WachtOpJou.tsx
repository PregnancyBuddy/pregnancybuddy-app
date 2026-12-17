/** Kaart "Wacht op jou": wat de beheerder nu moet doen, met een link naar het juiste scherm. */
import { router } from 'expo-router';
import { ChevronRight } from 'lucide-react-native';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText, Card } from '@/components/ui';
import { afstanden, kleuren, knopHoogte, lettertypen, zwangerKleuren } from '@/constants/theme';
import type { WachtItem } from '@/utils/beheerDashboard';

import { StatusBadge, type BadgeKleur } from '../StatusBadge';

const TAG_KLEUR: Record<WachtItem['tag'], BadgeKleur> = {
  Meldingen: 'rood',
  Erkenning: 'paars',
  Taakbibliotheek: 'oranje',
};

export function WachtOpJou({ items }: { items: WachtItem[] }) {
  return (
    <Card style={styles.kaart}>
      <AppText variant="subtitle" role="heading">
        Wacht op jou
      </AppText>
      <View>
        {items.length === 0 ? <AppText variant="caption">Alles is afgehandeld.</AppText> : null}
        {items.map((item, i) => (
          <Pressable
            key={item.sleutel}
            role="link"
            accessibilityLabel={`${item.tag}: ${item.tekst}`}
            onPress={() => router.navigate(item.href)}
            style={({ pressed }) => [styles.rij, i > 0 && styles.lijn, pressed && styles.ingedrukt]}>
            <View style={styles.tag}>
              <StatusBadge tekst={item.tag} kleur={TAG_KLEUR[item.tag]} />
            </View>
            <AppText style={styles.tekst}>{item.tekst}</AppText>
            <ChevronRight size={18} color={kleuren.tekstGrijs} />
          </Pressable>
        ))}
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  kaart: {
    gap: afstanden.sm,
  },
  rij: {
    minHeight: knopHoogte + afstanden.sm,
    flexDirection: 'row',
    alignItems: 'center',
    gap: afstanden.md,
    paddingVertical: afstanden.sm,
  },
  lijn: {
    borderTopWidth: 1,
    borderTopColor: zwangerKleuren.randLicht,
  },
  ingedrukt: {
    opacity: 0.7,
  },
  tag: {
    width: 120,
  },
  tekst: {
    flex: 1,
    fontFamily: lettertypen.tekstMedium,
    fontSize: 15,
  },
});
