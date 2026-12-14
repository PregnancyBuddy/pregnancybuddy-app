/**
 * Vraagscherm (chatbot): de zwangere vrouw kiest een onderwerp en een vraag, of typt zelf een vraag.
 * Elk antwoord toont de bron. Bij een alarmantwoord kan ze meteen 112 bellen.
 */
import {
  Dumbbell,
  GlassWater,
  HeartPulse,
  Link,
  Moon,
  Phone,
  Plane,
  SendHorizontal,
  Sparkles,
  Stethoscope,
  Utensils,
  type LucideIcon,
} from 'lucide-react-native';
import { useEffect, useRef, useState, type ComponentRef } from 'react';
import {
  KeyboardAvoidingView,
  Linking,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';

import { AppText, GradientHeader } from '@/components/ui';
import { afronding, afstanden, kleuren, knopHoogte, lettertypen } from '@/constants/theme';
import { haalOnderwerpen, stelVraag, type ChatAntwoord, type Onderwerp } from '@/services/chat';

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
};

export default function VraagScherm() {
  const { t } = useTranslation();
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const [tekst, setTekst] = useState('');
  const [berichten, setBerichten] = useState<Bericht[]>([]);
  const [onderwerpen, setOnderwerpen] = useState<Onderwerp[]>([]);
  const [gekozen, setGekozen] = useState<Onderwerp>();
  const [bezig, setBezig] = useState(false);
  const [fout, setFout] = useState<string>();

  // Onderwerpen één keer ophalen; lukt het niet, dan kan ze nog altijd typen.
  useEffect(() => {
    haalOnderwerpen()
      .then(setOnderwerpen)
      .catch(() => setFout(t('vraag.fout')));
  }, [t]);

  async function verstuur(vraag: string) {
    const schoon = vraag.trim();
    if (!schoon || bezig) return;
    setBerichten((oud) => [...oud, { id: Date.now(), vraag: schoon }]);
    setTekst('');
    setFout(undefined);
    setBezig(true);
    try {
      const antwoord = await stelVraag(schoon);
      setBerichten((oud) => [...oud, { id: Date.now() + 1, antwoord }]);
    } catch {
      setFout(t('vraag.fout'));
    } finally {
      setBezig(false);
    }
  }

  return (
    <SafeAreaView style={styles.scherm} edges={['bottom', 'left', 'right']}>
      <GradientHeader title={t('schermen.vraag')} subtitle={t('vraag.ondertitel')} />
      <KeyboardAvoidingView
        style={styles.vul}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          ref={scrollRef}
          contentContainerStyle={styles.gesprek}
          keyboardShouldPersistTaps="handled"
          onContentSizeChange={() => scrollRef.current?.scrollToEnd({ animated: true })}>
          <View style={styles.groet}>
            <AppText variant="handwritten">{t('vraag.groet')}</AppText>
            <AppText>{t('vraag.intro')}</AppText>
            <AppText variant="caption">{t('vraag.geenMedischAdvies')}</AppText>
          </View>

          {berichten.map((bericht) =>
            'vraag' in bericht ? (
              <View key={bericht.id} style={[styles.ballon, styles.jouwBallon]}>
                <AppText color={kleuren.kaart}>{bericht.vraag}</AppText>
              </View>
            ) : (
              <AntwoordBallon key={bericht.id} antwoord={bericht.antwoord} />
            ),
          )}

          {bezig ? (
            <View style={[styles.ballon, styles.botBallon]}>
              <AppText variant="caption">{t('vraag.bezig')}</AppText>
            </View>
          ) : null}

          {fout ? (
            <AppText variant="caption" color={kleuren.rozeAccent} accessibilityLiveRegion="polite">
              {fout}
            </AppText>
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
                  onPress={() => setGekozen(undefined)}
                  variant="stil"
                />
              </>
            ) : (
              onderwerpen.map((onderwerp) => (
                <Keuze
                  key={onderwerp.id}
                  label={onderwerp.label}
                  Icoon={iconen[onderwerp.id] ?? Sparkles}
                  onPress={() => setGekozen(onderwerp)}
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
            placeholderTextColor={kleuren.grijsLicht}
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
            <Phone size={16} color={kleuren.rozeAccent} />
          ) : (
            <Stethoscope size={16} color={kleuren.paarsAccent} />
          )}
          <AppText variant="caption" color={alarm ? kleuren.rozeAccent : kleuren.paarsAccent}>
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
    </View>
  );
}

type KeuzeProps = {
  label: string;
  onPress: () => void;
  Icoon?: LucideIcon;
  disabled?: boolean;
  variant?: 'normaal' | 'stil';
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
    backgroundColor: kleuren.rozeAccent,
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
  keuzeIngedrukt: {
    backgroundColor: kleuren.lilaLicht,
  },
  keuzeTekst: {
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
