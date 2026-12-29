/** Onderste navigatie voor de buddy-tabs. */
import type { BottomTabBarProps } from 'expo-router/js-tabs';
import { Heart, List, UserRound, type LucideIcon } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { kleuren, lettertypen } from '@/constants/theme';

const TABS: { route: string; label: 'aanvragen' | 'mijnHulp' | 'profiel'; icoon: LucideIcon }[] = [
  { route: 'aanvragen', label: 'aanvragen', icoon: List },
  { route: 'hulp', label: 'mijnHulp', icoon: Heart },
  { route: 'profiel', label: 'profiel', icoon: UserRound },
];

export function BuddyTabBalk({ state, emitter, navigateToTab }: BottomTabBarProps) {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const actief = state.routes[state.index]?.name;

  return (
    <View style={[styles.wrapper, { paddingBottom: Math.max(12, insets.bottom), backgroundColor: kleuren.kaart }]}>
      <View style={styles.balk} accessibilityRole="tablist">
        {TABS.map((tab) => {
          const route = state.routes.find((item) => item.name === tab.route);
          if (!route) return null;
          const gekozen = actief === tab.route;
          const routeKey = route.key;
          const label = t(`buddySchermen.tabs.${tab.label}`);
          const Icoon = tab.icoon;

          function kies() {
            const event = emitter.emit({ type: 'tabPress', target: routeKey, canPreventDefault: true });
            if (!gekozen && !event.defaultPrevented) navigateToTab(routeKey);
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
                <Icoon color={gekozen ? kleuren.paarsAccent : kleuren.tekstGrijs} size={22} />
              </View>
              <Text style={[styles.label, gekozen && styles.labelGekozen]}>{label}</Text>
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
    minHeight: 72,
    flexDirection: 'row',
    alignItems: 'center',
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
    minHeight: 54,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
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
    fontSize: 12,
    color: kleuren.tekstGrijs,
  },
  labelGekozen: {
    fontFamily: lettertypen.tekstExtraVet,
    color: kleuren.paarsAccent,
  },
});