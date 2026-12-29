/** Witte kaart van het beheer: afgeronde hoeken met een dunne rand, zonder schaduw. */
import { StyleSheet, View, type ViewProps } from 'react-native';

import { afstanden, beheerMaten, kleuren, zwangerKleuren } from '@/constants/theme';

export function BeheerKaart({ style, ...rest }: ViewProps) {
  return <View style={[styles.kaart, style]} {...rest} />;
}

const styles = StyleSheet.create({
  kaart: {
    padding: 20,
    gap: afstanden.lg,
    borderRadius: beheerMaten.kaartHoek,
    borderWidth: 1,
    borderColor: zwangerKleuren.randLicht,
    backgroundColor: kleuren.kaart,
  },
});
