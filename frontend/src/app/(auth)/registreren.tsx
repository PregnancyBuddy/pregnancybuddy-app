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
import { useAuth } from '@/hooks/useAuth';
import { useScrollNaarVeld } from '@/hooks/useScrollNaarVeld';
import type { Taal } from '@/i18n';
import type { AuthFout, RegistreerRol } from '@/services/auth';
import {
  eersteFout,
  normaliseerEmail,
  valideerRegistratie,
  type Fouten,
  type RegistratieVeld,
} from '@/utils/validatie';

const VELDEN: RegistratieVeld[] = ['voornaam', 'email', 'wachtwoord'];

/** Sleutel van de foutzin boven de knop. */
type AlgemeneFout = 'validatie.controleerVelden' | `authFout.${AuthFout}`;

export default function RegistrerenScherm() {
  const { t, i18n } = useTranslation();
  const { registreer } = useAuth();
  const [rol, setRol] = useState<RegistreerRol>('zwanger');
  const [waarden, setWaarden] = useState<Record<RegistratieVeld, string>>({ voornaam: '', email: '', wachtwoord: '' });
  // We bewaren sleutels, geen zinnen: zo veranderen de foutmeldingen mee als je van taal wisselt.
  const [fouten, setFouten] = useState<Fouten<RegistratieVeld>>({});
  const [algemeneFout, setAlgemeneFout] = useState<AlgemeneFout>();
  const [bezig, setBezig] = useState(false);
  const emailRef = useRef<TextInputInstance>(null);
  const wachtwoordRef = useRef<TextInputInstance>(null);
  const { scrollRef, bijLayout, scrollNaar } = useScrollNaarVeld<RegistratieVeld>();

  /** Een veld aanpassen wist meteen de fout van dat veld. */
  function wijzig(veld: RegistratieVeld, waarde: string) {
    setWaarden((oud) => ({ ...oud, [veld]: waarde }));
    setFouten((oud) => ({ ...oud, [veld]: undefined }));
    setAlgemeneFout(undefined);
  }

  async function verder() {
    Keyboard.dismiss();
    if (bezig) return;

    const nieuweFouten = valideerRegistratie(waarden.voornaam, waarden.email, waarden.wachtwoord);
    setFouten(nieuweFouten);
    const eerste = eersteFout(VELDEN, nieuweFouten);
    if (eerste) {
      setAlgemeneFout('validatie.controleerVelden');
      scrollNaar(eerste);
      return;
    }

    setAlgemeneFout(undefined);
    setBezig(true);
    try {
      const resultaat = await registreer({
        voornaam: waarden.voornaam.trim(),
        email: normaliseerEmail(waarden.email),
        wachtwoord: waarden.wachtwoord,
        rol,
        taal: i18n.language as Taal,
      });
      if (!resultaat.ok) {
        // 409: fout bij het e-mailveld. 422: de backend zegt welke velden fout zijn.
        const veldFouten = resultaat.fout === 'emailBestaat' ? { email: 'emailBestaat' as const } : resultaat.velden;
        if (veldFouten) {
          setFouten(veldFouten);
          const eersteVeld = eersteFout(VELDEN, veldFouten);
          if (eersteVeld) scrollNaar(eersteVeld);
        }
        setAlgemeneFout(`authFout.${resultaat.fout}`);
        return;
      }
      // Zwanger: eerst toestemming (A04). Buddy: naar de buddy-schermen, zonder terug naar dit formulier.
      if (rol === 'zwanger') router.push('/toestemming');
      else router.replace('/buddy');
    } catch {
      // GDPR: de fout niet loggen, er kunnen persoonsgegevens in zitten.
      setAlgemeneFout('authFout.onbekend');
    } finally {
      setBezig(false);
    }
  }

  const fout = (veld: RegistratieVeld) => (fouten[veld] ? t(`validatie.${fouten[veld]}`) : undefined);

  return (
    <FormulierScherm
      scrollRef={scrollRef}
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
          bezig={bezig}
          fout={algemeneFout ? t(algemeneFout) : undefined}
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

      <View onLayout={bijLayout('voornaam')}>
        <TextField
          label={t('registreren.voornaam')}
          icon={User}
          value={waarden.voornaam}
          onChangeText={(waarde) => wijzig('voornaam', waarde)}
          autoComplete="given-name"
          textContentType="givenName"
          returnKeyType="next"
          submitBehavior="submit"
          onSubmitEditing={() => emailRef.current?.focus()}
          error={fout('voornaam')}
        />
      </View>
      <View onLayout={bijLayout('email')}>
        <TextField
          label={t('registreren.email')}
          icon={Send}
          ref={emailRef}
          value={waarden.email}
          onChangeText={(waarde) => wijzig('email', waarde)}
          keyboardType="email-address"
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="email"
          textContentType="emailAddress"
          returnKeyType="next"
          submitBehavior="submit"
          onSubmitEditing={() => wachtwoordRef.current?.focus()}
          error={fout('email')}
        />
      </View>
      <View onLayout={bijLayout('wachtwoord')}>
        <TextField
          label={t('registreren.wachtwoord')}
          icon={Lock}
          ref={wachtwoordRef}
          value={waarden.wachtwoord}
          onChangeText={(waarde) => wijzig('wachtwoord', waarde)}
          secureTextEntry
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="new-password"
          textContentType="newPassword"
          returnKeyType="done"
          onSubmitEditing={verder}
          hint={t('registreren.wachtwoordHulp')}
          error={fout('wachtwoord')}
        />
      </View>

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
