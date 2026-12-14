/** Layout voor formulierschermen: header, lichtroze achtergrond, scrollbare inhoud en een BottomBar boven het toetsenbord. */
import { LinearGradient } from 'expo-linear-gradient';
import { StatusBar } from 'expo-status-bar';
import type { ReactNode, Ref } from 'react';
import { Keyboard, KeyboardAvoidingView, Pressable, ScrollView, StyleSheet, type ScrollViewInstance } from 'react-native';

import { formulierVerloop } from '@/constants/theme';

type FormulierSchermProps = {
  header: ReactNode;
  children: ReactNode;
  bottomBar: ReactNode;
  /** Om vanuit het scherm te scrollen, bv. naar een veld met een fout. */
  scrollRef?: Ref<ScrollViewInstance>;
};

export function FormulierScherm({ header, children, bottomBar, scrollRef }: FormulierSchermProps) {
  return (
    // Een tik op de achtergrond (of de header) sluit het toetsenbord.
    <Pressable style={styles.scherm} onPress={Keyboard.dismiss} accessible={false}>
      <StatusBar style="light" />
      <LinearGradient
        colors={formulierVerloop.kleuren}
        locations={formulierVerloop.posities}
        style={StyleSheet.absoluteFill}
      />
      {header}
      {/* "padding" op iOS én Android: Expo-apps zijn edge-to-edge, dus Android schuift zelf niets op. */}
      <KeyboardAvoidingView style={styles.scherm} behavior="padding">
        <ScrollView
          ref={scrollRef}
          contentContainerStyle={styles.inhoud}
          // "handled": een tik op een knop of veld werkt meteen; een tik ernaast sluit het toetsenbord.
          keyboardShouldPersistTaps="handled"
          // Bij scrollen sluit het toetsenbord.
          keyboardDismissMode="on-drag">
          {children}
        </ScrollView>
        {bottomBar}
      </KeyboardAvoidingView>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  scherm: {
    flex: 1,
  },
  inhoud: {
    padding: 24,
    gap: 16,
  },
});
