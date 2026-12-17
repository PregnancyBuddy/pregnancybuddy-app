/** Witte kaart met afgeronde hoeken en een zachte schaduw, zonder rand. */
import { StyleSheet, View, type ViewProps } from 'react-native';

import { afronding, afstanden, kleuren, schaduwen } from '@/constants/theme';

type CardProps = ViewProps;

export function Card({ style, ...rest }: CardProps) {
  return <View style={[styles.kaart, style]} {...rest} />;
}

const styles = StyleSheet.create({
  kaart: {
    backgroundColor: kleuren.kaart,
    borderRadius: afronding.kaart,
    padding: afstanden.lg,
    ...schaduwen.kaart,
  },
});
