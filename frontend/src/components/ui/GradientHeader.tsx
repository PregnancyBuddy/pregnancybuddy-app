/** Header met verticaal verloop, optionele terugknop en knoppen rechts, voortgang (stap x van y), label, titel en ondertitel. */
import { LinearGradient } from 'expo-linear-gradient';
import { ChevronLeft, Clock } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { WelkomDoodles } from '@/components/WelkomDoodles';
import { afronding, headerVerloop, kleuren, knopHoogte, lettertypen } from '@/constants/theme';

import { Tekst } from './Tekst';

type GradientHeaderProps = {
  title: string;
  subtitle?: string;
  /** Geef een functie mee om een terugknop te tonen; gebruik useTerug() of een vaste bestemming (router.dismissTo). */
  onBack?: () => void;
  /** Toegankelijkheidslabel van de terugknop; standaard "Terug" in de gekozen taal. */
  backLabel?: string;
  /** Voortgang: toon "Stap {stap} van {totaal}" met balkjes. */
  stap?: number;
  totaal?: number;
  /** Eigen tekst naast de balkjes, bv. "Vraag 1 van 4" (standaard "Stap 1 van 3"). */
  stapTekst?: string;
  /** Klein label boven de titel met een klokje, bv. "4 korte vragen · ± 1 minuut". */
  label?: string;
  /** Knoppen rechtsboven, bv. instellingen (V03). */
  rechts?: ReactNode;
  /** Kleinere header voor de schermen van de zwangere vrouw (titel 28, minder ruimte onderaan). */
  compact?: boolean;
};

const lichtLila = '#D9CFF0';

export function GradientHeader({
  title,
  subtitle,
  onBack,
  backLabel,
  stap,
  totaal,
  stapTekst,
  label,
  rechts,
  compact = false,
}: GradientHeaderProps) {
  const insets = useSafeAreaInsets();
  const { t } = useTranslation();
  const toonVoortgang = stap !== undefined && totaal !== undefined;

  return (
    <LinearGradient
      colors={headerVerloop.kleuren}
      locations={headerVerloop.posities}
      style={[styles.header, compact && styles.headerCompact, { paddingTop: insets.top + 18 }]}>
      {/* Doodles onderaan, achter de tekst. */}
      <View style={styles.doodles} pointerEvents="none">
        <WelkomDoodles opacity={0.16} />
      </View>

      {onBack || rechts ? (
        <View style={styles.bovenRij}>
          {onBack ? (
            <Pressable
              onPress={onBack}
              accessibilityRole="button"
              accessibilityLabel={backLabel ?? t('algemeen.terug')}
              style={styles.terug}>
              <ChevronLeft color={kleuren.kaart} size={24} />
            </Pressable>
          ) : null}
          <View style={styles.vuller} />
          {rechts}
        </View>
      ) : null}

      {toonVoortgang ? (
        <View style={styles.voortgang}>
          <View
            style={[styles.balkjes, { maxWidth: totaal > 3 ? 160 : 140 }]}
            accessible={false}
            importantForAccessibility="no-hide-descendants">
            {Array.from({ length: totaal }, (_, i) => (
              <View key={i} style={[styles.balkje, i < stap && styles.balkjeGedaan]} />
            ))}
          </View>
          <Tekst style={styles.stapTekst}>{stapTekst ?? t('algemeen.stap', { stap, totaal })}</Tekst>
        </View>
      ) : null}

      {label ? (
        <View style={styles.label}>
          <Clock color={kleuren.kaart} size={14} strokeWidth={2.2} />
          <Tekst style={styles.labelTekst}>{label}</Tekst>
        </View>
      ) : null}

      <Tekst
        style={[styles.titel, compact && styles.titelCompact]}
        accessibilityRole="header"
        // De titel is al groot: zo breekt een lang woord als "Zwangerschap" niet midden in.
        maxFontSizeMultiplier={1.3}>
        {title}
      </Tekst>
      {subtitle ? <Tekst style={[styles.ondertitel, compact && styles.ondertitelCompact]}>{subtitle}</Tekst> : null}
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  header: {
    paddingHorizontal: 24,
    paddingBottom: 52,
    gap: 12,
    overflow: 'hidden',
  },
  headerCompact: {
    paddingHorizontal: 20,
    paddingBottom: 40,
    gap: 8,
  },
  bovenRij: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    minHeight: knopHoogte,
  },
  vuller: {
    flex: 1,
  },
  doodles: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
  },
  terug: {
    width: knopHoogte,
    height: knopHoogte,
    borderRadius: afronding.pil,
    backgroundColor: 'rgba(255,255,255,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  voortgang: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  balkjes: {
    flex: 1,
    flexDirection: 'row',
    gap: 6,
  },
  balkje: {
    flex: 1,
    height: 4,
    borderRadius: 2,
    backgroundColor: 'rgba(255,255,255,0.18)',
  },
  balkjeGedaan: {
    backgroundColor: '#F6A3C6',
  },
  stapTekst: {
    fontFamily: lettertypen.tekstVet,
    fontSize: 13,
    color: lichtLila,
  },
  label: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.14)',
  },
  labelTekst: {
    fontFamily: lettertypen.tekstVet,
    fontSize: 12,
    color: kleuren.kaart,
  },
  titel: {
    fontFamily: lettertypen.tekstExtraVet,
    fontSize: 30,
    lineHeight: 36,
    color: kleuren.kaart,
  },
  titelCompact: {
    fontSize: 28,
    lineHeight: 32,
  },
  ondertitelCompact: {
    fontSize: 14,
    lineHeight: 20,
  },
  ondertitel: {
    fontFamily: lettertypen.tekst,
    fontSize: 15,
    lineHeight: 21,
    color: lichtLila,
  },
});
