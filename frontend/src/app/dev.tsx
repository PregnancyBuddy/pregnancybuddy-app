/** Tijdelijk dev-scherm met knoppen naar alle schermen; enkel bruikbaar in ontwikkeling. */
import { Redirect, router, type Href } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { Button, Card, GradientHeader, Screen } from '@/components/ui';
import { afstanden } from '@/constants/theme';
import type nl from '@/i18n/nl.json';

const links: { scherm: keyof typeof nl.schermen; href: Href }[] = [
  { scherm: 'welkom', href: '/welkom' },
  { scherm: 'registreren', href: '/registreren' },
  { scherm: 'aanmelden', href: '/aanmelden' },
  { scherm: 'toestemming', href: '/toestemming' },
  { scherm: 'privacy', href: '/privacy' },
  { scherm: 'home', href: '/home' },
  { scherm: 'buddy', href: '/buddy' },
  { scherm: 'familie', href: '/familie' },
  { scherm: 'vroedvrouw', href: '/vroedvrouw' },
  { scherm: 'beheer', href: '/beheer' },
];

export default function DevScherm() {
  const { t } = useTranslation();

  // In de echte app (productie) bestaat dit scherm niet.
  if (!__DEV__) {
    return <Redirect href="/welkom" />;
  }

  return (
    <Screen header={<GradientHeader title="Dev: alle schermen" onBack={() => router.back()} />}>
      <Card style={{ gap: afstanden.sm }}>
        {links.map((link) => (
          <Button
            key={link.scherm}
            variant="secondary"
            title={t(`schermen.${link.scherm}`)}
            onPress={() => router.push(link.href)}
          />
        ))}
      </Card>
    </Screen>
  );
}
