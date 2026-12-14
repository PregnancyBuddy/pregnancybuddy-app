/** Tijdelijk scherm dat alleen een vertaalde titel toont, tot het echte scherm gebouwd wordt. */
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';

import { AppText, GradientHeader, Screen } from '@/components/ui';
import type nl from '@/i18n/nl.json';

type PlaceholderSchermProps = {
  /** Naam van het scherm, zoals in "schermen" van de vertaalbestanden. */
  scherm: keyof typeof nl.schermen;
  children?: ReactNode;
};

export function PlaceholderScherm({ scherm, children }: PlaceholderSchermProps) {
  const { t } = useTranslation();

  return (
    <Screen header={<GradientHeader title={t(`schermen.${scherm}`)} />}>
      <AppText variant="caption">{t('algemeen.binnenkort')}</AppText>
      {children}
    </Screen>
  );
}
