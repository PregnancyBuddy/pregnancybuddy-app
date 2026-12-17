/** Het PregnancyBuddy-logo (letter B met hartje) als SVG; puur decoratief. */
import Svg, { Circle, Defs, LinearGradient, Path, Stop } from 'react-native-svg';

type LogoProps = {
  size?: number;
};

export function Logo({ size = 68 }: LogoProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100" accessible={false}>
      <Defs>
        <LinearGradient id="logoAchtergrond" x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor="#EDE4F8" />
          <Stop offset="1" stopColor="#FBE3EE" />
        </LinearGradient>
        <LinearGradient id="logoHart" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#F6A3C6" />
          <Stop offset="1" stopColor="#E0679C" />
        </LinearGradient>
      </Defs>
      <Circle cx="50" cy="50" r="48" fill="url(#logoAchtergrond)" />
      <Circle cx="40" cy="17" r="7.5" fill="#3F2A6B" />
      <Path
        d="M37 91 V30 C53 30 59 36 59 43.5 C59 51 51 55 39 56.5 M39 58 C61 58 73 66.5 73 76 C73 87.5 59 91 37 91"
        fill="none"
        stroke="#3F2A6B"
        strokeWidth={9}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Path
        d="M50.5 84 C45 79.5 41.5 76.5 41.5 72.5 C41.5 69.6 43.6 67.6 46.2 67.6 C48.2 67.6 49.6 68.8 50.5 70.4 C51.4 68.8 52.8 67.6 54.8 67.6 C57.4 67.6 59.5 69.6 59.5 72.5 C59.5 76.5 56 79.5 50.5 84 Z"
        fill="url(#logoHart)"
      />
      <Circle cx="86" cy="17" r="3.6" fill="#7FCDBB" />
      <Circle cx="92" cy="25" r="1.7" fill="#B9A6E8" />
      <Circle cx="9" cy="78" r="2.6" fill="#7FCDBB" />
    </Svg>
  );
}
