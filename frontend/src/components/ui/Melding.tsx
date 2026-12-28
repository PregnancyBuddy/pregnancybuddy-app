/** Gekleurd kadertje met een icoon en een korte uitleg, zoals "Gratis. Erkende buddy's van een vzw." */
import type { LucideIcon } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { kleuren, lettertypen, zwangerKleuren } from '@/constants/theme';

import { Tekst } from './Tekst';

const SOORTEN = {
  groen: { achtergrond: zwangerKleuren.groenblauwLicht, tekst: zwangerKleuren.groenblauwDonker },
  lila: { achtergrond: kleuren.lilaLicht, tekst: kleuren.paarsDonker },
  alarm: { achtergrond: zwangerKleuren.alarmAchtergrond, tekst: zwangerKleuren.alarmUitleg },
  geel: { achtergrond: zwangerKleuren.geelAchtergrond, tekst: zwangerKleuren.geelTekst },
} as const;

type MeldingProps = {
  soort: keyof typeof SOORTEN;
  icoon: LucideIcon;
  /** Vet stukje vooraan. */
  vet?: string;
  children: ReactNode;
  /** Meteen voorlezen als de melding verschijnt (fout of bevestiging). */
  voorlezen?: boolean;
};

export function Melding({ soort, icoon: Icoon, vet, children, voorlezen = false }: MeldingProps) {
  const kleur = SOORTEN[soort];
  return (
    <View
      style={[styles.kader, { backgroundColor: kleur.achtergrond }]}
      accessibilityRole={voorlezen ? 'alert' : undefined}
      accessibilityLiveRegion={voorlezen ? 'polite' : 'none'}>
      <Icoon color={kleur.tekst} size={20} />
      <Tekst style={[styles.tekst, { color: kleur.tekst }]}>
        {vet ? <Tekst style={styles.vet}>{`${vet} `}</Tekst> : null}
        {children}
      </Tekst>
    </View>
  );
}

const styles = StyleSheet.create({
  kader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 16,
  },
  tekst: {
    flex: 1,
    fontFamily: lettertypen.tekst,
    fontSize: 13,
    lineHeight: 19,
  },
  vet: {
    fontFamily: lettertypen.tekstVet,
  },
});
