/** Home na "Zwangerschap afsluiten" (V21): niets over de zwangerschap, enkel een zacht woord, contacten en instellingen. */
import { router } from 'expo-router';
import { Contact, Phone, Settings } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { Linking, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Logo } from '@/components/Logo';
import { Card, IcoonKnop, LijstRij, Tekst } from '@/components/ui';
import { kleuren, lettertypen } from '@/constants/theme';
import { KIND_EN_GEZIN_LIJN } from '@/data/contacten';

export function RustigeHome() {
  const { t } = useTranslation();
  return (
    <SafeAreaView style={styles.scherm}>
      <View style={styles.header}>
        <Logo size={44} />
        <IcoonKnop icoon={Settings} label={t('home.instellingen')} onPress={() => router.push('/instellingen')} />
      </View>
      <ScrollView contentContainerStyle={styles.inhoud}>
        <Tekst style={styles.tekst}>{t('afsluiten.spijt')}</Tekst>
        <Card style={styles.kaart}>
          <Tekst style={styles.titel} accessibilityRole="header">
            {t('afsluiten.praten')}
          </Tekst>
          <Tekst style={styles.uitleg}>{t('afsluiten.pratenTekst')}</Tekst>
          <LijstRij icoon={Contact} titel={t('afsluiten.contacten')} onPress={() => router.push('/contacten')} />
          <LijstRij
            icoon={Phone}
            titel={t('geenBuddy.lijn')}
            uitleg="078 150 100"
            link
            laatste
            onPress={() => Linking.openURL(`tel:${KIND_EN_GEZIN_LIJN}`)}
          />
        </Card>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  scherm: {
    flex: 1,
    backgroundColor: kleuren.achtergrond,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 22,
    paddingHorizontal: 20,
    paddingBottom: 8,
  },
  inhoud: {
    padding: 20,
    gap: 20,
  },
  tekst: {
    fontFamily: lettertypen.tekst,
    fontSize: 18,
    lineHeight: 27,
    color: kleuren.aubergine,
  },
  kaart: {
    gap: 6,
  },
  titel: {
    fontFamily: lettertypen.tekstExtraVet,
    fontSize: 16,
    color: kleuren.aubergine,
  },
  uitleg: {
    fontFamily: lettertypen.tekst,
    fontSize: 14,
    lineHeight: 20,
    color: kleuren.tekstGrijs,
  },
});
