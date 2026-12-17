/** Ronde witte knop van 44 px met enkel een icoon (bv. meldingen, instellingen), met een verplicht voorleeslabel. */
import type { LucideIcon } from 'lucide-react-native';
import { Pressable, StyleSheet, View } from 'react-native';

import { kleuren, zwangerKleuren } from '@/constants/theme';

type IcoonKnopProps = {
  icoon: LucideIcon;
  /** Wat de knop doet, voor de schermlezer (er staat geen tekst op de knop). */
  label: string;
  onPress: () => void;
  /** Rood bolletje rechtsboven, bv. bij nieuwe meldingen. */
  stip?: boolean;
};

export function IcoonKnop({ icoon: Icoon, label, onPress, stip = false }: IcoonKnopProps) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [styles.knop, pressed && styles.ingedrukt]}>
      <Icoon color={kleuren.aubergine} size={20} />
      {stip ? <View style={styles.stip} accessible={false} importantForAccessibility="no" /> : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  knop: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: kleuren.kaart,
    borderWidth: 1,
    borderColor: zwangerKleuren.randLicht,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ingedrukt: {
    opacity: 0.7,
  },
  stip: {
    position: 'absolute',
    top: 9,
    right: 10,
    width: 9,
    height: 9,
    borderRadius: 5,
    backgroundColor: zwangerKleuren.alarmTekst,
    borderWidth: 2,
    borderColor: kleuren.kaart,
  },
});
