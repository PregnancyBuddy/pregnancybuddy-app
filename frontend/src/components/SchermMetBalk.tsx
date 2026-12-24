/** Scherm van de zwangere vrouw buiten de tabs, maar mét header, tabbalk en chatbotknop (zoals V10, V12 en V20). */
import { LinearGradient } from 'expo-linear-gradient';
import { router, type Href } from 'expo-router';
import { Settings } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { KeyboardAvoidingView, ScrollView, StyleSheet, View } from 'react-native';

import { ChatbotKnop } from '@/components/ChatbotKnop';
import { Balk } from '@/components/TabBalk';
import { GradientHeader, IcoonKnop } from '@/components/ui';
import { homeVerloop, kleuren } from '@/constants/theme';
import { useTerug } from '@/hooks/useTerug';

type SchermMetBalkProps = {
  titel: string;
  ondertitel?: string;
  /** Waarheen de terugknop gaat als er geen vorig scherm is. */
  terugNaar?: Href;
  /** Standaard het tandwiel naar Instellingen. */
  rechts?: ReactNode;
  /** Zonder tabbalk en chatbot, bv. voor een scherm met eigen knoppen onderaan. */
  zonderBalk?: boolean;
  /** Vast onderaan, onder de lijst. */
  onderaan?: ReactNode;
  children: ReactNode;
};

export function SchermMetBalk({ titel, ondertitel, terugNaar = '/home', rechts, zonderBalk = false, onderaan, children }: SchermMetBalkProps) {
  const { t } = useTranslation();
  const terug = useTerug(terugNaar);
  const instellingen = <IcoonKnop icoon={Settings} label={t('home.instellingen')} onPress={() => router.push('/instellingen')} />;

  return (
    <View style={styles.scherm}>
      <LinearGradient colors={homeVerloop.kleuren} locations={homeVerloop.posities} style={StyleSheet.absoluteFill} />
      <KeyboardAvoidingView style={styles.vul} behavior="padding">
        <ScrollView
          style={styles.vul}
          contentContainerStyle={styles.lijst}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag">
          {/* De header scrolt mee: zo blijft er met grote tekst genoeg plaats over. */}
          <GradientHeader compact title={titel} subtitle={ondertitel} onBack={terug} rechts={rechts ?? instellingen} />
          <View style={[styles.inhoud, !zonderBalk && styles.ruimteChatbot]}>{children}</View>
        </ScrollView>
        {onderaan}
      </KeyboardAvoidingView>
      {zonderBalk ? null : (
        <View>
          {/* Boven de balk, zoals op Home. */}
          <View style={styles.chatbot} pointerEvents="box-none">
            <ChatbotKnop />
          </View>
          <Balk onKies={(tab) => router.dismissTo(`/${tab}`)} />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  scherm: {
    flex: 1,
    backgroundColor: kleuren.kaart,
  },
  vul: {
    flex: 1,
  },
  lijst: {
    flexGrow: 1,
  },
  inhoud: {
    paddingTop: 4,
    paddingHorizontal: 20,
    paddingBottom: 24,
    gap: 14,
  },
  ruimteChatbot: {
    paddingBottom: 96,
  },
  chatbot: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: -96,
    height: 96,
  },
});
