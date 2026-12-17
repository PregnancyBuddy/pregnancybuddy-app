/** Basis van elk beheerscherm: titel, ondertitel, eventueel een knop rechts, en de scrollbare inhoud. */
import type { ReactNode } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui';
import { afstanden, kleuren } from '@/constants/theme';
import { useBeheer } from '@/hooks/useBeheer';

type BeheerPaginaProps = {
  /** Het dashboard heeft geen titel: daar is de groet in de banner de kop. */
  titel?: string;
  ondertitel?: string;
  /** Knop rechts van de titel, bv. "+ Nieuwe taak". */
  actie?: ReactNode;
  children: ReactNode;
};

export function BeheerPagina({ titel, ondertitel, actie, children }: BeheerPaginaProps) {
  const { data, fout } = useBeheer();

  return (
    <ScrollView contentContainerStyle={styles.inhoud}>
      {titel ? (
        <View style={styles.kop}>
          <View style={styles.titels}>
            <AppText variant="title" role="heading">
              {titel}
            </AppText>
            {ondertitel ? <AppText variant="caption">{ondertitel}</AppText> : null}
          </View>
          {actie}
        </View>
      ) : null}
      {fout ? <AppText>De gegevens konden niet geladen worden. Probeer het later opnieuw.</AppText> : null}
      {!fout && !data ? <ActivityIndicator color={kleuren.paarsAccent} accessibilityLabel="Laden" /> : null}
      {data ? children : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  inhoud: {
    padding: afstanden.xl,
    paddingTop: 0,
    gap: afstanden.lg,
  },
  kop: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: afstanden.md,
  },
  titels: {
    flexShrink: 1,
    gap: afstanden.xs,
  },
});
