/** Vervangt <Text> in de schermen van de zwangere vrouw: volgt de tekstgrootte uit Instellingen (V16). */
import { StyleSheet, Text, useWindowDimensions, type TextProps } from 'react-native';

import { useLokaal } from '@/hooks/useLokaal';
import { TEKSTGROOTTES } from '@/services/opslag';

/** Samen met de instelling van de gsm wordt tekst hoogstens 2x zo groot; titels (die al groot zijn) 1,5x. */
const MAX = 2;
const MAX_TITEL = 1.5;
const TITEL_VANAF = 22;

export function useTekstFactor(): number {
  const [grootte] = useLokaal('tekstgrootte');
  return TEKSTGROOTTES[grootte];
}

/** Is de tekst veel groter dan normaal? Dan zetten schermen blokken onder elkaar in plaats van naast elkaar. */
export function useGroteTekst(): boolean {
  const { fontScale } = useWindowDimensions();
  return fontScale * useTekstFactor() > 1.3;
}

export function Tekst({ style, maxFontSizeMultiplier, ...rest }: TextProps) {
  const factor = useTekstFactor();
  const plat = StyleSheet.flatten(style) ?? {};
  const max = maxFontSizeMultiplier ?? ((plat.fontSize ?? 0) >= TITEL_VANAF ? MAX_TITEL : MAX);
  const schaal = Math.min(factor, max);
  return (
    <Text
      {...rest}
      maxFontSizeMultiplier={Math.max(1, max / schaal)}
      style={[
        style,
        // Een stukje tekst zonder eigen grootte volgt vanzelf de tekst eromheen.
        plat.fontSize ? { fontSize: plat.fontSize * schaal } : null,
        plat.lineHeight ? { lineHeight: plat.lineHeight * schaal } : null,
      ]}
    />
  );
}
