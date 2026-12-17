/** Tijdelijk scherm met een titel, een korte uitleg en eventueel een terugknop, tot het echte scherm gebouwd wordt. */
import type { Href } from 'expo-router';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';

import { AppText, GradientHeader, Screen } from '@/components/ui';
import { useTerug } from '@/hooks/useTerug';
import type nl from '@/i18n/nl.json';

type PlaceholderSchermProps = {
  /** Naam van het scherm, zoals in "schermen" van de vertaalbestanden (geeft de titel). */
  scherm?: keyof typeof nl.schermen;
  /** Eigen titel, in plaats van die van `scherm`. */
  titel?: string;
  /** Eigen uitleg, bv. "Dit scherm komt in functie 3." (standaard: "binnenkort gebouwd"). */
  uitleg?: string;
  /**
   * Terugknop: false (standaard, bv. voor de tabs), true (enkel als er een vorig scherm is)
   * of een vaste bestemming als er geen vorig scherm is.
   */
  terug?: boolean | Href;
  children?: ReactNode;
};

export function PlaceholderScherm({ scherm, titel, uitleg, terug = false, children }: PlaceholderSchermProps) {
  const { t } = useTranslation();
  const terugActie = useTerug(typeof terug === 'boolean' ? undefined : terug);
  const onBack = terug === false ? undefined : terugActie;

  const header = (
    <GradientHeader
      title={titel ?? (scherm ? t(`schermen.${scherm}`) : '')}
      onBack={onBack}
      backLabel={t('algemeen.terug')}
    />
  );

  return (
    <Screen header={header}>
      <AppText variant="caption">{uitleg ?? t('algemeen.binnenkort')}</AppText>
      {children}
    </Screen>
  );
}
