/** Tijdelijk dev-scherm met knoppen naar alle schermen; enkel bruikbaar in ontwikkeling. */
import { Redirect, router, type Href } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { AppText, Button, Card, GradientHeader, Screen } from '@/components/ui';
import { afstanden } from '@/constants/theme';
import { useAuth } from '@/hooks/useAuth';
import { useTerug } from '@/hooks/useTerug';
import { wisAlles } from '@/services/opslag';
import type nl from '@/i18n/nl.json';

const links: { scherm: keyof typeof nl.schermen; href: Href }[] = [
  { scherm: 'welkom', href: '/welkom' },
  { scherm: 'registreren', href: '/registreren' },
  { scherm: 'aanmelden', href: '/aanmelden' },
  { scherm: 'toestemming', href: '/toestemming' },
  { scherm: 'onboarding', href: '/onboarding' },
  { scherm: 'privacy', href: '/privacy' },
  { scherm: 'home', href: '/home' },
  { scherm: 'buddy', href: '/buddy' },
  { scherm: 'familie', href: '/familie' },
  { scherm: 'vroedvrouw', href: '/vroedvrouw' },
  { scherm: 'beheer', href: '/beheer' },
];

export default function DevScherm() {
  const { t } = useTranslation();
  // Geen vorig scherm (bv. na herladen)? Dan terug naar welkom.
  const onBack = useTerug('/welkom');
  const { status, rol, voornaam, meldAan, meldAf } = useAuth();

  /** Mock-beheerder (zie services/auth.ts): meteen naar het beheer, zonder het aanmeldformulier. */
  async function openAlsBeheerder() {
    const r = await meldAan('beheer@voorbeeld.be', 'Wachtwoord12');
    if (r.ok) router.push('/beheer');
  }

  // In de echte app (productie) bestaat dit scherm niet.
  if (!__DEV__) {
    return <Redirect href="/welkom" />;
  }

  return (
    <Screen header={<GradientHeader title="Dev: alle schermen" onBack={onBack} />}>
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
      {/* Enkel om te testen: wie is aangemeld? (geen e-mail of token tonen) */}
      <Card style={{ gap: afstanden.sm }}>
        <AppText variant="caption">{status === 'aangemeld' ? `Aangemeld: ${voornaam} (${rol})` : 'Niet aangemeld'}</AppText>
        <Button title="Open als beheerder" onPress={openAlsBeheerder} />
        {status === 'aangemeld' ? <Button variant="ghost" title="Afmelden" onPress={meldAf} /> : null}
        {/* Ook de testaccounts en een afgesloten zwangerschap weg: zo kan je V21 opnieuw testen. */}
        <Button variant="ghost" title="Alle testgegevens wissen" onPress={() => meldAf().then(wisAlles)} />
      </Card>
    </Screen>
  );
}
