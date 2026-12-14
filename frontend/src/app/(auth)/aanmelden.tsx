/** Scherm A03 Aanmelden: e-mail en wachtwoord, met "wachtwoord vergeten" en uitleg over blokkering. */
import { router } from 'expo-router';
import { CircleCheck, Lock, Send, ShieldCheck } from 'lucide-react-native';
import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Keyboard, Pressable, StyleSheet, Text, type TextInputInstance } from 'react-native';

import { BottomBar, FormulierScherm, GradientHeader, InfoKaart, TextField } from '@/components/ui';
import { kleuren, lettertypen } from '@/constants/theme';
import { aanmelden, wachtwoordVergeten } from '@/services/auth';
import { isGeldigEmail } from '@/utils/validatie';

type Fouten = { email?: string; wachtwoord?: string };

export default function AanmeldenScherm() {
  const { t } = useTranslation();
  const [email, setEmail] = useState('');
  const [wachtwoord, setWachtwoord] = useState('');
  const [fouten, setFouten] = useState<Fouten>({});
  const [bezig, setBezig] = useState(false);
  const [resetVerstuurd, setResetVerstuurd] = useState(false);
  // Om met de Enter-toets naar het wachtwoordveld te springen.
  const wachtwoordRef = useRef<TextInputInstance>(null);

  async function meldAan() {
    Keyboard.dismiss();
    const nieuweFouten: Fouten = {
      email: isGeldigEmail(email) ? undefined : t('validatie.emailOngeldig'),
      wachtwoord: wachtwoord ? undefined : t('validatie.wachtwoordVerplicht'),
    };
    setFouten(nieuweFouten);
    if (nieuweFouten.email || nieuweFouten.wachtwoord) return;

    setBezig(true);
    const resultaat = await aanmelden(email.trim(), wachtwoord);
    setBezig(false);
    // replace: na het aanmelden kan je niet terug naar dit scherm.
    if (resultaat.ok) router.replace('/home');
  }

  async function vergeten() {
    Keyboard.dismiss();
    if (!isGeldigEmail(email)) {
      setFouten({ email: t('validatie.emailOngeldig') });
      return;
    }
    setFouten({});
    const resultaat = await wachtwoordVergeten(email.trim());
    if (resultaat.ok) setResetVerstuurd(true);
  }

  return (
    <FormulierScherm
      header={
        <GradientHeader
          title={t('aanmelden.titel')}
          subtitle={t('aanmelden.ondertitel')}
          onBack={() => router.dismissTo('/welkom')}
        />
      }
      bottomBar={
        <BottomBar
          knopTitel={t('aanmelden.knop')}
          onKnop={meldAan}
          knopUit={bezig}
          link={{
            tekst: t('aanmelden.geenAccount'),
            vet: t('aanmelden.accountMaken'),
            onPress: () => router.push('/registreren'),
          }}
        />
      }>
      <TextField
        label={t('aanmelden.email')}
        icon={Send}
        value={email}
        onChangeText={setEmail}
        keyboardType="email-address"
        autoCapitalize="none"
        autoComplete="email"
        textContentType="emailAddress"
        returnKeyType="next"
        submitBehavior="submit"
        onSubmitEditing={() => wachtwoordRef.current?.focus()}
        error={fouten.email}
      />
      <TextField
        label={t('aanmelden.wachtwoord')}
        icon={Lock}
        ref={wachtwoordRef}
        value={wachtwoord}
        onChangeText={setWachtwoord}
        secureTextEntry
        autoCapitalize="none"
        autoComplete="current-password"
        textContentType="password"
        returnKeyType="done"
        onSubmitEditing={meldAan}
        error={fouten.wachtwoord}
      />

      {resetVerstuurd ? (
        <InfoKaart icon={CircleCheck}>{t('aanmelden.vergetenVerstuurd')}</InfoKaart>
      ) : (
        <Pressable onPress={vergeten} accessibilityRole="button" style={styles.vergeten}>
          <Text style={styles.vergetenTekst}>{t('aanmelden.vergeten')}</Text>
        </Pressable>
      )}

      <InfoKaart icon={ShieldCheck}>{t('aanmelden.blokkering')}</InfoKaart>
    </FormulierScherm>
  );
}

const styles = StyleSheet.create({
  vergeten: {
    alignSelf: 'flex-end',
    minHeight: 44,
    justifyContent: 'center',
  },
  vergetenTekst: {
    fontFamily: lettertypen.tekstVet,
    fontSize: 14,
    color: kleuren.paarsAccent,
  },
});
