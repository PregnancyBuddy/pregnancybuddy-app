/** Vinkvakje met label (volledig aanklikbaar) en optioneel onderschrift, zoals "Verplicht". */
import { Check } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { kleuren, lettertypen } from '@/constants/theme';

import { Tekst } from './Tekst';

type VinkvakProps = {
  checked: boolean;
  onChange: (checked: boolean) => void;
  /** Labeltekst; mag een link bevatten (een <Tekst onPress>). */
  label: ReactNode;
  onderschrift?: string;
  onderschriftKleur?: string;
};

export function Vinkvak({ checked, onChange, label, onderschrift, onderschriftKleur }: VinkvakProps) {
  return (
    <Pressable
      onPress={() => onChange(!checked)}
      accessibilityRole="checkbox"
      accessibilityState={{ checked }}
      style={styles.rij}>
      <View style={[styles.vak, checked && styles.vakAan]}>
        {checked ? <Check color={kleuren.kaart} size={16} strokeWidth={3} /> : null}
      </View>
      <View style={styles.tekstBlok}>
        <Tekst style={styles.label}>{label}</Tekst>
        {onderschrift ? (
          <Tekst style={[styles.onderschrift, onderschriftKleur ? { color: onderschriftKleur } : null]}>
            {onderschrift}
          </Tekst>
        ) : null}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  rij: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    paddingVertical: 6,
  },
  vak: {
    width: 26,
    height: 26,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: kleuren.grijsLicht,
    backgroundColor: kleuren.kaart,
    alignItems: 'center',
    justifyContent: 'center',
  },
  vakAan: {
    borderColor: kleuren.paarsDonker,
    backgroundColor: kleuren.paarsDonker,
  },
  tekstBlok: {
    flex: 1,
    gap: 2,
  },
  label: {
    fontFamily: lettertypen.tekst,
    fontSize: 14,
    lineHeight: 20,
    color: kleuren.aubergine,
  },
  onderschrift: {
    fontFamily: lettertypen.tekstVet,
    fontSize: 12,
    color: kleuren.rozeAccent,
  },
});
