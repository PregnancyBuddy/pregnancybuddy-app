/** Paars-roze banner: groet, hoeveel buddy's wachten en een knop naar de erkenningen. */
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { Pressable, StyleSheet, Text } from 'react-native';

import { beheerMaten, kleuren, knopHoogte, lettertypen, ringKaartVerloop } from '@/constants/theme';
import { wachtendeBuddysTekst } from '@/utils/beheerDashboard';
import { dagdeel } from '@/utils/zwangerschapsweek';

const GROET = { ochtend: 'Goedemorgen', middag: 'Goedemiddag', avond: 'Goedenavond' } as const;

type DashboardBannerProps = { voornaam: string; wachtend: number };

export function DashboardBanner({ voornaam, wachtend }: DashboardBannerProps) {
  return (
    <LinearGradient
      colors={ringKaartVerloop.kleuren}
      locations={[0, 0.55, 1]}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={styles.banner}>
      <Text role="heading" style={styles.groet}>{`${GROET[dagdeel()]}, ${voornaam}`}</Text>
      <Text style={styles.uitleg}>
        {wachtend === 0
          ? "Er wachten geen buddy's op je goedkeuring."
          : `${wachtendeBuddysTekst(wachtend)} op je goedkeuring.`}
      </Text>
      {wachtend > 0 ? (
        <Pressable
          role="button"
          accessibilityLabel="Nu bekijken"
          onPress={() => router.navigate('/beheer/erkenning')}
          style={({ pressed }) => [styles.knop, pressed && styles.ingedrukt]}>
          <Text style={styles.knopTekst}>Nu bekijken</Text>
        </Pressable>
      ) : null}
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  banner: {
    flexGrow: 1,
    minHeight: 200,
    alignItems: 'flex-start',
    justifyContent: 'center',
    padding: 26,
    borderRadius: beheerMaten.kaartHoek,
  },
  groet: {
    fontFamily: lettertypen.tekstExtraVet,
    fontSize: 26,
    lineHeight: 34,
    letterSpacing: -0.3,
    color: kleuren.kaart,
  },
  uitleg: {
    marginTop: 4,
    fontFamily: lettertypen.tekst,
    fontSize: 16,
    lineHeight: 22,
    color: kleuren.lilaLicht,
  },
  knop: {
    minHeight: knopHoogte,
    justifyContent: 'center',
    marginTop: 14,
    paddingHorizontal: 18,
    borderRadius: 10,
    backgroundColor: kleuren.kaart,
  },
  knopTekst: {
    fontFamily: lettertypen.tekstVet,
    fontSize: 14,
    color: kleuren.paarsDonker,
  },
  ingedrukt: {
    opacity: 0.8,
  },
});
