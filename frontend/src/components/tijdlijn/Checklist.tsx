/** Tijdlijn als checklist (V05): voortgang, filters per soort, afvinken, verborgen taken terugzetten en een eigen taak. */
import { router } from 'expo-router';
import { Plus, TriangleAlert } from 'lucide-react-native';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { Bevestiging, Button, Keuzechip, Melding, Tekst, TextField, Vinkje } from '@/components/ui';
import { kleuren, lettertypen, tijdlijnKleuren, zwangerKleuren } from '@/constants/theme';
import { CATEGORIEEN, type Categorie, type Taak } from '@/data/taken';
import { useTijdlijn } from '@/hooks/useTijdlijn';
import type { Taal } from '@/i18n';

type ChecklistProps = {
  huidigeWeek: number;
  /** Hoe het maken van de PDF (knop in de header) afliep. */
  pdf: 'klaar' | 'fout' | null;
};

export function Checklist({ huidigeWeek, pdf }: ChecklistProps) {
  const { t } = useTranslation();
  const { taken, voegTaakToe } = useTijdlijn();
  const [filter, setFilter] = useState<Categorie | 'alles'>('alles');
  const [eigenOpen, setEigenOpen] = useState(false);
  const [eigenTitel, setEigenTitel] = useState('');
  const [toegevoegd, setToegevoegd] = useState(false);

  // De teller telt de taken die niet verborgen zijn.
  const zichtbaar = taken.filter((taak) => !taak.verborgen);
  const aantalKlaar = zichtbaar.filter((taak) => taak.klaar).length;
  const getoond = [...taken]
    .filter((taak) => filter === 'alles' || taak.categorie === filter)
    .sort((a, b) => a.weekVan - b.weekVan);

  function voegToe() {
    const titel = eigenTitel.trim();
    if (!titel) return;
    voegTaakToe(titel, huidigeWeek);
    setEigenTitel('');
    setToegevoegd(true);
  }

  return (
    <View style={styles.lijst}>
      <View style={styles.voortgang}>
        <Tekst style={styles.teller}>{t('tijdlijn.klaarTeller', { klaar: aantalKlaar, totaal: zichtbaar.length })}</Tekst>
        {pdf === 'klaar' ? <Bevestiging tekst={t('tijdlijn.pdfKlaar')} /> : null}
        {pdf === 'fout' ? (
          <Melding soort="alarm" icoon={TriangleAlert} voorlezen>
            {t('tijdlijn.pdfFout')}
          </Melding>
        ) : null}
        <View
          style={styles.balk}
          accessibilityRole="progressbar"
          accessibilityValue={{ min: 0, max: zichtbaar.length, now: aantalKlaar }}>
          <View style={[styles.vulling, { width: `${zichtbaar.length ? (aantalKlaar / zichtbaar.length) * 100 : 0}%` }]} />
        </View>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.filters}
        accessibilityLabel={t('tijdlijn.filter')}>
        {(['alles', ...CATEGORIEEN] as const).map((c) => (
          <Keuzechip
            key={c}
            label={c === 'alles' ? t('tijdlijn.alles') : t(`tijdlijn.categorie.${c}`)}
            gekozen={filter === c}
            onPress={() => setFilter(c)}
          />
        ))}
      </ScrollView>

      {getoond.map((taak) => (
        <ChecklistRij key={taak.id} taak={taak} />
      ))}

      {eigenOpen ? (
        <View style={styles.eigen}>
          <TextField
            label={t('tijdlijn.eigenTaak')}
            value={eigenTitel}
            onChangeText={(tekst) => {
              setEigenTitel(tekst);
              setToegevoegd(false);
            }}
            placeholder={t('tijdlijn.eigenVoorbeeld')}
            hint={t('tijdlijn.eigenHulp')}
            returnKeyType="done"
            onSubmitEditing={voegToe}
            maxLength={80}
          />
          <Button title={t('tijdlijn.eigenKnop')} onPress={voegToe} disabled={!eigenTitel.trim()} />
          {toegevoegd ? <Bevestiging tekst={t('tijdlijn.eigenToegevoegd')} /> : null}
        </View>
      ) : (
        <Pressable
          onPress={() => setEigenOpen(true)}
          accessibilityRole="button"
          style={({ pressed }) => [styles.eigenKnop, pressed && styles.ingedrukt]}>
          <Plus color={kleuren.paarsAccent} size={18} />
          <Tekst style={styles.eigenKnopTekst}>{t('tijdlijn.eigenToevoegen')}</Tekst>
        </Pressable>
      )}
    </View>
  );
}

/** Eén taak: links het vakje (afvinken), rechts de titel (opent de taak). Verborgen taken kan je terugzetten. */
function ChecklistRij({ taak }: { taak: Taak }) {
  const { t, i18n } = useTranslation();
  const { zetKlaar, wijzigTaak } = useTijdlijn();
  const titel = taak.titel[i18n.language as Taal];
  const categorie = t(`tijdlijn.categorie.${taak.categorie}`);

  return (
    <View style={[styles.rij, taak.verborgen && styles.rijVerborgen]}>
      <Pressable
        onPress={() => zetKlaar(taak.id, !taak.klaar)}
        disabled={taak.verborgen}
        accessibilityRole="checkbox"
        accessibilityLabel={`${t('tijdlijn.afvinken')}: ${titel}`}
        accessibilityState={{ checked: taak.klaar, disabled: taak.verborgen }}
        style={styles.vinkKnop}>
        <Vinkje klaar={taak.klaar} grootte={24} />
      </Pressable>

      <Pressable
        onPress={() => router.push({ pathname: '/taak/[id]', params: { id: taak.id } })}
        accessibilityRole="button"
        accessibilityLabel={`${titel}. ${categorie}`}
        style={styles.rijTekst}>
        <Tekst style={[styles.titel, taak.klaar && styles.titelKlaar]}>{titel}</Tekst>
        <Tekst style={styles.categorie}>{taak.verborgen ? `${categorie} · ${t('tijdlijn.verborgen')}` : categorie}</Tekst>
      </Pressable>

      {taak.verborgen ? (
        <Pressable
          onPress={() => wijzigTaak(taak.id, { verborgen: false })}
          accessibilityRole="button"
          accessibilityLabel={`${t('tijdlijn.terugzetten')}: ${titel}`}
          style={styles.terugzetten}>
          <Tekst style={styles.terugzettenTekst}>{t('tijdlijn.terugzetten')}</Tekst>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  lijst: {
    gap: 10,
  },
  voortgang: {
    gap: 8,
  },
  teller: {
    fontFamily: lettertypen.tekstHalfvet,
    fontSize: 14,
    color: kleuren.aubergine,
  },
  balk: {
    height: 8,
    borderRadius: 999,
    backgroundColor: kleuren.lilaLicht,
    overflow: 'hidden',
  },
  vulling: {
    height: 8,
    borderRadius: 999,
    backgroundColor: zwangerKleuren.groenblauw,
  },
  filters: {
    gap: 8,
    paddingVertical: 4,
  },
  rij: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 10,
    paddingLeft: 4,
    paddingRight: 14,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: zwangerKleuren.randLicht,
    backgroundColor: kleuren.kaart,
  },
  rijVerborgen: {
    opacity: 0.6,
  },
  vinkKnop: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rijTekst: {
    flex: 1,
    minHeight: 44,
    justifyContent: 'center',
    gap: 2,
  },
  titel: {
    fontFamily: lettertypen.tekstHalfvet,
    fontSize: 15,
    color: kleuren.aubergine,
  },
  titelKlaar: {
    color: tijdlijnKleuren.tekstKlaar,
    textDecorationLine: 'line-through',
  },
  categorie: {
    fontFamily: lettertypen.tekst,
    fontSize: 12,
    color: kleuren.tekstGrijs,
  },
  terugzetten: {
    minHeight: 44,
    justifyContent: 'center',
  },
  terugzettenTekst: {
    fontFamily: lettertypen.tekstVet,
    fontSize: 13,
    color: kleuren.paarsAccent,
  },
  eigenKnop: {
    minHeight: 52,
    paddingVertical: 10,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderRadius: 16,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: kleuren.grijsLicht,
  },
  eigenKnopTekst: {
    flexShrink: 1,
    textAlign: 'center',
    fontFamily: lettertypen.tekstVet,
    fontSize: 14,
    color: kleuren.paarsAccent,
  },
  ingedrukt: {
    opacity: 0.7,
  },
  eigen: {
    gap: 10,
  },
});
