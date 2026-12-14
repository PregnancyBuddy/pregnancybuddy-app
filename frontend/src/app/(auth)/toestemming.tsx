/** Scherm A04 Toestemming: uitleg over je gegevens en drie vinkvakken (stap 2 van 3). */
import { router } from 'expo-router';
import { Check, Globe, Lock, type LucideIcon } from 'lucide-react-native';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Keyboard, StyleSheet, Text, View } from 'react-native';

import { BottomBar, FormulierScherm, GradientHeader, Vinkvak } from '@/components/ui';
import { kleuren, lettertypen, schaduwen } from '@/constants/theme';

/** Eén rij in de uitlegkaart: icoontegel, vette titel en grijze tekst. */
function UitlegRij({ icon: Icoon, titel, tekst }: { icon: LucideIcon; titel: string; tekst: string }) {
  return (
    <View style={styles.rij}>
      <View style={styles.icoonTegel}>
        <Icoon color={kleuren.paarsAccent} size={18} />
      </View>
      <View style={styles.rijTekst}>
        <Text style={styles.rijTitel}>{titel}</Text>
        <Text style={styles.rijUitleg}>{tekst}</Text>
      </View>
    </View>
  );
}

export default function ToestemmingScherm() {
  const { t } = useTranslation();
  // GDPR: geen voorafgevinkte toestemming, dus alles start op false.
  const [voorwaarden, setVoorwaarden] = useState(false);
  const [gegevens, setGegevens] = useState(false);
  const [herinneringen, setHerinneringen] = useState(false);
  const verplichtOk = voorwaarden && gegevens;

  function akkoord() {
    Keyboard.dismiss();
    // TODO: toestemmingen naar de backend sturen (tabel consents) zodra die er is.
    // TODO: hierna komt stap 3, de onboarding; tot dan gaan we naar home.
    router.replace('/home');
  }

  return (
    <FormulierScherm
      header={
        <GradientHeader
          title={t('toestemming.titel')}
          subtitle={t('toestemming.ondertitel')}
          stap={2}
          totaal={3}
          onBack={() => router.dismissTo('/registreren')}
        />
      }
      bottomBar={
        <BottomBar
          knopTitel={verplichtOk ? t('toestemming.knop') : t('toestemming.knopUit')}
          onKnop={akkoord}
          knopUit={!verplichtOk}
        />
      }>
      <View style={styles.kaart}>
        <UitlegRij icon={Check} titel={t('toestemming.bewarenTitel')} tekst={t('toestemming.bewarenTekst')} />
        <UitlegRij icon={Lock} titel={t('toestemming.nooitTitel')} tekst={t('toestemming.nooitTekst')} />
        <UitlegRij icon={Globe} titel={t('toestemming.waarTitel')} tekst={t('toestemming.waarTekst')} />
      </View>

      <Vinkvak
        checked={voorwaarden}
        onChange={setVoorwaarden}
        label={
          <>
            {t('toestemming.voorwaardenVoor')}{' '}
            <Text style={styles.link} accessibilityRole="link" onPress={() => router.push('/privacy')}>
              {t('toestemming.voorwaardenLink')}
            </Text>
            {t('toestemming.voorwaardenNa')}
          </>
        }
        onderschrift={t('toestemming.verplicht')}
      />
      <Vinkvak
        checked={gegevens}
        onChange={setGegevens}
        label={t('toestemming.gegevens')}
        onderschrift={t('toestemming.verplicht')}
      />
      <Vinkvak
        checked={herinneringen}
        onChange={setHerinneringen}
        label={t('toestemming.herinneringen')}
        onderschrift={t('toestemming.optioneel')}
        onderschriftKleur="#8E7CC3"
      />
    </FormulierScherm>
  );
}

const styles = StyleSheet.create({
  kaart: {
    padding: 16,
    gap: 14,
    borderRadius: 20,
    backgroundColor: kleuren.kaart,
    ...schaduwen.kaart,
  },
  rij: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  icoonTegel: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: kleuren.lilaLicht,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rijTekst: {
    flex: 1,
    gap: 2,
  },
  rijTitel: {
    fontFamily: lettertypen.tekstVet,
    fontSize: 14,
    color: kleuren.aubergine,
  },
  rijUitleg: {
    fontFamily: lettertypen.tekst,
    fontSize: 13,
    lineHeight: 18,
    color: kleuren.tekstGrijs,
  },
  link: {
    fontFamily: lettertypen.tekstVet,
    color: kleuren.paarsAccent,
    textDecorationLine: 'underline',
  },
});
