/** Tabel in een witte kaart. Elke kolom zegt zelf wat ze toont; op een smal scherm kan je horizontaal scrollen. */
import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { afstanden, kleuren, lettertypen, zwangerKleuren } from '@/constants/theme';

import { BeheerKaart } from './BeheerKaart';

export type Kolom<Rij> = {
  titel: string;
  /** Een tekst krijgt vanzelf de tabelstijl; geef een element voor een badge of knop. */
  toon: (rij: Rij) => ReactNode;
  /** Hoe breed ten opzichte van de andere kolommen (standaard 1). */
  flex?: number;
};

type DataTableProps<Rij> = {
  kolommen: Kolom<Rij>[];
  rijen: Rij[];
  sleutel: (rij: Rij) => string;
  leegTekst: string;
  /** Onder deze breedte wordt de tabel horizontaal scrollbaar. */
  minBreedte?: number;
  /** false = zonder eigen kaart, bv. als de tabel al in een kaart staat. */
  kader?: boolean;
};

export function DataTable<Rij>({
  kolommen,
  rijen,
  sleutel,
  leegTekst,
  minBreedte = 720,
  kader = true,
}: DataTableProps<Rij>) {
  const Kader = kader ? BeheerKaart : View;
  return (
    <Kader style={kader && styles.kaart}>
      <ScrollView horizontal contentContainerStyle={styles.scroll}>
        <View role="table" style={[styles.tabel, { minWidth: minBreedte }]}>
          <View role="row" style={[styles.rij, styles.kop]}>
            {kolommen.map((k) => (
              <View key={k.titel} role="columnheader" style={[styles.cel, { flex: k.flex ?? 1 }]}>
                <Text style={styles.kopTekst}>{k.titel}</Text>
              </View>
            ))}
          </View>
          {rijen.map((rij) => (
            <View key={sleutel(rij)} role="row" testID={`rij-${sleutel(rij)}`} style={styles.rij}>
              {kolommen.map((k) => {
                const inhoud = k.toon(rij);
                return (
                  <View key={k.titel} role="cell" style={[styles.cel, { flex: k.flex ?? 1 }]}>
                    {typeof inhoud === 'string' ? <Text style={styles.tekst}>{inhoud}</Text> : inhoud}
                  </View>
                );
              })}
            </View>
          ))}
          {rijen.length === 0 ? <Text style={styles.leeg}>{leegTekst}</Text> : null}
        </View>
      </ScrollView>
    </Kader>
  );
}

const styles = StyleSheet.create({
  kaart: {
    padding: 0,
    overflow: 'hidden',
  },
  scroll: {
    flexGrow: 1,
  },
  tabel: {
    flex: 1,
  },
  rij: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 52,
    paddingHorizontal: afstanden.sm,
    borderTopWidth: 1,
    borderTopColor: zwangerKleuren.randLicht,
  },
  kop: {
    minHeight: 44,
    borderTopWidth: 0,
  },
  cel: {
    paddingHorizontal: afstanden.md,
    paddingVertical: afstanden.sm,
  },
  kopTekst: {
    fontFamily: lettertypen.tekstVet,
    fontSize: 12,
    letterSpacing: 0.4,
    textTransform: 'uppercase',
    color: kleuren.tekstGrijs,
  },
  tekst: {
    fontFamily: lettertypen.tekst,
    fontSize: 14,
    lineHeight: 20,
    color: kleuren.aubergine,
  },
  leeg: {
    padding: afstanden.xl,
    textAlign: 'center',
    fontFamily: lettertypen.tekst,
    fontSize: 14,
    color: kleuren.tekstGrijs,
  },
});
