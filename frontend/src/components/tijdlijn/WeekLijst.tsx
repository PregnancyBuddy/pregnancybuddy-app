/** Tijdlijn per week (V03): tabs per trimester en de taken per week, met een lijn en bolletjes links. */
import { router } from 'expo-router';
import { ChevronRight } from 'lucide-react-native';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';

import { Tekst, useGroteTekst, Vinkje } from '@/components/ui';
import { kleuren, lettertypen, tijdlijnKleuren, zwangerKleuren } from '@/constants/theme';
import type { Taak } from '@/data/taken';
import type { Taal } from '@/i18n';
import { groepeerPerWeek, type WeekGroep } from '@/utils/tijdlijn';

type WeekLijstProps = {
  taken: Taak[];
  huidigeWeek: number;
  huidigTrimester: 1 | 2 | 3;
  /** Waar de groep van deze week staat (y binnen de lijst), om ernaartoe te scrollen. */
  onNuPositie: (y: number) => void;
};

export function WeekLijst({ taken, huidigeWeek, huidigTrimester, onNuPositie }: WeekLijstProps) {
  const { t } = useTranslation();
  // De tijdlijn opent op het trimester van nu.
  const [trimester, setTrimester] = useState<1 | 2 | 3>(huidigTrimester);
  const groepen = groepeerPerWeek(taken, huidigeWeek).filter((g) => g.trimester === trimester);

  return (
    <View style={styles.lijst}>
      <View style={styles.tabs} accessibilityRole="tablist">
        {([1, 2, 3] as const).map((nr) => {
          const gekozen = trimester === nr;
          return (
            <Pressable
              key={nr}
              onPress={() => setTrimester(nr)}
              accessibilityRole="tab"
              accessibilityState={{ selected: gekozen }}
              style={[styles.tab, gekozen && styles.tabGekozen]}>
              <Tekst style={[styles.tabTekst, gekozen && styles.tabTekstGekozen]}>{t(`tijdlijn.trimester.t${nr}`)}</Tekst>
            </Pressable>
          );
        })}
      </View>

      {groepen.map((groep, i) => (
        <View key={groep.weekVan} onLayout={groep.nu ? (e) => onNuPositie(e.nativeEvent.layout.y) : undefined}>
          <Groep groep={groep} laatste={i === groepen.length - 1} />
        </View>
      ))}
    </View>
  );
}

/** Eén week: bolletje en lijn links, de weeklabel en de taken rechts. */
function Groep({ groep, laatste }: { groep: WeekGroep; laatste: boolean }) {
  const { t } = useTranslation();
  const week = groep.weekTot
    ? t('tijdlijn.weekVanTot', { van: groep.weekVan, tot: groep.weekTot })
    : t('tijdlijn.week', { week: groep.weekVan });

  return (
    <View style={styles.groep}>
      {/* Versiering: de verticale lijn en het bolletje. */}
      <View style={styles.links} accessible={false} importantForAccessibility="no-hide-descendants">
        {!laatste ? <View style={styles.lijn} /> : null}
        <View style={groep.nu ? styles.bolNu : styles.bol} />
      </View>

      <View style={styles.rechts}>
        <Tekst style={styles.weekLabel} accessibilityRole="header">
          {week.toUpperCase()}
          {groep.nu ? <Tekst style={styles.nu}>{` · ${t('tijdlijn.nu').toUpperCase()}`}</Tekst> : null}
        </Tekst>
        {groep.taken.length === 0 ? <Tekst style={styles.leeg}>{t('tijdlijn.geenTaken')}</Tekst> : null}
        {groep.taken.map((taak) => (
          <TaakRij key={taak.id} taak={taak} />
        ))}
      </View>
    </View>
  );
}

/** Witte kaart van een taak; een tik opent de taak (V04). */
function TaakRij({ taak }: { taak: Taak }) {
  const { t, i18n } = useTranslation();
  const groot = useGroteTekst();
  const titel = taak.titel[i18n.language as Taal];
  const categorie = t(`tijdlijn.categorie.${taak.categorie}`);

  return (
    <Pressable
      onPress={() => router.push({ pathname: '/taak/[id]', params: { id: taak.id } })}
      accessibilityRole="button"
      accessibilityLabel={`${titel}. ${categorie}`}
      accessibilityState={{ checked: taak.klaar }}
      style={({ pressed }) => [styles.taak, pressed && styles.ingedrukt]}>
      <Vinkje klaar={taak.klaar} />
      <View style={styles.taakTekst}>
        <Tekst style={[styles.taakTitel, taak.klaar && styles.taakTitelKlaar]}>{titel}</Tekst>
        <Tekst style={styles.categorie}>{categorie}</Tekst>
      </View>
      {groot ? null : <ChevronRight color={kleuren.grijsLicht} size={18} />}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  lijst: {
    gap: 14,
  },
  // Naast elkaar; past een tekst niet, dan gaat de tab naar de volgende regel.
  tabs: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  tab: {
    flexGrow: 1,
    minWidth: '30%',
    maxWidth: '100%',
    minHeight: 44,
    paddingVertical: 6,
    paddingHorizontal: 6,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabGekozen: {
    backgroundColor: kleuren.kaart,
  },
  tabTekst: {
    fontFamily: lettertypen.tekstVet,
    fontSize: 13,
    color: kleuren.tekstGrijs,
    textAlign: 'center',
  },
  tabTekstGekozen: {
    color: kleuren.aubergine,
  },
  groep: {
    flexDirection: 'row',
    gap: 12,
  },
  links: {
    width: 22,
    alignItems: 'center',
    paddingTop: 2,
  },
  lijn: {
    position: 'absolute',
    top: 8,
    bottom: -22,
    width: 2,
    backgroundColor: zwangerKleuren.randLicht,
  },
  bol: {
    width: 12,
    height: 12,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: kleuren.grijsLicht,
    backgroundColor: kleuren.kaart,
  },
  // Groenblauw bolletje met een lichte halo voor de huidige week.
  bolNu: {
    width: 22,
    height: 22,
    marginTop: -4,
    borderRadius: 11,
    borderWidth: 4,
    borderColor: zwangerKleuren.groenblauwHalo,
    backgroundColor: zwangerKleuren.groenblauw,
  },
  rechts: {
    flex: 1,
    gap: 8,
  },
  weekLabel: {
    fontFamily: lettertypen.tekstVet,
    fontSize: 13,
    letterSpacing: 0.6,
    color: kleuren.tekstGrijs,
  },
  nu: {
    color: zwangerKleuren.groenblauwTekst,
  },
  leeg: {
    fontFamily: lettertypen.tekst,
    fontSize: 13,
    color: kleuren.tekstGrijs,
  },
  taak: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    minHeight: 44,
    paddingVertical: 12,
    paddingHorizontal: 12,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: zwangerKleuren.randLicht,
    backgroundColor: kleuren.kaart,
  },
  ingedrukt: {
    opacity: 0.85,
  },
  taakTekst: {
    flex: 1,
    gap: 2,
  },
  taakTitel: {
    fontFamily: lettertypen.tekstHalfvet,
    fontSize: 15,
    color: kleuren.aubergine,
  },
  taakTitelKlaar: {
    color: tijdlijnKleuren.tekstKlaar,
    textDecorationLine: 'line-through',
  },
  categorie: {
    fontFamily: lettertypen.tekst,
    fontSize: 12,
    color: kleuren.tekstGrijs,
  },
});
