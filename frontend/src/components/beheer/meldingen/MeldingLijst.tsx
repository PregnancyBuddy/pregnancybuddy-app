/** Lijst van meldingen links op het scherm: de open meldingen eerst, de gekozen melding met een paarse rand. */
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { StatusBadge } from '@/components/beheer/StatusBadge';
import { beheerMaten, kleuren, lettertypen, zwangerKleuren } from '@/constants/theme';
import type { Melding } from '@/services/beheerder';

import { meldingOndertitel } from './tekst';

type MeldingLijstProps = {
  meldingen: Melding[];
  gekozenId: string | null;
  onKies: (id: string) => void;
};

export function MeldingLijst({ meldingen, gekozenId, onKies }: MeldingLijstProps) {
  // Open meldingen bovenaan, daarna de afgesloten. Binnen elke groep blijft de volgorde van de data.
  const gesorteerd = [...meldingen].sort((a, b) => Number(a.status === 'afgesloten') - Number(b.status === 'afgesloten'));

  if (gesorteerd.length === 0) {
    return <Text style={styles.leeg}>Er zijn geen meldingen.</Text>;
  }

  return (
    <View style={styles.lijst} role="list">
      {gesorteerd.map((m) => {
        const gekozen = m.id === gekozenId;
        return (
          <Pressable
            key={m.id}
            role="button"
            aria-selected={gekozen}
            accessibilityLabel={`${m.titel}, ${meldingOndertitel(m)}`}
            onPress={() => onKies(m.id)}
            style={({ pressed }) => [styles.item, gekozen && styles.gekozen, pressed && styles.ingedrukt]}>
            <View style={styles.boven}>
              <Text style={[styles.titel, m.status === 'afgesloten' && styles.titelAf]}>{m.titel}</Text>
              {m.status === 'afgesloten' ? (
                <StatusBadge tekst="Afgesloten" kleur="paars" />
              ) : m.dringend ? (
                <StatusBadge tekst="Dringend" kleur="rood" />
              ) : null}
            </View>
            <Text style={styles.ondertitel}>{meldingOndertitel(m)}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  lijst: {
    gap: 10,
  },
  item: {
    gap: 4,
    padding: 14,
    borderRadius: beheerMaten.veldHoek,
    borderWidth: 1,
    borderColor: zwangerKleuren.randLicht,
    backgroundColor: kleuren.kaart,
  },
  gekozen: {
    borderWidth: 2,
    borderColor: kleuren.paarsAccent,
    // Iets minder padding zodat de tekst niet verspringt door de dikkere rand.
    padding: 13,
  },
  ingedrukt: {
    opacity: 0.8,
  },
  boven: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  titel: {
    flexShrink: 1,
    fontFamily: lettertypen.tekstVet,
    fontSize: 15,
    color: kleuren.aubergine,
  },
  titelAf: {
    color: kleuren.tekstGrijs,
  },
  ondertitel: {
    fontFamily: lettertypen.tekstMedium,
    fontSize: 13,
    color: kleuren.tekstGrijs,
  },
  leeg: {
    fontFamily: lettertypen.tekstMedium,
    fontSize: 14,
    color: kleuren.tekstGrijs,
  },
});
