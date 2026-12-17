/** Paars-roze banner: groet, hoeveel buddy's wachten en een knop naar de erkenningen. */
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/ui';
import { afronding, afstanden, bannerVerloop, kleuren, lettertypen } from '@/constants/theme';
import { dagdeel } from '@/utils/zwangerschapsweek';

const GROET = { ochtend: 'Goedemorgen', middag: 'Goedemiddag', avond: 'Goedenavond' } as const;

type DashboardBannerProps = { voornaam: string; wachtend: number };

function wachtTekst(aantal: number): string {
  if (aantal === 0) return "Er wachten geen buddy's op je goedkeuring";
  return aantal === 1 ? '1 buddy wacht op je goedkeuring' : `${aantal} buddy's wachten op je goedkeuring`;
}

export function DashboardBanner({ voornaam, wachtend }: DashboardBannerProps) {
  return (
    <LinearGradient
      colors={bannerVerloop.kleuren}
      locations={bannerVerloop.posities}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={styles.banner}>
      <View style={styles.teksten}>
        <Text style={styles.groet}>{`${GROET[dagdeel()]}, ${voornaam}`}</Text>
        <Text style={styles.uitleg}>{wachtTekst(wachtend)}</Text>
      </View>
      {wachtend > 0 ? (
        <Button variant="light" title="Nu bekijken" onPress={() => router.navigate('/beheer/erkenning')} />
      ) : null}
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  banner: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: afstanden.lg,
    padding: afstanden.xl,
    borderRadius: afronding.kaart,
  },
  teksten: {
    flexShrink: 1,
    gap: afstanden.xs,
  },
  groet: {
    fontFamily: lettertypen.tekstExtraVet,
    fontSize: 24,
    lineHeight: 30,
    color: kleuren.kaart,
  },
  uitleg: {
    fontFamily: lettertypen.tekstMedium,
    fontSize: 16,
    lineHeight: 22,
    color: kleuren.kaart,
  },
});
