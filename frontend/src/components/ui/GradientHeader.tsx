/** Header met verloop (aubergine → paars → roze), titel, optionele ondertitel en optionele terugknop. */
import { LinearGradient } from 'expo-linear-gradient';
import { ChevronLeft } from 'lucide-react-native';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { afronding, afstanden, headerVerloop, kleuren, knopHoogte } from '@/constants/theme';

import { AppText } from './AppText';

type GradientHeaderProps = {
  title: string;
  subtitle?: string;
  /** Geef een functie mee om een terugknop te tonen, bv. () => router.back(). */
  onBack?: () => void;
  /** Toegankelijkheidslabel van de terugknop (vertaald door het scherm). */
  backLabel?: string;
};

export function GradientHeader({ title, subtitle, onBack, backLabel = 'Terug' }: GradientHeaderProps) {
  const insets = useSafeAreaInsets();

  return (
    <LinearGradient
      colors={headerVerloop}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={[styles.header, { paddingTop: insets.top + afstanden.lg }]}>
      {onBack ? (
        <Pressable
          onPress={onBack}
          accessibilityRole="button"
          accessibilityLabel={backLabel}
          hitSlop={8}
          style={styles.terug}>
          <ChevronLeft color={kleuren.kaart} size={26} />
        </Pressable>
      ) : null}
      <View>
        <AppText variant="title" color={kleuren.kaart}>
          {title}
        </AppText>
        {subtitle ? <AppText color={kleuren.lilaLicht}>{subtitle}</AppText> : null}
      </View>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  header: {
    paddingHorizontal: afstanden.lg,
    paddingBottom: afstanden.xl,
    gap: afstanden.sm,
    borderBottomLeftRadius: afronding.kaart,
    borderBottomRightRadius: afronding.kaart,
  },
  terug: {
    width: knopHoogte,
    height: knopHoogte,
    marginLeft: -afstanden.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
