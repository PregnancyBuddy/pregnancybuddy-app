/** Zwevende roze knop rechtsonder (V02) die de chatbot van Marwan opent: (zwanger)/vraag. */
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { Bot } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';

import { kleuren, knopVerloop, zwangerKleuren } from '@/constants/theme';

/** Zet deze knop als laatste in een scherm dat zelf `flex: 1` heeft (zie Home en Tijdlijn). */
export function ChatbotKnop() {
  const { t } = useTranslation();

  return (
    <Pressable
      onPress={() => router.navigate('/vraag')}
      accessibilityRole="button"
      accessibilityLabel={t('home.chatbot')}
      style={({ pressed }) => [styles.knop, pressed && styles.ingedrukt]}>
      <LinearGradient colors={knopVerloop.kleuren} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.cirkel}>
        <Bot color={kleuren.kaart} size={30} />
      </LinearGradient>
      {/* Groen bolletje: de chatbot is beschikbaar. Enkel decoratie. */}
      <View style={styles.bolletje} accessible={false} importantForAccessibility="no" />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  knop: {
    position: 'absolute',
    right: 18,
    bottom: 18,
    width: 60,
    height: 60,
    borderRadius: 30,
    shadowColor: kleuren.paarsAccent,
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.35,
    shadowRadius: 12,
    elevation: 8,
  },
  ingedrukt: {
    opacity: 0.85,
  },
  cirkel: {
    flex: 1,
    borderRadius: 30,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bolletje: {
    position: 'absolute',
    top: 2,
    right: 2,
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: zwangerKleuren.groenblauw,
    borderWidth: 3,
    borderColor: kleuren.kaart,
  },
});
