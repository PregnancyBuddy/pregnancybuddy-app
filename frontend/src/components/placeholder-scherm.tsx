/** Tijdelijk scherm dat alleen een titel toont, tot het echte scherm gebouwd wordt. */
import { StyleSheet, Text, View } from 'react-native';

type PlaceholderSchermProps = {
  titel: string;
};

export function PlaceholderScherm({ titel }: PlaceholderSchermProps) {
  return (
    <View style={styles.scherm}>
      <Text style={styles.titel}>{titel}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  scherm: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F7F5FB',
  },
  titel: {
    fontSize: 28,
    fontWeight: '700',
    color: '#241A47',
  },
});
