/** Lila kaartje met een icoon links en een korte uitleg rechts. */
import type { LucideIcon } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { kleuren, lettertypen } from '@/constants/theme';

import { Tekst } from './Tekst';

type InfoKaartProps = {
  icon: LucideIcon;
  /** Tekst; gebruik <InfoKaart.Vet> voor een vet stuk. */
  children: ReactNode;
};

export function InfoKaart({ icon: Icoon, children }: InfoKaartProps) {
  return (
    <View style={styles.kaart}>
      <Icoon color={kleuren.paarsAccent} size={20} />
      <Tekst style={styles.tekst}>{children}</Tekst>
    </View>
  );
}

/** Vet stukje tekst binnen een InfoKaart. */
function Vet({ children }: { children: ReactNode }) {
  return <Tekst style={styles.vet}>{children}</Tekst>;
}
InfoKaart.Vet = Vet;

const styles = StyleSheet.create({
  kaart: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    padding: 14,
    borderRadius: 20,
    backgroundColor: kleuren.lilaLicht,
  },
  tekst: {
    flex: 1,
    fontFamily: lettertypen.tekst,
    fontSize: 13,
    lineHeight: 19,
    color: '#3D3358',
  },
  vet: {
    fontFamily: lettertypen.tekstVet,
  },
});
