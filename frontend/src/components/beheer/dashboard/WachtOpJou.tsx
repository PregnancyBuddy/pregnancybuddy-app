/** Kaart "Wacht op jou": per scherm hoeveel er nog te doen is, met een link ernaartoe. */
import { router } from 'expo-router';
import { ChevronRight } from 'lucide-react-native';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui';
import { afstanden, kleuren, knopHoogte, lettertypen, zwangerKleuren } from '@/constants/theme';
import type { WachtItem } from '@/utils/beheerDashboard';

import { BeheerKaart } from '../BeheerKaart';
import { StatusBadge, type BadgeKleur } from '../StatusBadge';
import { KaartTitel } from './KaartTitel';

const TAG_KLEUR: Record<WachtItem['tag'], BadgeKleur> = {
  Erkenning: 'paars',
  Meldingen: 'oranje',
  Taakbibliotheek: 'groen',
};

export function WachtOpJou({ items }: { items: WachtItem[] }) {
  return (
    <BeheerKaart style={styles.kaart}>
      <KaartTitel titel="Wacht op jou" />
      <View>
        {items.length === 0 ? <AppText variant="caption">Alles is afgehandeld.</AppText> : null}
        {items.map((item, i) => (
          <Pressable
            key={item.tag}
            role="link"
            accessibilityLabel={`${item.tag}: ${item.tekst}`}
            onPress={() => router.navigate(item.href)}
            style={({ pressed }) => [styles.rij, i > 0 && styles.lijn, pressed && styles.ingedrukt]}>
            <View>
              <StatusBadge tekst={item.tag} kleur={TAG_KLEUR[item.tag]} />
            </View>
            <AppText style={styles.tekst}>{item.tekst}</AppText>
            <ChevronRight size={18} color={kleuren.tekstGrijs} />
          </Pressable>
        ))}
      </View>
    </BeheerKaart>
  );
}

const styles = StyleSheet.create({
  kaart: {
    flexGrow: 1,
    gap: afstanden.xs,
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
  tekst: {
    flex: 1,
    fontFamily: lettertypen.tekstHalfvet,
    fontSize: 14,
    lineHeight: 18,
  },
});
