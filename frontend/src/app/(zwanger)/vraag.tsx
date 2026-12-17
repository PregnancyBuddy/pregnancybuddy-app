/**
 * Vraagscherm (chatbot): de zwangere vrouw kiest een onderwerp en een vraag, of typt zelf een vraag.
 * Elk antwoord toont de bron. Bij een alarmantwoord kan ze meteen 112 bellen.
 */
import { router } from 'expo-router';
import {
  BriefcaseBusiness,
  Dumbbell,
  GlassWater,
  HandHeart,
  HeartPulse,
  Link,
  Moon,
  Phone,
  Plane,
  SendHorizontal,
  Sparkles,
  Stethoscope,
  ThumbsDown,
  ThumbsUp,
  Utensils,
  type LucideIcon,
} from 'lucide-react-native';
import { useEffect, useRef, useState, type ComponentRef } from 'react';
import {
  AccessibilityInfo,
  KeyboardAvoidingView,
  Linking,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
  type LayoutChangeEvent,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';

import { AppText, GradientHeader } from '@/components/ui';
import { afronding, afstanden, kleuren, knopHoogte, lettertypen } from '@/constants/theme';
import type { Taal } from '@/i18n';
import { haalOnderwerpen, stelVraag, stuurFeedback, type ChatAntwoord, type Onderwerp } from '@/services/chat';

/** Eén bericht in het gesprek: een vraag van de gebruiker of een antwoord van de chatbot. */
type Bericht = { id: number; vraag: string } | { id: number; antwoord: ChatAntwoord };

/** Icoon per onderwerp (id's komen uit de backend). */
const iconen: Record<string, LucideIcon> = {
  food: Utensils,
  drinks: GlassWater,
  sport: Dumbbell,
  sleep: Moon,
  discomfort: HeartPulse,
  lifestyle: Plane,
  work: BriefcaseBusiness,
};

export default function VraagScherm() {
  const { t, i18n } = useTranslation();
  const taal = i18n.language as Taal;
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  // Waar de berichten beginnen in de scroll, om naar het nieuwste bericht te scrollen.
  const berichtenY = useRef(0);
  const [tekst, setTekst] = useState('');
  const [berichten, setBerichten] = useState<Bericht[]>([]);
  const [onderwerpen, setOnderwerpen] = useState<Onderwerp[]>([]);
  const [gekozenId, setGekozenId] = useState<string>();
  const [bezig, setBezig] = useState(false);
  const [fout, setFout] = useState<string>();

  const gekozen = onderwerpen.find((onderwerp) => onderwerp.id === gekozenId);
  const laatste = berichten.at(-1);

  // Onderwerpen ophalen in de taal van de app; lukt het niet, dan kan ze nog altijd typen.
  useEffect(() => {
    let actueel = true; // een traag antwoord in de vorige taal negeren
    haalOnderwerpen(taal)
      .then((nieuw) => actueel && setOnderwerpen(nieuw))
      .catch(() => actueel && setFout(t('vraag.fout')));
    return () => {
      actueel = false;
    };
  }, [t, taal]);

  async function verstuur(vraag: string) {
    const schoon = vraag.trim();
    if (!schoon || bezig) return;
    setBerichten((oud) => [...oud, { id: Date.now(), vraag: schoon }]);
    setTekst('');
    setFout(undefined);
    setBezig(true);
    try {
      const antwoord = await stelVraag(schoon, taal);
      setBerichten((oud) => [...oud, { id: Date.now() + 1, antwoord }]);
      // Begin opnieuw met alle onderwerpen, of toon de vragen van het onderwerp dat ze typte.
      setGekozenId(antwoord.category ?? undefined);
      // Lees het antwoord voor in een schermlezer; op het web doet accessibilityLiveRegion dat.
      if (Platform.OS !== 'web') AccessibilityInfo.announceForAccessibility(antwoord.answer);
    } catch {
      setFout(t('vraag.fout'));
    } finally {
      setBezig(false);
    }
  }

  /** Scrollt naar het nieuwste bericht, zodat een (alarm)antwoord niet boven het beeld valt. */
  function naarBericht(event: LayoutChangeEvent) {
    const y = berichtenY.current + event.nativeEvent.layout.y - afstanden.md;
    scrollRef.current?.scrollTo({ y, animated: true });
  }

  return (
    <SafeAreaView style={styles.scherm} edges={['bottom', 'left', 'right']}>
      <GradientHeader title={t('schermen.vraag')} subtitle={t('vraag.ondertitel')} />
      {/* "padding" op iOS én Android: Expo-apps zijn edge-to-edge (zie FormulierScherm). */}
      <KeyboardAvoidingView style={styles.vul} behavior="padding">
        <ScrollView
          ref={scrollRef}
          contentContainerStyle={styles.gesprek}
          keyboardShouldPersistTaps="handled">
          <View style={styles.groet}>
            <AppText variant="handwritten">{t('vraag.groet')}</AppText>
            <AppText>{t('vraag.intro')}</AppText>
            <AppText variant="caption">{t('vraag.geenMedischAdvies')}</AppText>
          </View>

          <View
            style={berichten.length > 0 && styles.berichten}
            accessibilityLiveRegion={Platform.OS === 'web' ? 'polite' : 'none'}
            onLayout={(event) => {
              berichtenY.current = event.nativeEvent.layout.y;
            }}>
            {berichten.map((bericht) => (
              <View key={bericht.id} onLayout={bericht === laatste ? naarBericht : undefined}>
                {'vraag' in bericht ? (
                  <View style={[styles.ballon, styles.jouwBallon]}>
                    <AppText color={kleuren.kaart}>{bericht.vraag}</AppText>
                  </View>
                ) : (
                  <AntwoordBallon antwoord={bericht.antwoord} />
                )}
              </View>
            ))}
          </View>

          {/* Praktische hulp aanbieden, maar nooit bij een alarm of een medische vraag. */}
          {laatste && 'antwoord' in laatste && laatste.antwoord.kind === 'info' ? (
            <View style={styles.keuzes}>
              <Keuze
                label={t('vraag.buddy')}
                Icoon={HandHeart}
                onPress={() => router.navigate('/hulp')}
                variant="accent"
              />
            </View>
          ) : null}

          {bezig ? (
            <View style={[styles.ballon, styles.botBallon]}>
              <AppText variant="caption">{t('vraag.bezig')}</AppText>
            </View>
          ) : null}

          {fout ? (
            <AppText variant="caption" color={kleuren.rozeDonker} accessibilityLiveRegion="polite">
              {fout}
            </AppText>
          ) : null}

          {laatste && 'antwoord' in laatste && laatste.antwoord.kind !== 'alarm' && !gekozen && !bezig ? (
            <AppText style={styles.vet}>{t('vraag.andereVraag')}</AppText>
          ) : null}

          {/* Keuzeknoppen: eerst de onderwerpen, na een keuze de vragen van dat onderwerp. */}
          <View style={styles.keuzes}>
            {gekozen ? (
              <>
                {gekozen.questions.map((vraag) => (
                  <Keuze key={vraag} label={vraag} onPress={() => verstuur(vraag)} disabled={bezig} />
                ))}
                <Keuze
                  label={t('vraag.anderOnderwerp')}
                  onPress={() => setGekozenId(undefined)}
                  variant="stil"
                />
              </>
            ) : (
              onderwerpen.map((onderwerp) => (
                <Keuze
                  key={onderwerp.id}
                  label={onderwerp.label}
                  Icoon={iconen[onderwerp.id] ?? Sparkles}
                  onPress={() => setGekozenId(onderwerp.id)}
                />
              ))
            )}
          </View>
        </ScrollView>

        <View style={styles.invoerBalk}>
          <TextInput
            style={styles.invoer}
            value={tekst}
            onChangeText={setTekst}
            onSubmitEditing={() => verstuur(tekst)}
            placeholder={t('vraag.placeholder')}
            placeholderTextColor={kleuren.tekstGrijs}
            accessibilityLabel={t('vraag.label')}
            maxLength={500}
            returnKeyType="send"
          />
          <Pressable
            onPress={() => verstuur(tekst)}
            disabled={!tekst.trim() || bezig}
            accessibilityRole="button"
            accessibilityLabel={t('vraag.verstuur')}
            style={({ pressed }) => [
              styles.verstuurKnop,
              (!tekst.trim() || bezig) && styles.uit,
              pressed && styles.ingedrukt,
            ]}>
            <SendHorizontal size={20} color={kleuren.kaart} />
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

/** Antwoord van de chatbot: tekst, bron (tik om te openen) en bij alarm een knop om 112 te bellen. */
function AntwoordBallon({ antwoord }: { antwoord: ChatAntwoord }) {
  const { t } = useTranslation();
  const alarm = antwoord.kind === 'alarm';
  const medisch = antwoord.kind === 'medical';
  const bron = antwoord.source;

  return (
    <View style={[styles.ballon, styles.botBallon, alarm && styles.alarmBallon]}>
      {alarm || medisch ? (
        <View style={styles.rij}>
          {alarm ? (
            <Phone size={16} color={kleuren.rozeDonker} />
          ) : (
            <Stethoscope size={16} color={kleuren.paarsAccent} />
          )}
          <AppText variant="caption" color={alarm ? kleuren.rozeDonker : kleuren.paarsAccent}>
            {alarm ? t('vraag.alarm') : t('vraag.medisch')}
          </AppText>
        </View>
      ) : null}

      <AppText>{antwoord.answer}</AppText>

      {alarm ? (
        <Pressable
          onPress={() => Linking.openURL('tel:112')}
          accessibilityRole="button"
          style={({ pressed }) => [styles.belKnop, pressed && styles.ingedrukt]}>
          <Phone size={18} color={kleuren.kaart} />
          <AppText color={kleuren.kaart} style={styles.vet}>
            {t('vraag.bel112')}
          </AppText>
        </Pressable>
      ) : null}

      {bron ? (
        <Pressable
          disabled={!bron.url}
          onPress={() => bron.url && Linking.openURL(bron.url)}
          accessibilityRole={bron.url ? 'link' : undefined}
          style={({ pressed }) => [styles.bron, pressed && styles.ingedrukt]}>
          <Link size={13} color={kleuren.paarsAccent} />
          <AppText variant="caption" color={kleuren.paarsAccent} style={styles.bronTekst}>
            {t('vraag.bron', { partner: bron.partner })}
          </AppText>
        </Pressable>
      ) : null}

      {antwoord.topic ? <Feedback topic={antwoord.topic} /> : null}
    </View>
  );
}

/** "Was dit nuttig?" onder een antwoord. Zo weten we welke antwoorden beter moeten. */
function Feedback({ topic }: { topic: string }) {
  const { t } = useTranslation();
  const [status, setStatus] = useState<'open' | 'bezig' | 'klaar' | 'fout'>('open');

  async function geef(nuttig: boolean) {
    setStatus('bezig');
    try {
      await stuurFeedback(topic, nuttig);
      setStatus('klaar');
    } catch {
      setStatus('fout');
    }
  }

  if (status === 'klaar') {
    return <AppText variant="caption">{t('vraag.feedbackBedankt')}</AppText>;
  }
  return (
    <View style={styles.feedback}>
      <AppText variant="caption">{t(status === 'fout' ? 'vraag.feedbackFout' : 'vraag.nuttig')}</AppText>
      {[true, false].map((nuttig) => {
        const Icoon = nuttig ? ThumbsUp : ThumbsDown;
        return (
          <Pressable
            key={String(nuttig)}
            onPress={() => geef(nuttig)}
            disabled={status === 'bezig'}
            accessibilityRole="button"
            accessibilityLabel={`${t('vraag.nuttig')} ${t(nuttig ? 'vraag.ja' : 'vraag.nee')}`}
            style={({ pressed }) => [styles.feedbackKnop, pressed && styles.ingedrukt]}>
            <Icoon size={15} color={kleuren.paarsAccent} />
            <AppText variant="caption" color={kleuren.paarsAccent}>
              {t(nuttig ? 'vraag.ja' : 'vraag.nee')}
            </AppText>
          </Pressable>
        );
      })}
    </View>
  );
}

type KeuzeProps = {
  label: string;
  onPress: () => void;
  Icoon?: LucideIcon;
  disabled?: boolean;
  variant?: 'normaal' | 'stil' | 'accent';
};

/** Pilvormige keuzeknop (onderwerp of vraag). */
function Keuze({ label, onPress, Icoon, disabled, variant = 'normaal' }: KeuzeProps) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      style={({ pressed }) => [
        styles.keuze,
        variant === 'stil' && styles.keuzeStil,
        variant === 'accent' && styles.keuzeAccent,
        pressed && styles.keuzeIngedrukt,
        disabled && styles.uit,
      ]}>
      {Icoon ? <Icoon size={16} color={kleuren.paarsAccent} /> : null}
      <AppText color={kleuren.paarsAccent} style={styles.keuzeTekst}>
        {label}
      </AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  scherm: {
    flex: 1,
    backgroundColor: kleuren.achtergrond,
  },
  vul: {
    flex: 1,
  },
  gesprek: {
    width: '100%',
    maxWidth: 720,
    alignSelf: 'center',
    padding: afstanden.lg,
    gap: afstanden.md,
  },
  berichten: {
    gap: afstanden.md,
  },
  groet: {
    gap: afstanden.xs,
    marginBottom: afstanden.sm,
  },
  ballon: {
    maxWidth: '88%',
    paddingVertical: afstanden.md,
    paddingHorizontal: afstanden.lg,
    borderRadius: afronding.kaart,
    gap: afstanden.sm,
  },
  // Een kleine hoek aan de kant van wie praat, zoals een tekstballon.
  jouwBallon: {
    alignSelf: 'flex-end',
    backgroundColor: kleuren.paarsAccent,
    borderBottomRightRadius: afstanden.xs,
  },
  botBallon: {
    alignSelf: 'flex-start',
    backgroundColor: kleuren.kaart,
    borderBottomLeftRadius: afstanden.xs,
  },
  alarmBallon: {
    backgroundColor: kleuren.rozeLicht,
  },
  rij: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: afstanden.xs,
  },
  belKnop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: afstanden.sm,
    minHeight: knopHoogte,
    borderRadius: afronding.pil,
    backgroundColor: kleuren.rozeDonker,
  },
  vet: {
    fontFamily: lettertypen.tekstHalfvet,
  },
  bron: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: afstanden.xs,
    paddingVertical: afstanden.xs,
    paddingHorizontal: afstanden.sm,
    borderRadius: afronding.pil,
    backgroundColor: kleuren.lilaLicht,
  },
  bronTekst: {
    flexShrink: 1,
  },
  keuzes: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: afstanden.sm,
    marginTop: afstanden.xs,
  },
  keuze: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: afstanden.sm,
    minHeight: knopHoogte,
    maxWidth: '100%',
    paddingVertical: afstanden.sm,
    paddingHorizontal: afstanden.lg,
    borderRadius: afronding.pil,
    borderWidth: 1.5,
    borderColor: kleuren.lilaLicht,
    backgroundColor: kleuren.kaart,
  },
  keuzeStil: {
    backgroundColor: 'transparent',
    borderColor: 'transparent',
  },
  feedback: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: afstanden.sm,
  },
  feedbackKnop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: afstanden.xs,
    minHeight: 44,
    paddingHorizontal: afstanden.md,
    borderRadius: afronding.pil,
    borderWidth: 1,
    borderColor: kleuren.lilaLicht,
  },
  keuzeAccent: {
    backgroundColor: kleuren.lilaLicht,
    borderColor: kleuren.paarsAccent,
  },
  keuzeIngedrukt: {
    backgroundColor: kleuren.lilaLicht,
  },
  keuzeTekst: {
    flexShrink: 1,
    fontFamily: lettertypen.tekstMedium,
  },
  invoerBalk: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: afstanden.sm,
    width: '100%',
    maxWidth: 720,
    alignSelf: 'center',
    padding: afstanden.md,
  },
  invoer: {
    flex: 1,
    minHeight: knopHoogte + 4,
    borderRadius: afronding.pil,
    paddingHorizontal: afstanden.lg,
    backgroundColor: kleuren.kaart,
    borderWidth: 1.5,
    borderColor: kleuren.lilaLicht,
    fontFamily: lettertypen.tekst,
    fontSize: 16,
    color: kleuren.aubergine,
  },
  verstuurKnop: {
    width: knopHoogte + 4,
    height: knopHoogte + 4,
    borderRadius: afronding.pil,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: kleuren.paarsAccent,
  },
  ingedrukt: {
    opacity: 0.8,
  },
  uit: {
    opacity: 0.4,
  },
});
