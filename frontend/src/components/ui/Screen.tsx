/** Basis van elk scherm: veilige zone (notch), achtergrondkleur en een scrollbare inhoud. */
import type { ReactNode } from 'react';
import { ScrollView, StyleSheet } from 'react-native';
import { SafeAreaView, type Edge } from 'react-native-safe-area-context';

import { afstanden, kleuren } from '@/constants/theme';

type ScreenProps = {
  children: ReactNode;
  /** Bovenaan een GradientHeader? Die vult zelf de bovenkant, dan laten we de top weg. */
  header?: ReactNode;
};

export function Screen({ children, header }: ScreenProps) {
  const edges: Edge[] = header ? ['bottom', 'left', 'right'] : ['top', 'bottom', 'left', 'right'];

  return (
    <SafeAreaView style={styles.scherm} edges={edges}>
      {header}
      <ScrollView contentContainerStyle={styles.inhoud} keyboardShouldPersistTaps="handled">
        {children}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  scherm: {
    flex: 1,
    backgroundColor: kleuren.achtergrond,
  },
  inhoud: {
    flexGrow: 1,
    padding: afstanden.lg,
    gap: afstanden.lg,
  },
});
