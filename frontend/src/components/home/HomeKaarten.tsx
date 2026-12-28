/** Kaarten onder de ring op Home (V02): kop met link, volgende taak, volgende afspraak en alarmsignalen. */
import { router } from 'expo-router';
import { ChevronRight, Phone, TriangleAlert } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';

import { kleuren, lettertypen, zwangerKleuren } from '@/constants/theme';
import { Tekst, useGroteTekst, Vinkje } from '@/components/ui';
import type { Afspraak } from '@/data/afspraken';
import type { Taak } from '@/data/taken';
import type { Taal } from '@/i18n';
import { korteMaand, vanIso } from '@/utils/datum';

/** Kop van een blok met rechts een link, bv. "Deze week" + "Alles". */
export function SectieKop({ titel, link, onLink }: { titel: string; link: string; onLink: () => void }) {
  return (
    <View style={styles.kop}>
      <Tekst style={styles.kopTitel} accessibilityRole="header">
        {titel}
      </Tekst>
      <Pressable onPress={onLink} accessibilityRole="link" accessibilityLabel={link} hitSlop={8} style={styles.kopLink}>
        <Tekst style={styles.kopLinkTekst}>{link}</Tekst>
      </Pressable>
    </View>
  );
}

/** Pijltje rechts. Bij heel grote tekst krijgt de tekst die plaats. */
function Pijl({ kleur }: { kleur: string }) {
  return useGroteTekst() ? null : <ChevronRight color={kleur} size={18} />;
}

/** Witte kaart met een vinkvakje: de volgende taak. Opent de taak (V04). */
export function TaakKaart({ taak }: { taak: Taak }) {
  const { t, i18n } = useTranslation();
  const taal = i18n.language as Taal;
  // "Medisch · tussen week 24 en 32", zoals in het prototype.
  const wanneer = taak.weekTot
    ? t('taak.tussenWeken', { van: taak.weekVan, tot: taak.weekTot })
    : t('taak.inWeek', { week: taak.weekVan });
  const uitleg = `${t(`tijdlijn.categorie.${taak.categorie}`)} · ${wanneer}`;

  return (
    <Pressable
      onPress={() => router.push({ pathname: '/taak/[id]', params: { id: taak.id } })}
      accessibilityRole="button"
      accessibilityLabel={`${taak.titel[taal]}. ${uitleg}`}
      style={({ pressed }) => [styles.taak, pressed && styles.ingedrukt]}>
      <Vinkje klaar={taak.klaar} grootte={26} />
      <View style={styles.tekstBlok}>
        <Tekst style={styles.taakTitel}>{taak.titel[taal]}</Tekst>
        <Tekst style={styles.taakUitleg}>{uitleg}</Tekst>
      </View>
      <Pijl kleur={kleuren.grijsLicht} />
    </Pressable>
  );
}

/** Paarse kaart met de datum links: de volgende afspraak. Opent de vragen voor die afspraak (V06). */
export function AfspraakKaart({ afspraak }: { afspraak: Afspraak }) {
  const { t, i18n } = useTranslation();
  const taal = i18n.language as Taal;
  const dag = vanIso(afspraak.datum).getDate();
  const maand = korteMaand(afspraak.datum, taal);
  const naam = afspraak.titel?.[taal] ?? t(`afspraak.standaardTitel.${afspraak.soort}`);
  const titel = `${naam} · ${afspraak.uur}`;
  // Nog geen vragen klaar? Dan tonen we waar de afspraak is.
  const vragen = afspraak.aantalVragen > 0 ? t('home.vragenKlaar', { count: afspraak.aantalVragen }) : (afspraak.waar ?? '');

  return (
    <Pressable
      onPress={() => router.push('/vragen')}
      accessibilityRole="button"
      accessibilityLabel={`${dag} ${maand}. ${titel}. ${vragen}`}
      style={({ pressed }) => [styles.afspraak, pressed && styles.ingedrukt]}>
      <View style={styles.datumBlok}>
        <Tekst style={styles.maand}>{maand}</Tekst>
        <Tekst style={styles.dag}>{dag}</Tekst>
      </View>
      <View style={styles.tekstBlok}>
        <Tekst style={styles.afspraakTitel}>{titel}</Tekst>
        {vragen ? <Tekst style={styles.afspraakVragen}>{vragen}</Tekst> : null}
      </View>
      <Pijl kleur={kleuren.kaart} />
    </Pressable>
  );
}

/** Oranje kaart: wanneer moet je meteen bellen. Opent V07; na de geboorte staan daar enkel 112 en haar contacten. */
export function AlarmKaart({ geboren }: { geboren: boolean }) {
  const { t } = useTranslation();
  const titel = t(geboren ? 'home.nood' : 'home.alarm');
  const uitleg = t(geboren ? 'home.noodUitleg' : 'home.alarmUitleg');
  const Icoon = geboren ? Phone : TriangleAlert;

  return (
    <Pressable
      onPress={() => router.push('/alarmsignalen')}
      accessibilityRole="button"
      accessibilityLabel={`${titel}. ${uitleg}`}
      style={({ pressed }) => [styles.alarm, pressed && styles.ingedrukt]}>
      <Icoon color={zwangerKleuren.alarmTekst} size={22} />
      <View style={styles.tekstBlok}>
        <Tekst style={styles.alarmTitel}>{titel}</Tekst>
        <Tekst style={styles.alarmUitleg}>{uitleg}</Tekst>
      </View>
      <Pijl kleur={zwangerKleuren.alarmTekst} />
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
    flexWrap: 'wrap',
    columnGap: 12,
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 8,
  },
  kopTitel: {
    flexShrink: 1,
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
