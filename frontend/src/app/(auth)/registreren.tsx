/** Scherm A02 Registreren: kies je rol, vul voornaam, e-mail en wachtwoord in (stap 1 van 3). */
import { router } from 'expo-router';
import { Lock, Send, User, Users } from 'lucide-react-native';
import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Keyboard, StyleSheet, Text, View, type TextInputInstance } from 'react-native';

import {
  BottomBar,
  FormulierScherm,
  GradientHeader,
  InfoKaart,
  KeuzeKaart,
  TextField,
} from '@/components/ui';
import { kleuren, lettertypen } from '@/constants/theme';
import { registreer, type Rol } from '@/services/auth';
import { isGeldigEmail, isSterkGenoeg } from '@/utils/validatie';

type Fouten = { voornaam?: string; email?: string; wachtwoord?: string };

export default function RegistrerenScherm() {
  const { t } = useTranslation();
  const [rol, setRol] = useState<Rol>('zwanger');
  const [voornaam, setVoornaam] = useState('');
  const [email, setEmail] = useState('');
  const [wachtwoord, setWachtwoord] = useState('');
  const [fouten, setFouten] = useState<Fouten>({});
  const [bezig, setBezig] = useState(false);
  // Om met de Enter-toets naar het volgende veld te springen.
  const emailRef = useRef<TextInputInstance>(null);
  const wachtwoordRef = useRef<TextInputInstance>(null);

  async function verder() {
    Keyboard.dismiss();
    const nieuweFouten: Fouten = {
      voornaam: voornaam.trim() ? undefined : t('validatie.voornaamVerplicht'),
      email: isGeldigEmail(email) ? undefined : t('validatie.emailOngeldig'),
      wachtwoord: isSterkGenoeg(wachtwoord) ? undefined : t('validatie.wachtwoordKort'),
    };
    setFouten(nieuweFouten);
    if (nieuweFouten.voornaam || nieuweFouten.email || nieuweFouten.wachtwoord) return;

    setBezig(true);
    const resultaat = await registreer({ voornaam: voornaam.trim(), email: email.trim(), wachtwoord, rol });
    setBezig(false);
    if (resultaat.ok) router.push(rol === 'zwanger' ? '/toestemming' : '/buddy');
  }

  return (
    <FormulierScherm
      header={
        <GradientHeader
          title={t('registreren.titel')}
          subtitle={t('registreren.ondertitel')}
          stap={1}
          totaal={3}
          onBack={() => router.dismissTo('/welkom')}
        />
      }
      bottomBar={
        <BottomBar
          knopTitel={rol === 'zwanger' ? t('registreren.verder') : t('registreren.verderBuddy')}
          onKnop={verder}
          knopUit={bezig}
          link={{
            tekst: t('registreren.alAccount'),
            vet: t('registreren.aanmelden'),
            onPress: () => router.push('/aanmelden'),
          }}
        />
      }>
      <Text style={styles.vraag}>{t('registreren.wieBenJe')}</Text>
      <View accessibilityRole="radiogroup" accessibilityLabel={t('registreren.wieBenJe')} style={styles.keuzes}>
        <KeuzeKaart
          titel={t('registreren.zwanger')}
          uitleg={t('registreren.zwangerUitleg')}
          gekozen={rol === 'zwanger'}
          onPress={() => setRol('zwanger')}
        />
        <KeuzeKaart
          titel={t('registreren.buddy')}
          uitleg={t('registreren.buddyUitleg')}
          gekozen={rol === 'buddy'}
          onPress={() => setRol('buddy')}
        />
      </View>

      <TextField
        label={t('registreren.voornaam')}
        icon={User}
        value={voornaam}
        onChangeText={setVoornaam}
        autoComplete="given-name"
        textContentType="givenName"
        returnKeyType="next"
        submitBehavior="submit"
        onSubmitEditing={() => emailRef.current?.focus()}
        error={fouten.voornaam}
      />
      <TextField
        label={t('registreren.email')}
        icon={Send}
        ref={emailRef}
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
        label={t('registreren.wachtwoord')}
        icon={Lock}
        ref={wachtwoordRef}
        value={wachtwoord}
        onChangeText={setWachtwoord}
        secureTextEntry
        autoCapitalize="none"
        autoComplete="new-password"
        textContentType="newPassword"
        returnKeyType="done"
        onSubmitEditing={verder}
        hint={t('registreren.wachtwoordHulp')}
        error={fouten.wachtwoord}
      />

      <InfoKaart icon={Users}>
        <InfoKaart.Vet>{t('registreren.partnerVet')}</InfoKaart.Vet> {t('registreren.partnerTekst')}
      </InfoKaart>
    </FormulierScherm>
  );
}

const styles = StyleSheet.create({
  vraag: {
    fontFamily: lettertypen.tekstVet,
    fontSize: 14,
    color: kleuren.aubergine,
  },
  keuzes: {
    gap: 10,
  },
});
