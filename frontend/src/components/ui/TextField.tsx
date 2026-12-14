/** Invoerveld met label, optionele foutmelding en optie om de invoer te verbergen (wachtwoord). */
import { StyleSheet, TextInput, View, type TextInputProps } from 'react-native';

import { afronding, afstanden, kleuren, knopHoogte, lettertypen } from '@/constants/theme';

import { AppText } from './AppText';

type TextFieldProps = TextInputProps & {
  label: string;
  error?: string;
};

export function TextField({ label, error, style, ...rest }: TextFieldProps) {
  return (
    <View style={styles.wrapper}>
      <AppText variant="caption">{label}</AppText>
      <TextInput
        accessibilityLabel={label}
        placeholderTextColor={kleuren.grijsLicht}
        style={[styles.veld, error ? styles.veldFout : null, style]}
        {...rest}
      />
      {error ? (
        <AppText variant="caption" color={kleuren.rozeAccent}>
          {error}
        </AppText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    gap: afstanden.xs,
  },
  veld: {
    minHeight: knopHoogte,
    borderRadius: afronding.veld,
    paddingHorizontal: afstanden.lg,
    backgroundColor: kleuren.kaart,
    fontFamily: lettertypen.tekst,
    fontSize: 16,
    color: kleuren.aubergine,
    // Een rand die even dik is als de foutrand, zodat het veld niet verspringt.
    borderWidth: 1.5,
    borderColor: kleuren.lilaLicht,
  },
  veldFout: {
    borderColor: kleuren.rozeAccent,
  },
});
