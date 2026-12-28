/**
 * Scherm V07 Alarmsignalen: bij welke klachten je meteen belt, met knoppen voor 112 en je zorgverleners.
 * Na de geboorte (V29) blijven enkel die knoppen over: de klachten gaan over de zwangerschap.
 */
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { Phone, Plus, TriangleAlert, X } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { Alert, Linking, Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Tekst, useGroteTekst } from '@/components/ui';
import { alarmVerloop, kleuren, lettertypen, tijdlijnKleuren, zwangerKleuren } from '@/constants/theme';
import { CONTACT_SOORTEN, NOODNUMMER } from '@/data/contacten';
import { useAuth } from '@/hooks/useAuth';
import { useLokaal } from '@/hooks/useLokaal';
import { useTerug } from '@/hooks/useTerug';

const SIGNALEN = ['bloed', 'buikpijn', 'leven', 'vruchtwater', 'weeen', 'hoofdpijn', 'koorts'] as const;

export default function AlarmScherm() {
  const { t } = useTranslation();
  const sluit = useTerug('/home');
  const [contacten] = useLokaal('contacten');
  const geboren = useAuth().fase?.soort === 'geboren';
  // Klein scherm of grote systeemtekst: dan staat enkel 112 vast onderaan en scrollen de andere knoppen mee.
  // Anders neemt het paneel het hele scherm in en zie je de alarmsignalen niet meer.
  const { height } = useWindowDimensions();
  const groteTekst = useGroteTekst();
  const contactenScrollen = geboren || height < 700 || groteTekst;

  /** Opent de telefoon-app met het nummer. Lukt dat niet (bv. op een tablet), dan tonen we het nummer. */
  function bel(nummer: string) {
    Linking.openURL(`tel:${nummer}`).catch(() => Alert.alert(t('alarm.belFout', { nummer })));
  }

  const contactKnoppen = (
    <>
      <View style={styles.raster}>
        {CONTACT_SOORTEN.map((soort) => {
          const wie = t(`contacten.soort.${soort}`);
          const telefoon = contacten[soort]?.telefoon;
          return (
            <Pressable
              key={soort}
              onPress={() => (telefoon ? bel(telefoon.replace(/[^+\d]/g, '')) : router.push('/contacten'))}
              accessibilityRole="button"
              accessibilityLabel={telefoon ? t('alarm.belLabel', { wie: wie.toLowerCase() }) : t('alarm.nummerToevoegenLabel', { wie })}
              style={({ pressed }) => [styles.contact, pressed && styles.ingedrukt]}>
              {telefoon ? <Phone color={kleuren.paarsAccent} size={18} /> : <Plus color={kleuren.paarsAccent} size={18} />}
              <Tekst style={styles.contactTekst}>{wie}</Tekst>
              {telefoon ? null : <Tekst style={styles.toevoegen}>{t('alarm.nummerToevoegen')}</Tekst>}
            </Pressable>
          );
        })}
      </View>

      <Pressable onPress={() => router.push('/contacten')} accessibilityRole="link" style={styles.link}>
        <Tekst style={styles.linkTekst}>{t('alarm.contacten')}</Tekst>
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
              {geboren ? <Phone color={zwangerKleuren.alarmTekst} size={28} /> : <TriangleAlert color={zwangerKleuren.alarmTekst} size={28} />}
            </View>
            {sluit ? (
              <Pressable onPress={sluit} accessibilityRole="button" accessibilityLabel={t('alarm.sluiten')} style={styles.sluit}>
                <X color={kleuren.aubergine} size={22} />
              </Pressable>
            ) : null}
          </View>

          <Tekst style={styles.titel} accessibilityRole="header">
            {t(geboren ? 'home.nood' : 'alarm.titel')}
          </Tekst>

          {geboren ? null : (
            <>
              <View>
                {SIGNALEN.map((s) => (
                  <View key={s} style={styles.signaal}>
                    <TriangleAlert color={zwangerKleuren.alarmTekst} size={18} />
                    <Tekst style={styles.signaalTekst}>{t(`alarm.signalen.${s}`)}</Tekst>
                  </View>
                ))}
              </View>
              <Tekst style={styles.twijfel}>{t('alarm.twijfel')}</Tekst>
            </>
          )}
          {contactenScrollen ? contactKnoppen : null}
        </ScrollView>

        <View style={styles.onder}>
          <Pressable
            onPress={() => bel(NOODNUMMER)}
            accessibilityRole="button"
            style={({ pressed }) => [styles.knop112, pressed && styles.ingedrukt]}>
            <Phone color={kleuren.kaart} size={20} style={styles.knop112Icoon} />
            <Tekst style={styles.knop112Tekst}>{t('alarm.bel112')}</Tekst>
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
  // Twee naast elkaar; past een naam niet, dan gaat de knop naar de volgende regel.
  contact: {
    flexGrow: 1,
    minWidth: '45%',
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
  toevoegen: {
    fontFamily: lettertypen.tekst,
    fontSize: 12,
    textAlign: 'center',
    color: kleuren.tekstGrijs,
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
