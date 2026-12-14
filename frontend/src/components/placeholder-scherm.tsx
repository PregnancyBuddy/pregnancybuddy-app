/** Tijdelijk scherm met een vertaalde titel (en terugknop), tot het echte scherm gebouwd wordt. */
import { router } from 'expo-router';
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
  // Toon een terugknop als er een vorig scherm is.
  const onBack = router.canGoBack() ? () => router.back() : undefined;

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
