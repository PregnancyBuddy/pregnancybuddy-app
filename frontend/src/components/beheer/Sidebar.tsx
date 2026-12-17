/** Zijbalk van het beheer: logo, menu in twee groepen, en onderaan wie aangemeld is met de uitlogknop. */
import { router, usePathname } from 'expo-router';
import { LogOut } from 'lucide-react-native';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Logo } from '@/components/Logo';
import { afstanden, beheerMaten, kleuren, knopHoogte, lettertypen, zwangerKleuren } from '@/constants/theme';
import { useAuth } from '@/hooks/useAuth';

import { beheerNavigatie, isActief } from './navigatie';

type SidebarProps = {
  /** Na een klik op een link, bv. om het menu op een klein scherm te sluiten. */
  onNavigeer?: () => void;
};

export function Sidebar({ onNavigeer }: SidebarProps) {
  const pad = usePathname();
  const { voornaam, meldAf } = useAuth();

  return (
    <View style={styles.zijbalk} role="navigation" aria-label="Beheer">
      <View style={styles.merk}>
        <Logo size={40} />
        <View>
          <Text style={styles.merkNaam}>PregnancyBuddy</Text>
          <Text style={styles.klein}>Beheer</Text>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.menu}>
        {beheerNavigatie.map(({ groep, items }) => (
          <View key={groep} style={styles.groep}>
            <Text style={styles.groepTitel}>{groep}</Text>
            {items.map(({ titel, href, icoon: Icoon }) => {
              const actief = isActief(pad, href);
              return (
                <Pressable
                  key={href}
                  role="link"
                  accessibilityLabel={titel}
                  accessibilityState={{ selected: actief }}
                  aria-current={actief ? 'page' : undefined}
                  onPress={() => {
                    router.navigate(href);
                    onNavigeer?.();
                  }}
                  style={({ pressed }) => [styles.item, actief && styles.itemActief, pressed && styles.ingedrukt]}>
                  <Icoon size={20} color={actief ? kleuren.paarsAccent : kleuren.tekstGrijs} />
                  <Text style={[styles.itemTekst, actief && styles.itemTekstActief]}>{titel}</Text>
                </Pressable>
              );
            })}
          </View>
        ))}
      </ScrollView>

      <View style={styles.profiel}>
        <View style={styles.avatar}>
          <Text style={styles.avatarTekst}>{voornaam.charAt(0).toUpperCase()}</Text>
        </View>
        <View style={styles.wie}>
          <Text style={styles.naam} numberOfLines={1}>
            {voornaam}
          </Text>
          <Text style={styles.klein}>Beheerder</Text>
        </View>
        <Pressable
          onPress={meldAf}
          role="button"
          accessibilityLabel="Uitloggen"
          style={({ pressed }) => [styles.uitloggen, pressed && styles.ingedrukt]}>
          <LogOut size={20} color={kleuren.tekstGrijs} />
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  zijbalk: {
    width: beheerMaten.zijbalk,
    flexShrink: 0,
    backgroundColor: kleuren.kaart,
    borderRightWidth: 1,
    borderRightColor: zwangerKleuren.randLicht,
    padding: afstanden.lg,
  },
  merk: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: afstanden.md,
    paddingBottom: afstanden.xl,
  },
  merkNaam: {
    fontFamily: lettertypen.tekstExtraVet,
    fontSize: 17,
    color: kleuren.aubergine,
  },
  klein: {
    fontFamily: lettertypen.tekstMedium,
    fontSize: 13,
    color: kleuren.tekstGrijs,
  },
  menu: {
    gap: afstanden.xl,
  },
  groep: {
    gap: afstanden.xs,
  },
  groepTitel: {
    fontFamily: lettertypen.tekstVet,
    fontSize: 11,
    letterSpacing: 1,
    color: kleuren.tekstGrijs,
    paddingHorizontal: afstanden.md,
    paddingBottom: afstanden.xs,
  },
  item: {
    minHeight: knopHoogte,
    flexDirection: 'row',
    alignItems: 'center',
    gap: afstanden.md,
    paddingHorizontal: afstanden.md,
    borderRadius: 12,
  },
  itemActief: {
    backgroundColor: kleuren.lilaLicht,
  },
  itemTekst: {
    fontFamily: lettertypen.tekstMedium,
    fontSize: 15,
    color: kleuren.tekstGrijs,
  },
  itemTekstActief: {
    fontFamily: lettertypen.tekstVet,
    color: kleuren.paarsAccent,
  },
  ingedrukt: {
    opacity: 0.7,
  },
  profiel: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: afstanden.sm,
    paddingTop: afstanden.lg,
    borderTopWidth: 1,
    borderTopColor: zwangerKleuren.randLicht,
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: kleuren.rozeLicht,
  },
  avatarTekst: {
    fontFamily: lettertypen.tekstVet,
    fontSize: 16,
    color: kleuren.rozeDonker,
  },
  wie: {
    flex: 1,
  },
  naam: {
    fontFamily: lettertypen.tekstVet,
    fontSize: 15,
    color: kleuren.aubergine,
  },
  uitloggen: {
    width: knopHoogte,
    height: knopHoogte,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
