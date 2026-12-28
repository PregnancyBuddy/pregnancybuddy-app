/** Vier ronde snelkoppelingen op Home (V02): checklist, dagboek, info en luisteren. */
import { router, type Href } from 'expo-router';
import { BookHeart, BookOpen, Headphones, ListChecks, type LucideIcon } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';

import { Tekst, useGroteTekst } from '@/components/ui';
import { kleuren, lettertypen, zwangerKleuren } from '@/constants/theme';

const KNOPPEN: { id: 'checklist' | 'dagboek' | 'info' | 'luisteren'; icoon: LucideIcon; vak: string; kleur: string; naar: Href }[] = [
  { id: 'checklist', icoon: ListChecks, vak: kleuren.lilaLicht, kleur: kleuren.paarsAccent, naar: '/tijdlijn?weergave=alsChecklist' },
  { id: 'dagboek', icoon: BookHeart, vak: '#FCE4EE', kleur: kleuren.rozeDonker, naar: '/dagboek' },
  { id: 'info', icoon: BookOpen, vak: zwangerKleuren.groenblauwHalo, kleur: zwangerKleuren.groenblauwTekst, naar: '/info' },
  { id: 'luisteren', icoon: Headphones, vak: '#E3ECFA', kleur: '#2F5DA8', naar: '/luisteren' },
];

/** Na de geboorte (V29) is er geen checklist meer. */
export function SnelKnoppen({ geboren }: { geboren: boolean }) {
  const { t } = useTranslation();
  // Vier naast elkaar; bij grote tekst twee.
  const breedte = useGroteTekst() ? '46%' : '22%';
  return (
    <View style={styles.rij}>
      {KNOPPEN.filter((k) => !geboren || k.id !== 'checklist').map(({ id, icoon: Icoon, vak, kleur, naar }) => (
        <Pressable
          key={id}
          // navigate en niet push: Tijdlijn is een tab.
          onPress={() => router.navigate(naar)}
          accessibilityRole="button"
          style={({ pressed }) => [styles.knop, { flexBasis: breedte }, pressed && styles.ingedrukt]}>
          <View style={[styles.vak, { backgroundColor: vak }]}>
            <Icoon color={kleur} size={24} />
          </View>
          <Tekst style={styles.tekst}>{t(`home.snel.${id}`)}</Tekst>
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  rij: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 4,
  },
  knop: {
    flexGrow: 1,
    alignItems: 'center',
    gap: 6,
    paddingVertical: 4,
  },
  ingedrukt: {
    opacity: 0.7,
  },
  vak: {
    width: 56,
    height: 56,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tekst: {
    textAlign: 'center',
    fontFamily: lettertypen.tekstVet,
    fontSize: 12,
    lineHeight: 16,
    color: kleuren.aubergine,
  },
});
