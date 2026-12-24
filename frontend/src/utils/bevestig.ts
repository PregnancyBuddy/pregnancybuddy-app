/** Vraagt "ben je zeker?" met een systeemvenster. Geeft true als de gebruiker bevestigt. */
import { Alert, Platform } from 'react-native';

import i18n from '@/i18n';

export function bevestig(titel: string, uitleg: string, knop: string): Promise<boolean> {
  // Alert bestaat niet op het web (dat gebruiken we enkel om te testen).
  if (Platform.OS === 'web') return Promise.resolve(window.confirm(`${titel}\n\n${uitleg}`));
  return new Promise((klaar) => {
    Alert.alert(
      titel,
      uitleg,
      [
        { text: i18n.t('algemeen.annuleren'), style: 'cancel', onPress: () => klaar(false) },
        { text: knop, style: 'destructive', onPress: () => klaar(true) },
      ],
      { cancelable: true, onDismiss: () => klaar(false) },
    );
  });
}
