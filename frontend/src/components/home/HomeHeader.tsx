/** Bovenkant van Home (V02): logo, groet met voornaam, taalknop, meldingen en instellingen. */
import { router } from 'expo-router';
import { Bell, Globe, Settings } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Logo } from '@/components/Logo';
import { IcoonKnop } from '@/components/ui';
import { kleuren, lettertypen, zwangerKleuren } from '@/constants/theme';
import { talen, type Taal } from '@/i18n';
import { dagdeel } from '@/utils/zwangerschapsweek';

type HomeHeaderProps = {
  voornaam: string;
  nieuweMeldingen: boolean;
};

export function HomeHeader({ voornaam, nieuweMeldingen }: HomeHeaderProps) {
  const { t, i18n } = useTranslation();
  const taal = i18n.language as Taal;

  /** NL → FR → EN → NL. TODO functie 5: de keuze bewaren (nu weg na herladen). */
  function volgendeTaal() {
    const volgende = talen[(talen.indexOf(taal) + 1) % talen.length];
    i18n.changeLanguage(volgende);
  }

  return (
    <View style={styles.header}>
      <View style={styles.links}>
        <Logo size={44} />
        <View style={styles.groet}>
          <Text style={styles.groetTekst}>{t(`home.groet.${dagdeel()}`)}</Text>
          <Text style={styles.naam} numberOfLines={1}>
            {voornaam}
          </Text>
        </View>
      </View>

      <View style={styles.knoppen}>
        <Pressable
          onPress={volgendeTaal}
          accessibilityRole="button"
          accessibilityLabel={t('home.taalKnop', { taal: taal.toUpperCase() })}
          style={styles.taalKnop}>
          <Globe color={kleuren.paarsAccent} size={16} />
          <Text style={styles.taalTekst}>{taal.toUpperCase()}</Text>
        </Pressable>
        <IcoonKnop
          icoon={Bell}
          label={nieuweMeldingen ? t('home.meldingenNieuw') : t('home.meldingen')}
          stip={nieuweMeldingen}
          onPress={() => router.push('/meldingen')}
        />
        <IcoonKnop icoon={Settings} label={t('home.instellingen')} onPress={() => router.push('/instellingen')} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 22,
    paddingHorizontal: 20,
    paddingBottom: 8,
  },
  links: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  groet: {
    flex: 1,
    gap: 2,
  },
  groetTekst: {
    fontFamily: lettertypen.tekst,
    fontSize: 13,
    color: kleuren.tekstGrijs,
  },
  naam: {
    fontFamily: lettertypen.tekstExtraVet,
    fontSize: 22,
    letterSpacing: -0.3,
    color: kleuren.aubergine,
  },
  knoppen: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  taalKnop: {
    minWidth: 48,
    height: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingHorizontal: 10,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: zwangerKleuren.randLicht,
    backgroundColor: kleuren.kaart,
  },
  taalTekst: {
    fontFamily: lettertypen.tekstExtraVet,
    fontSize: 13,
    color: kleuren.paarsAccent,
  },
});
