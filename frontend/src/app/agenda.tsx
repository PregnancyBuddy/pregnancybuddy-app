/** Scherm V08 Agenda koppelen: in 1 tik de agenda-app openen die zich abonneert op je taken. Geen links kopiëren. */
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { Calendar, Check, ChevronRight, Clock, Lock, Settings } from 'lucide-react-native';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert, Linking, Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { Bevestiging, Card, GradientHeader, IcoonKnop, Tekst } from '@/components/ui';
import { homeVerloop, kleuren, lettertypen, schaduwen, zwangerKleuren } from '@/constants/theme';
import { useAuth } from '@/hooks/useAuth';
import { useTerug } from '@/hooks/useTerug';
import { useTijdlijn } from '@/hooks/useTijdlijn';
import { AGENDA_APPS, agendaLink, haalFeedUrl, stopFeed, type AgendaApp } from '@/services/agenda';

/** Kleur van het tegeltje per app, zoals in het prototype. */
const TEGEL: Record<AgendaApp, string> = {
  apple: '#E0565B',
  google: '#3F7FE0',
  outlook: '#2B6CB0',
  samsung: kleuren.paarsAccent,
};

export default function AgendaScherm() {
  const { t } = useTranslation();
  const terug = useTerug('/home');
  const { gebruiker } = useAuth();
  const { agenda, zetAgenda } = useTijdlijn();
  const [gestopt, setGestopt] = useState(false);
  // "Andere agenda kiezen": de lijst opnieuw tonen, ook al is er een koppeling.
  const [kiezen, setKiezen] = useState(false);

  async function koppel(app: AgendaApp) {
    if (!gebruiker) return;
    const feed = await haalFeedUrl(gebruiker.id);
    try {
      if (!feed.ok) throw new Error('geen feed');
      await Linking.openURL(agendaLink(app, feed.data));
      // TODO backend: nu bewaren we enkel de keuze in de mock; of de app zich echt abonneerde, weten we niet.
      zetAgenda(app);
      setGestopt(false);
      setKiezen(false);
    } catch {
      Alert.alert(t('agenda.fout'));
    }
  }

  async function stop() {
    if (!gebruiker) return;
    const r = await stopFeed(gebruiker.id);
    if (r.ok) {
      zetAgenda(null);
      setGestopt(true);
    }
  }

  const toonLijst = !agenda || kiezen;

  return (
    <View style={styles.scherm}>
      <LinearGradient colors={homeVerloop.kleuren} locations={homeVerloop.posities} style={StyleSheet.absoluteFill} />
      <GradientHeader
        compact
        title={t('agenda.titel')}
        subtitle={t('agenda.ondertitel')}
        onBack={terug}
        rechts={<IcoonKnop icoon={Settings} label={t('home.instellingen')} onPress={() => router.push('/instellingen')} />}
      />

      <ScrollView contentContainerStyle={styles.inhoud}>
        {toonLijst ? (
          <View style={styles.blok}>
            <View style={styles.snel}>
              <Clock color={kleuren.paarsAccent} size={14} />
              <Tekst style={styles.snelTekst}>{t('agenda.snel')}</Tekst>
            </View>
            <Tekst style={styles.vraag} accessibilityRole="header">
              {t('agenda.welke')}
            </Tekst>
            {AGENDA_APPS.map((app) => (
              <Pressable
                key={app}
                onPress={() => koppel(app)}
                accessibilityRole="button"
                accessibilityLabel={`${t(`agenda.app.${app}`)}, ${t(`agenda.toestel.${app}`)}`}
                style={({ pressed }) => [styles.app, pressed && styles.ingedrukt]}>
                <View style={[styles.tegel, { backgroundColor: TEGEL[app] }]}>
                  <Calendar color={kleuren.kaart} size={20} />
                </View>
                <View style={styles.appTekst}>
                  <Tekst style={styles.appNaam}>{t(`agenda.app.${app}`)}</Tekst>
                  <Tekst style={styles.appToestel}>{t(`agenda.toestel.${app}`)}</Tekst>
                </View>
                <ChevronRight color={kleuren.grijsLicht} size={18} />
              </Pressable>
            ))}
            <Tekst style={styles.uitleg}>
              {`${t('agenda.uitleg')} `}
              <Tekst style={styles.vet}>{t('agenda.abonneer')}</Tekst>
              {` ${t('agenda.of')} `}
              <Tekst style={styles.vet}>{t('agenda.toevoegen')}</Tekst>.
            </Tekst>
          </View>
        ) : (
          <Card style={styles.gekoppeld}>
            <View style={styles.vinkBol}>
              <Check color={kleuren.kaart} size={28} strokeWidth={3} />
            </View>
            <Tekst style={styles.gekoppeldTitel} accessibilityRole="header">
              {t('agenda.gekoppeld', { app: t(`agenda.app.${agenda}`) })}
            </Tekst>
            <Tekst style={styles.gekoppeldUitleg}>{t('agenda.gekoppeldUitleg')}</Tekst>
            <Pressable onPress={() => setKiezen(true)} accessibilityRole="button" style={styles.tekstKnop}>
              <Tekst style={styles.tekstKnopTekst}>{t('agenda.andere')}</Tekst>
            </Pressable>
          </Card>
        )}

        <View style={styles.privacy}>
          <Lock color={kleuren.paarsAccent} size={18} />
          <Tekst style={styles.privacyTekst}>{t('agenda.privacy')}</Tekst>
        </View>

        {agenda ? (
          <Pressable onPress={stop} accessibilityRole="button" style={styles.stop}>
            <Tekst style={styles.stopTekst}>{t('agenda.stoppen')}</Tekst>
          </Pressable>
        ) : null}
        {gestopt ? <Bevestiging tekst={t('agenda.gestopt')} /> : null}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  scherm: {
    flex: 1,
  },
  inhoud: {
    paddingTop: 4,
    paddingHorizontal: 20,
    paddingBottom: 32,
    gap: 14,
  },
  blok: {
    gap: 12,
  },
  snel: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 5,
    paddingHorizontal: 12,
    borderRadius: 999,
    backgroundColor: kleuren.lilaLicht,
  },
  snelTekst: {
    fontFamily: lettertypen.tekstVet,
    fontSize: 12,
    color: kleuren.paarsAccent,
  },
  vraag: {
    fontFamily: lettertypen.tekstVet,
    fontSize: 16,
    color: kleuren.aubergine,
  },
  app: {
    minHeight: 64,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingHorizontal: 16,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: zwangerKleuren.randLicht,
    backgroundColor: kleuren.kaart,
  },
  ingedrukt: {
    opacity: 0.85,
  },
  tegel: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  appTekst: {
    flex: 1,
    gap: 2,
  },
  appNaam: {
    fontFamily: lettertypen.tekstVet,
    fontSize: 16,
    color: kleuren.aubergine,
  },
  appToestel: {
    fontFamily: lettertypen.tekst,
    fontSize: 13,
    color: kleuren.tekstGrijs,
  },
  uitleg: {
    fontFamily: lettertypen.tekst,
    fontSize: 13,
    lineHeight: 19,
    color: kleuren.tekstGrijs,
  },
  vet: {
    fontFamily: lettertypen.tekstVet,
    color: kleuren.aubergine,
  },
  gekoppeld: {
    alignItems: 'center',
    gap: 12,
    paddingVertical: 26,
    paddingHorizontal: 20,
    borderRadius: 24,
    ...schaduwen.kaart,
  },
  vinkBol: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: zwangerKleuren.groenblauw,
  },
  gekoppeldTitel: {
    fontFamily: lettertypen.tekstExtraVet,
    fontSize: 20,
    color: kleuren.aubergine,
    textAlign: 'center',
  },
  gekoppeldUitleg: {
    fontFamily: lettertypen.tekst,
    fontSize: 15,
    lineHeight: 22,
    color: kleuren.tekstGrijs,
    textAlign: 'center',
  },
  tekstKnop: {
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: 12,
  },
  tekstKnopTekst: {
    fontFamily: lettertypen.tekstVet,
    fontSize: 15,
    color: kleuren.paarsAccent,
  },
  privacy: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 16,
    backgroundColor: kleuren.lilaLicht,
  },
  privacyTekst: {
    flex: 1,
    fontFamily: lettertypen.tekst,
    fontSize: 13,
    lineHeight: 19,
    color: kleuren.paarsDonker,
  },
  stop: {
    alignSelf: 'center',
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: 12,
  },
  stopTekst: {
    fontFamily: lettertypen.tekstHalfvet,
    fontSize: 14,
    color: kleuren.tekstGrijs,
    textDecorationLine: 'underline',
  },
});
