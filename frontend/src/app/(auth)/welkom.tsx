/** Placeholder voor het welkomscherm, met tijdelijke knoppen (enkel in ontwikkeling) naar de andere schermen. */
import { router, type Href } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { PlaceholderScherm } from '@/components/placeholder-scherm';
import { Button, Card } from '@/components/ui';
import { afstanden } from '@/constants/theme';
import type nl from '@/i18n/nl.json';

// Tijdelijk: om tussen de placeholders te testen. Verdwijnt als het echte welkomscherm er is.
const testLinks: { scherm: keyof typeof nl.schermen; href: Href }[] = [
  { scherm: 'registreren', href: '/registreren' },
  { scherm: 'aanmelden', href: '/aanmelden' },
  { scherm: 'toestemming', href: '/toestemming' },
  { scherm: 'home', href: '/home' },
  { scherm: 'buddy', href: '/buddy' },
  { scherm: 'familie', href: '/familie' },
  { scherm: 'vroedvrouw', href: '/vroedvrouw' },
  { scherm: 'beheer', href: '/beheer' },
];

export default function WelkomScherm() {
  const { t } = useTranslation();

  return (
    <PlaceholderScherm scherm="welkom">
      {__DEV__ ? (
        <Card style={{ gap: afstanden.sm }}>
          {testLinks.map((link) => (
            <Button
              key={link.scherm}
              variant="secondary"
              title={t(`schermen.${link.scherm}`)}
              onPress={() => router.push(link.href)}
            />
          ))}
        </Card>
      ) : null}
    </PlaceholderScherm>
  );
}
