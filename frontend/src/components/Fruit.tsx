/** Tekeningen van het fruit per week (overgenomen uit het prototype V02), getekend in een vak van 100 x 100. */
import type { ReactElement } from 'react';
import Svg, { Circle, Ellipse, G, Path } from 'react-native-svg';

import type { FruitNaam } from '@/utils/zwangerschapsweek';

const TEKENING: Record<FruitNaam, ReactElement> = {
  maanzaad: (
    <>
      <Ellipse cx={50} cy={55} rx={11} ry={9} fill="#3B3350" />
      <Ellipse cx={46} cy={51} rx={3.5} ry={2.5} fill="#8A82A3" />
    </>
  ),
  framboos: (
    <>
      <Path d="M40 22c4-6 10-8 10-8s6 2 10 8c-4 2-16 2-20 0z" fill="#2A9D9A" />
      <Circle cx={42} cy={34} r={8.5} fill="#D9487F" stroke="#B3305F" strokeWidth={1.5} />
      <Circle cx={58} cy={34} r={8.5} fill="#D9487F" stroke="#B3305F" strokeWidth={1.5} />
      <Circle cx={34} cy={48} r={8.5} fill="#D9487F" stroke="#B3305F" strokeWidth={1.5} />
      <Circle cx={50} cy={46} r={8.5} fill="#D9487F" stroke="#B3305F" strokeWidth={1.5} />
      <Circle cx={66} cy={48} r={8.5} fill="#D9487F" stroke="#B3305F" strokeWidth={1.5} />
      <Circle cx={38} cy={62} r={8.5} fill="#D9487F" stroke="#B3305F" strokeWidth={1.5} />
      <Circle cx={54} cy={60} r={8.5} fill="#D9487F" stroke="#B3305F" strokeWidth={1.5} />
      <Circle cx={68} cy={62} r={8.5} fill="#D9487F" stroke="#B3305F" strokeWidth={1.5} />
      <Circle cx={46} cy={74} r={8.5} fill="#D9487F" stroke="#B3305F" strokeWidth={1.5} />
      <Circle cx={60} cy={74} r={8.5} fill="#D9487F" stroke="#B3305F" strokeWidth={1.5} />
      <Circle cx={52} cy={86} r={8.5} fill="#D9487F" stroke="#B3305F" strokeWidth={1.5} />
    </>
  ),
  kers: (
    <>
      <Path d="M50 14c-4 16-14 30-20 38M50 14c2 16 10 28 20 36" stroke="#4E7A2E" strokeWidth={3.5} fill="none" strokeLinecap="round" />
      <Path d="M50 14c8-6 18-4 22 2-8 4-16 4-22-2z" fill="#2A9D9A" />
      <Circle cx={30} cy={68} r={18} fill="#C8243F" />
      <Circle cx={70} cy={66} r={18} fill="#D9364F" />
      <Circle cx={24} cy={62} r={4} fill="#F08A9A" />
      <Circle cx={64} cy={60} r={4} fill="#F59AA8" />
    </>
  ),
  limoen: (
    <>
      <Path d="M56 22c6-10 18-12 24-8-4 10-16 14-24 8z" fill="#2A9D9A" />
      <Circle cx={50} cy={58} r={32} fill="#7DBA3C" />
      <Circle cx={50} cy={58} r={25} fill="#C7E59A" />
      <G stroke="#FFFFFF" strokeWidth={2.5}>
      <Path d="M50 33v50M25 58h50M32 40l36 36M68 40L32 76" />
      </G>
      <Circle cx={50} cy={58} r={4} fill="#FFFFFF" />
    </>
  ),
  appel: (
    <>
      <Path d="M50 32c-10-8-36-6-36 22 0 22 16 38 28 38 4 0 6-2 8-2s4 2 8 2c12 0 28-16 28-38 0-28-26-30-36-22z" fill="#E04848" />
      <Path d="M50 32c0-8 2-14 6-18" stroke="#6B4A1E" strokeWidth={4} strokeLinecap="round" fill="none" />
      <Path d="M54 22c6-8 16-8 20-4-6 6-14 8-20 4z" fill="#3E8A30" />
      <Ellipse cx={32} cy={52} rx={5} ry={9} fill="#F08A8A" />
    </>
  ),
  granaatappel: (
    <>
      <Circle cx={50} cy={58} r={34} fill="#B8293F" />
      <Path d="M40 28l4-14 6 9 6-9 4 14z" fill="#8E1E30" />
      <Ellipse cx={36} cy={48} rx={6} ry={11} fill="#D85A6E" />
    </>
  ),
  grapefruit: (
    <>
      <Circle cx={50} cy={54} r={38} fill="#F2A65A" />
      <Circle cx={50} cy={54} r={31} fill="#F6B3A0" />
      <G stroke="#FFF3EE" strokeWidth={2.5}>
      <Path d="M50 23v62M19 54h62M28 32l44 44M72 32L28 76" />
      </G>
      <Circle cx={50} cy={54} r={4} fill="#FFF3EE" />
    </>
  ),
  bloemkool: (
    <>
      <Path d="M12 56c4 26 24 36 38 36s34-10 38-36c-10 8-24 12-38 12s-28-4-38-12z" fill="#3E8A30" />
      <Circle cx={50} cy={30} r={10} fill="#F4ECD6" stroke="#D9CBA4" strokeWidth={1.5} />
      <Circle cx={34} cy={46} r={14} fill="#F4ECD6" stroke="#D9CBA4" strokeWidth={1.5} />
      <Circle cx={66} cy={46} r={14} fill="#F4ECD6" stroke="#D9CBA4" strokeWidth={1.5} />
      <Circle cx={50} cy={42} r={15} fill="#F4ECD6" stroke="#D9CBA4" strokeWidth={1.5} />
      <Circle cx={40} cy={60} r={13} fill="#F4ECD6" stroke="#D9CBA4" strokeWidth={1.5} />
      <Circle cx={60} cy={60} r={13} fill="#F4ECD6" stroke="#D9CBA4" strokeWidth={1.5} />
    </>
  ),
  kool: (
    <>
      <Circle cx={50} cy={54} r={38} fill="#7DBA5A" />
      <Circle cx={50} cy={54} r={26} fill="#A6D17E" />
      <Circle cx={50} cy={54} r={13} fill="#C9E6A6" />
      <G stroke="#5E9E3E" strokeWidth={2.5} fill="none" strokeLinecap="round">
      <Path d="M50 16v20M22 34l14 10M78 34L64 44M18 66l16-4M82 66l-16-4" />
      </G>
    </>
  ),
  meloen: (
    <>
      <Circle cx={50} cy={56} r={36} fill="#D8EBA8" />
      <G stroke="#A9CB66" strokeWidth={3} fill="none">
      <Path d="M50 20c-14 12-14 60 0 72M50 20c14 12 14 60 0 72M50 20c-28 10-28 62 0 72M50 20c28 10 28 62 0 72" />
      </G>
      <Path d="M50 20v-8" stroke="#7A6A3A" strokeWidth={4} strokeLinecap="round" />
    </>
  ),
  watermeloen: (
    <>
      <Circle cx={50} cy={52} r={42} fill="#3E8A30" />
      <G stroke="#2A6A22" strokeWidth={5} fill="none">
      <Path d="M50 10c-14 14-14 70 0 84M50 10c14 14 14 70 0 84M50 10c-32 12-32 72 0 84M50 10c32 12 32 72 0 84" />
      </G>
      <Ellipse cx={34} cy={34} rx={7} ry={4} fill="#7DBA5A" transform="rotate(-35 34 34)" />
    </>
  ),
};

type FruitProps = {
  naam: FruitNaam;
  grootte: number;
};

/** Puur decoratief: de tekst ernaast ("zo groot als een granaatappel") wordt voorgelezen. */
export function Fruit({ naam, grootte }: FruitProps) {
  return (
    <Svg width={grootte} height={grootte} viewBox="0 0 100 100" accessible={false}>
      {TEKENING[naam]}
    </Svg>
  );
}
