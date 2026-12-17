/** Header met verticaal verloop, optionele terugknop, optionele voortgang (stap x van y), titel en ondertitel. */
import { LinearGradient } from 'expo-linear-gradient';
import { ChevronLeft } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { WelkomDoodles } from '@/components/WelkomDoodles';
import { afronding, headerVerloop, kleuren, knopHoogte, lettertypen } from '@/constants/theme';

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
};

const lichtLila = '#D9CFF0';

export function GradientHeader({ title, subtitle, onBack, backLabel, stap, totaal }: GradientHeaderProps) {
  const insets = useSafeAreaInsets();
  const { t } = useTranslation();
  const toonVoortgang = stap !== undefined && totaal !== undefined;

  return (
    <LinearGradient
      colors={headerVerloop.kleuren}
      locations={headerVerloop.posities}
      style={[styles.header, { paddingTop: insets.top + 18 }]}>
      {/* Doodles onderaan, achter de tekst. */}
      <View style={styles.doodles} pointerEvents="none">
        <WelkomDoodles opacity={0.16} />
      </View>

      {onBack ? (
        <Pressable
          onPress={onBack}
          accessibilityRole="button"
          accessibilityLabel={backLabel ?? t('algemeen.terug')}
          style={styles.terug}>
          <ChevronLeft color={kleuren.kaart} size={24} />
        </Pressable>
      ) : null}

      {toonVoortgang ? (
        <View style={styles.voortgang}>
          <View style={styles.balkjes} accessible={false} importantForAccessibility="no-hide-descendants">
            {Array.from({ length: totaal }, (_, i) => (
              <View key={i} style={[styles.balkje, i < stap && styles.balkjeGedaan]} />
            ))}
          </View>
          <Text style={styles.stapTekst}>{t('algemeen.stap', { stap, totaal })}</Text>
        </View>
      ) : null}

      <Text style={styles.titel} accessibilityRole="header">
        {title}
      </Text>
      {subtitle ? <Text style={styles.ondertitel}>{subtitle}</Text> : null}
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
    maxWidth: 140,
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
  titel: {
    fontFamily: lettertypen.tekstExtraVet,
    fontSize: 30,
    lineHeight: 36,
    color: kleuren.kaart,
  },
  ondertitel: {
    fontFamily: lettertypen.tekst,
    fontSize: 15,
    lineHeight: 21,
    color: lichtLila,
  },
});
