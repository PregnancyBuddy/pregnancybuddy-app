/** Aantikbare rij in een witte kaart: icoon, titel, uitleg en een pijltje (V16, V20, V24). */
import { ChevronRight, type LucideIcon } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { kleuren, lettertypen, tijdlijnKleuren } from '@/constants/theme';

import { Tekst, useGroteTekst } from './Tekst';

type LijstRijProps = {
  icoon: LucideIcon;
  titel: string;
  uitleg?: string;
  onPress: () => void;
  /** In plaats van het pijltje, bv. de gekozen taal. */
  rechts?: ReactNode;
  /** Geen lijn onder de laatste rij. */
  laatste?: boolean;
  /** Opent de telefoon of een website: dan is het voor de schermlezer een link. */
  link?: boolean;
};

export function LijstRij({ icoon: Icoon, titel, uitleg, onPress, rechts, laatste = false, link = false }: LijstRijProps) {
  // Bij heel grote tekst krijgt de tekst de plaats van het icoon.
  const groot = useGroteTekst();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole={link ? 'link' : 'button'}
      style={({ pressed }) => [styles.rij, !laatste && styles.lijn, pressed && styles.ingedrukt]}>
      {groot ? null : (
        <View style={styles.vak}>
          <Icoon color={kleuren.paarsAccent} size={18} />
        </View>
      )}
      <View style={styles.tekst}>
        <Tekst style={styles.titel}>{titel}</Tekst>
        {uitleg ? <Tekst style={styles.uitleg}>{uitleg}</Tekst> : null}
      </View>
      {rechts ?? <ChevronRight color={kleuren.grijsLicht} size={18} />}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  rij: {
    minHeight: 56,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 10,
  },
  lijn: {
    borderBottomWidth: 1,
    borderBottomColor: tijdlijnKleuren.lijn,
  },
  ingedrukt: {
    opacity: 0.6,
  },
  vak: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: kleuren.lilaLicht,
  },
  tekst: {
    flex: 1,
    gap: 2,
  },
  titel: {
    fontFamily: lettertypen.tekstMedium,
    fontSize: 15,
    lineHeight: 20,
    color: kleuren.aubergine,
  },
  uitleg: {
    fontFamily: lettertypen.tekst,
    fontSize: 12,
    lineHeight: 17,
    color: kleuren.tekstGrijs,
  },
});
