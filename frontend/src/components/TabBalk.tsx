/** Onderste navigatie van de zwangere vrouw (zoals in V02): Buddy, Home (verhoogde ronde knop) en Tijdlijn. */
import { LinearGradient } from 'expo-linear-gradient';
import type { BottomTabBarProps } from 'expo-router/js-tabs';
import { Heart, House, List, type LucideIcon } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { kleuren, knopVerloop, lettertypen, zwangerKleuren } from '@/constants/theme';

/** De drie tabs, in volgorde. "hulp" is de route van de Buddy-tab (ook de buddy-knop in de chatbot gaat daarheen). */
type TabNaam = 'hulp' | 'home' | 'tijdlijn';
const TABS: { route: TabNaam; label: 'buddy' | 'home' | 'tijdlijn'; icoon: LucideIcon }[] = [
  { route: 'hulp', label: 'buddy', icoon: Heart },
  { route: 'home', label: 'home', icoon: House },
  { route: 'tijdlijn', label: 'tijdlijn', icoon: List },
];

/** De labels groeien maar een beetje mee met grote systeemtekst: anders past "Chronologie" niet in zijn tab. */
const MAX_TEKST = 1.3;

type BalkProps = {
  /** Welke tab gekozen is; geen bij een scherm buiten de tabs. */
  actief?: string;
  onKies: (route: TabNaam) => void;
  achtergrond?: string;
};

/** De tabbalk van Expo Router: geeft een tik door aan de navigatie. */
export function TabBalk({ state, emitter, navigateToTab }: BottomTabBarProps) {
  const actief = state.routes[state.index]?.name;

  // Zoals de standaard tabbalk: eerst het tabPress-event, dan naar de tab.
  function kies(naam: TabNaam) {
    const route = state.routes.find((r) => r.name === naam);
    if (!route) return;
    const event = emitter.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
    if (actief !== naam && !event.defaultPrevented) navigateToTab(route.key);
  }

  return <Balk actief={actief} onKies={kies} />;
}

/** Hoe de balk eruitziet. Ook onder schermen buiten de tabs, zoals Hulp vragen (zie SchermMetBalk). */
export function Balk({ actief, onKies, achtergrond = kleuren.kaart }: BalkProps) {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();

  return (
    // De balk staat onder het scherm (niet erover), zodat hij niets bedekt, ook niet het invoerveld van de chatbot.
    <View
      style={[
        styles.wrapper,
        { paddingBottom: Math.max(14, insets.bottom), backgroundColor: achtergrond },
      ]}>
      <View style={styles.balk} accessibilityRole="tablist">
        {TABS.map((tab) => {
          const gekozen = actief === tab.route;
          const label = t(`home.tabs.${tab.label}`);
          const Icoon = tab.icoon;

          const kies = () => onKies(tab.route);

          if (tab.route === 'home') {
            return (
              <Pressable
                key={tab.route}
                onPress={kies}
                accessibilityRole="tab"
                accessibilityState={{ selected: gekozen }}
                accessibilityLabel={label}
                style={styles.homeTab}>
                {/* De lila ring rond de knop staat er enkel als Home gekozen is (V02); anders is hij doorzichtig (V03). */}
                <View style={[styles.homeRing, !gekozen && styles.homeRingUit]}>
                  <View style={styles.homeRand}>
                    <LinearGradient colors={knopVerloop.kleuren} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.homeKnop}>
                      <Icoon color={kleuren.kaart} size={28} strokeWidth={2.2} />
                    </LinearGradient>
                  </View>
                </View>
                <Text style={[styles.label, gekozen && styles.labelGekozen]} maxFontSizeMultiplier={MAX_TEKST}>
                  {label}
                </Text>
              </Pressable>
            );
          }

          return (
            <Pressable
              key={tab.route}
              onPress={kies}
              accessibilityRole="tab"
              accessibilityState={{ selected: gekozen }}
              accessibilityLabel={label}
              style={styles.tab}>
              <View style={[styles.icoonPil, gekozen && styles.icoonPilGekozen]}>
                <Icoon color={gekozen ? kleuren.paarsAccent : kleuren.tekstGrijs} size={21} />
              </View>
              <Text style={[styles.label, gekozen && styles.labelGekozen]} maxFontSizeMultiplier={MAX_TEKST}>
                {label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    paddingHorizontal: 14,
    paddingTop: 4,
  },
  balk: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    paddingVertical: 8,
    paddingHorizontal: 6,
    borderRadius: 26,
    backgroundColor: kleuren.kaart,
    shadowColor: kleuren.aubergine,
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.12,
    shadowRadius: 15,
    elevation: 10,
  },
  tab: {
    flex: 1,
    minHeight: 44,
    alignItems: 'center',
    gap: 3,
    paddingVertical: 4,
  },
  icoonPil: {
    width: 52,
    height: 32,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  icoonPilGekozen: {
    backgroundColor: kleuren.lilaLicht,
  },
  label: {
    fontFamily: lettertypen.tekstHalfvet,
    fontSize: 11,
    color: kleuren.tekstGrijs,
  },
  labelGekozen: {
    fontFamily: lettertypen.tekstExtraVet,
    color: kleuren.paarsAccent,
  },
  // Home: een ronde knop die boven de balk uitsteekt (68 px, witte rand en een lila ring).
  homeTab: {
    flex: 1,
    alignItems: 'center',
    gap: 4,
    marginTop: -34,
  },
  homeRing: {
    padding: 4,
    borderRadius: 999,
    backgroundColor: zwangerKleuren.randLicht,
    shadowColor: kleuren.paarsAccent,
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.35,
    shadowRadius: 11,
    elevation: 8,
  },
  homeRand: {
    padding: 5,
    borderRadius: 999,
    backgroundColor: kleuren.kaart,
  },
  homeRingUit: {
    backgroundColor: 'transparent',
  },
  homeKnop: {
    width: 58,
    height: 58,
    borderRadius: 29,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
