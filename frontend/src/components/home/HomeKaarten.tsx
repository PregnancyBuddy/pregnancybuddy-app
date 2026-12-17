/** Kaarten onder de ring op Home (V02): kop met link, volgende taak, volgende afspraak en alarmsignalen. */
import { router } from 'expo-router';
import { ChevronRight, TriangleAlert } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { kleuren, lettertypen, zwangerKleuren } from '@/constants/theme';
import type { HomeAfspraak, HomeTaak } from '@/data/home';
import type { Taal } from '@/i18n';
import { korteMaand, vanIso } from '@/utils/datum';

/** Kop van een blok met rechts een link, bv. "Deze week" + "Alles". */
export function SectieKop({ titel, link, onLink }: { titel: string; link: string; onLink: () => void }) {
  return (
    <View style={styles.kop}>
      <Text style={styles.kopTitel} accessibilityRole="header">
        {titel}
      </Text>
      <Pressable onPress={onLink} accessibilityRole="link" accessibilityLabel={link} hitSlop={8} style={styles.kopLink}>
        <Text style={styles.kopLinkTekst}>{link}</Text>
      </Pressable>
    </View>
  );
}

/** Witte kaart met een leeg vinkvakje: de volgende taak. Opent voorlopig de tijdlijn (V04 komt in functie 3). */
export function TaakKaart({ taak }: { taak: HomeTaak }) {
  const { i18n } = useTranslation();
  const taal = i18n.language as Taal;

  return (
    <Pressable
      onPress={() => router.navigate('/tijdlijn')}
      accessibilityRole="button"
      accessibilityLabel={`${taak.titel[taal]}. ${taak.uitleg[taal]}`}
      style={({ pressed }) => [styles.taak, pressed && styles.ingedrukt]}>
      <View style={styles.vinkvak} />
      <View style={styles.tekstBlok}>
        <Text style={styles.taakTitel}>{taak.titel[taal]}</Text>
        <Text style={styles.taakUitleg}>{taak.uitleg[taal]}</Text>
      </View>
      <ChevronRight color={kleuren.grijsLicht} size={18} />
    </Pressable>
  );
}

/** Paarse kaart met de datum links: de volgende afspraak. */
export function AfspraakKaart({ afspraak }: { afspraak: HomeAfspraak }) {
  const { t, i18n } = useTranslation();
  const taal = i18n.language as Taal;
  const dag = vanIso(afspraak.datum).getDate();
  const maand = korteMaand(afspraak.datum, taal);
  const titel = `${afspraak.titel[taal]} · ${afspraak.uur}`;
  const vragen = t('home.vragenKlaar', { count: afspraak.aantalVragen });

  return (
    <Pressable
      onPress={() => router.push('/afspraken')}
      accessibilityRole="button"
      accessibilityLabel={`${dag} ${maand}. ${titel}. ${vragen}`}
      style={({ pressed }) => [styles.afspraak, pressed && styles.ingedrukt]}>
      <View style={styles.datumBlok}>
        <Text style={styles.maand}>{maand}</Text>
        <Text style={styles.dag}>{dag}</Text>
      </View>
      <View style={styles.tekstBlok}>
        <Text style={styles.afspraakTitel}>{titel}</Text>
        <Text style={styles.afspraakVragen}>{vragen}</Text>
      </View>
      <ChevronRight color={kleuren.kaart} size={18} />
    </Pressable>
  );
}

/** Oranje kaart: wanneer moet je meteen bellen (V07 komt in functie 3). */
export function AlarmKaart() {
  const { t } = useTranslation();

  return (
    <Pressable
      onPress={() => router.push('/alarmsignalen')}
      accessibilityRole="button"
      accessibilityLabel={`${t('home.alarm')}. ${t('home.alarmUitleg')}`}
      style={({ pressed }) => [styles.alarm, pressed && styles.ingedrukt]}>
      <TriangleAlert color={zwangerKleuren.alarmTekst} size={22} />
      <View style={styles.tekstBlok}>
        <Text style={styles.alarmTitel}>{t('home.alarm')}</Text>
        <Text style={styles.alarmUitleg}>{t('home.alarmUitleg')}</Text>
      </View>
      <ChevronRight color={zwangerKleuren.alarmTekst} size={18} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  ingedrukt: {
    opacity: 0.85,
  },
  tekstBlok: {
    flex: 1,
    gap: 3,
  },
  kop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 8,
  },
  kopTitel: {
    fontFamily: lettertypen.tekstVet,
    fontSize: 17,
    color: kleuren.aubergine,
  },
  kopLink: {
    minHeight: 44,
    justifyContent: 'center',
  },
  kopLinkTekst: {
    fontFamily: lettertypen.tekstVet,
    fontSize: 14,
    color: kleuren.paarsAccent,
  },
  taak: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 15,
    paddingHorizontal: 16,
    borderRadius: 20,
    backgroundColor: kleuren.kaart,
  },
  vinkvak: {
    width: 26,
    height: 26,
    borderRadius: 9,
    borderWidth: 2,
    borderColor: kleuren.grijsLicht,
  },
  taakTitel: {
    fontFamily: lettertypen.tekstVet,
    fontSize: 15,
    color: kleuren.aubergine,
  },
  taakUitleg: {
    fontFamily: lettertypen.tekst,
    fontSize: 13,
    color: kleuren.tekstGrijs,
  },
  afspraak: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    padding: 16,
    borderRadius: 22,
    backgroundColor: kleuren.paarsAccent,
  },
  datumBlok: {
    width: 48,
    height: 48,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.14)',
  },
  maand: {
    fontFamily: lettertypen.tekstHalfvet,
    fontSize: 11,
    color: kleuren.kaart,
  },
  dag: {
    fontFamily: lettertypen.tekstExtraVet,
    fontSize: 18,
    lineHeight: 20,
    color: kleuren.kaart,
  },
  afspraakTitel: {
    fontFamily: lettertypen.tekstVet,
    fontSize: 15,
    color: kleuren.kaart,
  },
  afspraakVragen: {
    fontFamily: lettertypen.tekst,
    fontSize: 13,
    color: 'rgba(255,255,255,0.85)',
  },
  alarm: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: zwangerKleuren.alarmRand,
    backgroundColor: zwangerKleuren.alarmAchtergrond,
  },
  alarmTitel: {
    fontFamily: lettertypen.tekstVet,
    fontSize: 15,
    color: zwangerKleuren.alarmTekst,
  },
  alarmUitleg: {
    fontFamily: lettertypen.tekst,
    fontSize: 13,
    color: zwangerKleuren.alarmUitleg,
  },
});
