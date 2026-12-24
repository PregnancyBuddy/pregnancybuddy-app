/** Scherm A01 Welkom: logo, titel, doodles, slogan en de knoppen om te starten. */
import MaskedViewLib from '@react-native-masked-view/masked-view';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useTranslation } from 'react-i18next';
import type { ComponentType, ReactElement } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View, type ViewProps } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Logo } from '@/components/Logo';
import { TaalKiezer } from '@/components/TaalKiezer';
import { Button } from '@/components/ui';
import { WelkomDoodles } from '@/components/WelkomDoodles';
import { afstanden, kleuren, lettertypen, schaduwen } from '@/constants/theme';

// De types van masked-view 0.3.2 passen niet bij React 19; de component zelf werkt wel.
const MaskedView = MaskedViewLib as unknown as ComponentType<ViewProps & { maskElement: ReactElement }>;

// Achtergrond van donker aubergine bovenaan naar wit onderaan.
const achtergrondKleuren = ['#241A47', '#2E2160', '#4A3590', '#8A68C2', '#D8A9D6', '#F6D6E6', '#FDF1F6', '#FFFFFF'] as const;
const achtergrondPosities = [0, 0.26, 0.44, 0.56, 0.66, 0.74, 0.86, 1] as const;

export default function WelkomScherm() {
  const { t } = useTranslation();

  return (
    <View style={styles.scherm}>
      <StatusBar style="light" />
      <LinearGradient colors={achtergrondKleuren} locations={achtergrondPosities} style={StyleSheet.absoluteFill} />

      <SafeAreaView style={styles.scherm}>
        <ScrollView contentContainerStyle={styles.inhoud}>
          <View style={styles.taalKiezer}>
            <TaalKiezer />
          </View>

          <View style={styles.logoTegel}>
            <Logo size={68} />
          </View>

          <View accessible accessibilityRole="header" accessibilityLabel={`${t('welkom.titel')} PregnancyBuddy`}>
            <Text style={styles.titel}>{t('welkom.titel')}</Text>
            {/* Het masker is de tekst; het verloop wordt enkel binnen de letters getoond. */}
            <MaskedView maskElement={<Text style={styles.titel}>PregnancyBuddy</Text>}>
              <LinearGradient colors={['#F6A3C6', '#B9A6E8']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}>
                <Text style={[styles.titel, styles.onzichtbaar]}>PregnancyBuddy</Text>
              </LinearGradient>
            </MaskedView>
          </View>

          <WelkomDoodles />

          <View style={styles.onderaan}>
            <Text style={styles.slogan}>{t('welkom.slogan')}</Text>
            <Button
              title={t('welkom.accountMaken')}
              variant="dark"
              size="large"
              onPress={() => router.push('/registreren')}
            />
            <Button
              title={t('welkom.alAccount')}
              variant="light"
              size="large"
              onPress={() => router.push('/aanmelden')}
            />
            <Pressable
              onPress={() => router.push('/buddy')}
              accessibilityRole="button"
              accessibilityLabel={t('welkom.buddyWorden')}
              style={styles.tekstLink}>
              <Text style={styles.tekstLinkTekst}>{t('welkom.buddyWorden')}</Text>
            </Pressable>
            {/* Tijdelijk, enkel in ontwikkeling: link naar alle schermen. */}
            {__DEV__ ? (
              <Pressable
                onPress={() => router.push('/dev')}
                accessibilityRole="button"
                accessibilityLabel="Dev: alle schermen"
                style={styles.tekstLink}>
                <Text style={styles.devLink}>Dev: alle schermen</Text>
              </Pressable>
            ) : null}
          </View>
        </ScrollView>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  scherm: {
    flex: 1,
  },
  inhoud: {
    flexGrow: 1,
    paddingBottom: afstanden.lg,
  },
  taalKiezer: {
    alignSelf: 'flex-end',
    marginTop: afstanden.sm,
    marginRight: afstanden.lg,
  },
  logoTegel: {
    alignSelf: 'center',
    width: 88,
    height: 88,
    marginTop: 44,
    marginBottom: afstanden.xl,
    borderRadius: 26,
    backgroundColor: kleuren.kaart,
    alignItems: 'center',
    justifyContent: 'center',
    ...schaduwen.kaart,
  },
  titel: {
    fontFamily: lettertypen.tekstExtraVet,
    fontSize: 40,
    lineHeight: 40 * 1.08,
    color: kleuren.kaart,
    textAlign: 'center',
  },
  onzichtbaar: {
    // Deze tekst geeft het verloop enkel de juiste grootte.
    opacity: 0,
  },
  onderaan: {
    flex: 1,
    justifyContent: 'flex-end',
    gap: 12,
    paddingHorizontal: afstanden.xl,
  },
  slogan: {
    fontFamily: lettertypen.handschriftVet,
    fontSize: 32,
    color: kleuren.rozeAccent,
    textAlign: 'center',
    transform: [{ rotate: '-2deg' }],
  },
  tekstLink: {
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tekstLinkTekst: {
    textAlign: 'center',
    fontFamily: lettertypen.tekstVet,
    fontSize: 14,
    color: kleuren.paarsAccent,
  },
  devLink: {
    fontFamily: lettertypen.tekst,
    fontSize: 12,
    color: kleuren.tekstGrijs,
  },
});
