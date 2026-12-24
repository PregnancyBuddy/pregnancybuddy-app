/** Invoerveld met label, optioneel icoon, hulptekst en foutmelding; secureTextEntry voor wachtwoorden. */
import type { LucideIcon } from 'lucide-react-native';
import type { Ref } from 'react';
import { StyleSheet, TextInput, View, type TextInputInstance, type TextInputProps } from 'react-native';

import { afstanden, kleuren, lettertypen } from '@/constants/theme';

import { Tekst, useTekstFactor } from './Tekst';

type TextFieldProps = TextInputProps & {
  label: string;
  /** Icoon links in het veld, bv. User, Send of Lock uit lucide-react-native. */
  icon?: LucideIcon;
  /** Uitleg onder het veld, bv. "Minstens 12 tekens". */
  hint?: string;
  error?: string;
  /** Om het veld vanuit het scherm te focussen, bv. "volgende veld" met de Enter-toets. */
  ref?: Ref<TextInputInstance>;
};

export function TextField({ label, icon: Icoon, hint, error, style, ref, ...rest }: TextFieldProps) {
  const factor = useTekstFactor();
  return (
    <View style={styles.wrapper}>
      <Tekst style={styles.label}>{label}</Tekst>
      <View style={[styles.veld, error ? styles.veldFout : null]}>
        {Icoon ? <Icoon color="#8E7CC3" size={20} /> : null}
        <TextInput
          ref={ref}
          accessibilityLabel={label}
          accessibilityHint={error ?? hint}
          placeholderTextColor={kleuren.grijsLicht}
          maxFontSizeMultiplier={2 / factor}
          style={[styles.invoer, { fontSize: 16 * factor }, style]}
          {...rest}
        />
      </View>
      {error ? (
        <Tekst style={[styles.onderschrift, styles.fout]} accessibilityLiveRegion="polite">
          {error}
        </Tekst>
      ) : hint ? (
        <Tekst style={styles.onderschrift}>{hint}</Tekst>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    gap: 6,
  },
  label: {
    fontFamily: lettertypen.tekstVet,
    fontSize: 14,
    color: kleuren.aubergine,
  },
  veld: {
    minHeight: 54,
    flexDirection: 'row',
    alignItems: 'center',
    gap: afstanden.sm,
    paddingHorizontal: afstanden.lg,
    borderRadius: 20,
    backgroundColor: kleuren.kaart,
    // Een rand die even dik is als de foutrand, zodat het veld niet verspringt.
    borderWidth: 1.5,
    borderColor: '#F1D6E2',
  },
  veldFout: {
    borderColor: kleuren.rozeAccent,
  },
  invoer: {
    flex: 1,
    minHeight: 50,
    fontFamily: lettertypen.tekst,
    fontSize: 16,
    color: kleuren.aubergine,
  },
  onderschrift: {
    fontFamily: lettertypen.tekst,
    fontSize: 12,
    color: kleuren.tekstGrijs,
  },
  fout: {
    fontFamily: lettertypen.tekstHalfvet,
    color: kleuren.rozeAccent,
  },
});
