/** Tijdelijk scherm met een vertaalde titel (en eventueel een terugknop), tot het echte scherm gebouwd wordt. */
import type { Href } from 'expo-router';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';

import { AppText, GradientHeader, Screen } from '@/components/ui';
import { useTerug } from '@/hooks/useTerug';
import type nl from '@/i18n/nl.json';

type PlaceholderSchermProps = {
  /** Naam van het scherm, zoals in "schermen" van de vertaalbestanden. */
  scherm: keyof typeof nl.schermen;
  /**
   * Terugknop: false (standaard, bv. voor de tabs), true (enkel als er een vorig scherm is)
   * of een vaste bestemming als er geen vorig scherm is.
   */
  terug?: boolean | Href;
  children?: ReactNode;
};

export function PlaceholderScherm({ scherm, terug = false, children }: PlaceholderSchermProps) {
  const { t } = useTranslation();
  const terugActie = useTerug(typeof terug === 'boolean' ? undefined : terug);
  const onBack = terug === false ? undefined : terugActie;

  const header = (
    <GradientHeader title={t(`schermen.${scherm}`)} onBack={onBack} backLabel={t('algemeen.terug')} />
  );

  return (
    <Screen header={header}>
      <AppText variant="caption">{t('algemeen.binnenkort')}</AppText>
      {children}
    </Screen>
  );
}
