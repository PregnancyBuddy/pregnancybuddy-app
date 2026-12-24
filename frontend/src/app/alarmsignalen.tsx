/** Scherm V07 Alarmsignalen: bij welke klachten je meteen belt, met knoppen voor 112 en je zorgverleners. */
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { Phone, TriangleAlert, X } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { Alert, Linking, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { alarmVerloop, kleuren, lettertypen, tijdlijnKleuren, zwangerKleuren } from '@/constants/theme';
import { nepContacten, NOODNUMMER } from '@/data/contacten';
import { useTerug } from '@/hooks/useTerug';

/** Tot 2x zo groot als normaal: groter past "department" niet meer op één regel van een klein scherm. */
const MAX_TEKST = 2;

const SIGNALEN = ['bloed', 'buikpijn', 'leven', 'vruchtwater', 'weeen', 'hoofdpijn', 'koorts'] as const;

export default function AlarmScherm() {
  const { t } = useTranslation();
  const sluit = useTerug('/home');
  const contacten = nepContacten();
  // Klein scherm of grote systeemtekst: dan staat enkel 112 vast onderaan en scrollen de andere knoppen mee.
  // Anders neemt het paneel het hele scherm in en zie je de alarmsignalen niet meer.
  const { height, fontScale } = useWindowDimensions();
  const contactenScrollen = height < 600 || fontScale > 1.3;

  /** Opent de telefoon-app met het nummer. Lukt dat niet (bv. op een tablet), dan tonen we het nummer. */
  function bel(nummer: string) {
    Linking.openURL(`tel:${nummer}`).catch(() => Alert.alert(t('alarm.belFout', { nummer })));
  }

  const contactKnoppen = (
    <>
      <View style={styles.raster}>
        {contacten.map((c) => {
          const wie = t(`alarm.contact.${c.soort}`);
          return (
            <Pressable
              key={c.soort}
              onPress={() => bel(c.telefoon)}
              accessibilityRole="button"
              accessibilityLabel={t('alarm.belLabel', { wie: wie.toLowerCase() })}
              style={({ pressed }) => [styles.contact, pressed && styles.ingedrukt]}>
              <Phone color={kleuren.paarsAccent} size={18} />
              <Text style={styles.contactTekst} maxFontSizeMultiplier={MAX_TEKST}>{wie}</Text>
            </Pressable>
          );
        })}
      </View>

      <Pressable onPress={() => router.push('/contacten')} accessibilityRole="link" style={styles.link}>
        <Text style={styles.linkTekst}>{t('alarm.contacten')}</Text>
      </Pressable>
    </>
  );

  return (
    <View style={styles.scherm}>
      <LinearGradient colors={alarmVerloop.kleuren} locations={alarmVerloop.posities} style={StyleSheet.absoluteFill} />
      <SafeAreaView style={styles.scherm} edges={['top', 'left', 'right', 'bottom']}>
        <ScrollView contentContainerStyle={styles.inhoud}>
          <View style={styles.kop}>
            <View style={styles.icoon} accessible={false}>
              <TriangleAlert color={zwangerKleuren.alarmTekst} size={28} />
            </View>
            {sluit ? (
              <Pressable onPress={sluit} accessibilityRole="button" accessibilityLabel={t('alarm.sluiten')} style={styles.sluit}>
                <X color={kleuren.aubergine} size={22} />
              </Pressable>
            ) : null}
          </View>

          <Text style={styles.titel} accessibilityRole="header">
            {t('alarm.titel')}
          </Text>

          <View>
            {SIGNALEN.map((s) => (
              <View key={s} style={styles.signaal}>
                <TriangleAlert color={zwangerKleuren.alarmTekst} size={18} />
                <Text style={styles.signaalTekst}>{t(`alarm.signalen.${s}`)}</Text>
              </View>
            ))}
          </View>

          <Text style={styles.twijfel}>{t('alarm.twijfel')}</Text>
          {contactenScrollen ? contactKnoppen : null}
        </ScrollView>

        <View style={styles.onder}>
          <Pressable
            onPress={() => bel(NOODNUMMER)}
            accessibilityRole="button"
            style={({ pressed }) => [styles.knop112, pressed && styles.ingedrukt]}>
            <Phone color={kleuren.kaart} size={20} style={styles.knop112Icoon} />
            <Text style={styles.knop112Tekst} maxFontSizeMultiplier={MAX_TEKST}>{t('alarm.bel112')}</Text>
          </Pressable>

          {contactenScrollen ? null : contactKnoppen}
        </View>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  scherm: {
    flex: 1,
  },
  inhoud: {
    padding: 20,
    gap: 14,
  },
  kop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  icoon: {
    width: 56,
    height: 56,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: zwangerKleuren.alarmAchtergrond,
  },
  sluit: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FEF8FA',
  },
  titel: {
    fontFamily: lettertypen.tekstExtraVet,
    fontSize: 26,
    lineHeight: 32,
    color: kleuren.aubergine,
  },
  signaal: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: tijdlijnKleuren.alarmLijn,
  },
  signaalTekst: {
    flex: 1,
    fontFamily: lettertypen.tekst,
    fontSize: 15,
    lineHeight: 21,
    color: kleuren.aubergine,
  },
  twijfel: {
    fontFamily: lettertypen.tekst,
    fontSize: 13,
    lineHeight: 19,
    color: kleuren.tekstGrijs,
  },
  onder: {
    paddingVertical: 14,
    paddingHorizontal: 20,
    gap: 10,
    borderTopWidth: 1,
    borderTopColor: zwangerKleuren.randLicht,
    backgroundColor: kleuren.kaart,
  },
  knop112: {
    minHeight: 54,
    paddingVertical: 12,
    paddingHorizontal: 24,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderRadius: 28,
    backgroundColor: zwangerKleuren.alarmTekst,
  },
  knop112Icoon: {
    flexShrink: 0,
  },
  knop112Tekst: {
    // Zonder flexShrink wordt de tekst zo breed als de hele knop en duwt hij het icoon eruit.
    flexShrink: 1,
    fontFamily: lettertypen.tekstVet,
    fontSize: 16,
    lineHeight: 22,
    textAlign: 'center',
    color: kleuren.kaart,
  },
  raster: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  // Drie naast elkaar; past een naam niet, dan gaat de knop naar de volgende regel.
  contact: {
    flexGrow: 1,
    minWidth: '30%',
    maxWidth: '100%',
    minHeight: 64,
    paddingVertical: 8,
    paddingHorizontal: 8,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: zwangerKleuren.randLicht,
  },
  contactTekst: {
    fontFamily: lettertypen.tekstVet,
    fontSize: 13,
    textAlign: 'center',
    color: kleuren.paarsAccent,
  },
  link: {
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  linkTekst: {
    textAlign: 'center',
    fontFamily: lettertypen.tekstVet,
    fontSize: 14,
    color: kleuren.paarsAccent,
  },
  ingedrukt: {
    opacity: 0.85,
  },
});
