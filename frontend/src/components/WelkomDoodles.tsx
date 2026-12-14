/** Speelse lijntekeningetjes voor het welkomscherm; schaalt mee met de breedte en is puur decoratief. */
import { useWindowDimensions } from 'react-native';
import Svg, { Circle, G, Path } from 'react-native-svg';

// Verhouding van de tekening (viewBox 390 x 230).
const BREEDTE = 390;
const HOOGTE = 230;

type WelkomDoodlesProps = {
  /** Doorzichtigheid: 0.85 op het welkomscherm, lager (bv. 0.16) in een header. */
  opacity?: number;
};

export function WelkomDoodles({ opacity = 0.85 }: WelkomDoodlesProps) {
  const { width } = useWindowDimensions();

  return (
    <Svg
      width={width}
      height={(width * HOOGTE) / BREEDTE}
      viewBox={`0 0 ${BREEDTE} ${HOOGTE}`}
      accessible={false}
      importantForAccessibility="no-hide-descendants">
      <G opacity={opacity} fill="none" strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round">
        <Path d="M30 168 c-14 -20 6 -44 28 -36 c20 7 18 36 -2 42 c-10 3 -20 0 -26 -6z" stroke="#7FCDBB" />
        <Path d="M96 120 l18 18 M114 120 l-18 18" stroke="#F6A3C6" />
        <Path d="M168 196 c-9 -7 -16 -12 -16 -20 a8 8 0 0 1 16 -3 a8 8 0 0 1 16 3 c0 8 -7 13 -16 20z" stroke="#F6A3C6" />
        <Path d="M206 150 c9 -24 22 -24 19 0 s11 24 19 0 s12 -24 19 0" stroke="#B9A6E8" />
        <Circle cx="330" cy="120" r="20" stroke="#B9A6E8" />
        <Circle cx="330" cy="120" r="5" fill="#F6A3C6" stroke="none" />
        <Path d="M298 186 v26 M285 199 h26 M289 190 l18 18 M307 190 l-18 18" stroke="#7FCDBB" />
        <Path d="M120 212 l9 -15 l9 15z" stroke="#B9A6E8" />
        <Path d="M362 176 c7 6 7 16 0 22" stroke="#F6A3C6" />
        <Circle cx="62" cy="96" r="3" fill="#7FCDBB" stroke="none" />
        <Circle cx="252" cy="100" r="3.5" fill="#F6A3C6" stroke="none" />
      </G>
    </Svg>
  );
}
