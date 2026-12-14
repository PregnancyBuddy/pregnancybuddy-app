/** Layout voor formulierschermen: header, lichtroze achtergrond, scrollbare inhoud en een BottomBar boven het toetsenbord. */
import { LinearGradient } from 'expo-linear-gradient';
import { StatusBar } from 'expo-status-bar';
import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';

import { formulierVerloop } from '@/constants/theme';

type FormulierSchermProps = {
  header: ReactNode;
  children: ReactNode;
  bottomBar: ReactNode;
};

export function FormulierScherm({ header, children, bottomBar }: FormulierSchermProps) {
  return (
    <View style={styles.scherm}>
      <StatusBar style="light" />
      <LinearGradient
        colors={formulierVerloop.kleuren}
        locations={formulierVerloop.posities}
        style={StyleSheet.absoluteFill}
      />
      {header}
      {/* Schuift de inhoud en de BottomBar omhoog als het toetsenbord opent. */}
      <KeyboardAvoidingView style={styles.scherm} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.inhoud} keyboardShouldPersistTaps="handled">
          {children}
        </ScrollView>
        {bottomBar}
      </KeyboardAvoidingView>
    </View>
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
