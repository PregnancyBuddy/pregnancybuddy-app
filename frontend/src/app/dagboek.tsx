/** Scherm V18 Mijn dagboek: elke dag kort aanduiden hoe je je voelt en wat je merkt. */
import { router } from 'expo-router';
import { ChevronRight, Sparkles, TriangleAlert } from 'lucide-react-native';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';

import { Bevestiging, BottomBar, Card, FormulierScherm, GradientHeader, Keuzechip, SchakelRij, Tekst, useGroteTekst } from '@/components/ui';
import { kleuren, lettertypen, zwangerKleuren } from '@/constants/theme';
import { MERKBAAR, MET_ALARM, STEMMING_KLEUR, STEMMINGEN, type DagboekDag, type Merkbaar, type Stemming } from '@/data/dagboek';
import { useAuth } from '@/hooks/useAuth';
import { useLokaal } from '@/hooks/useLokaal';
import { useTerug } from '@/hooks/useTerug';
import type { Taal } from '@/i18n';
import { dagTekst, korteWeekdag, langeDatum, naarIso, plusDagen, vandaag } from '@/utils/datum';
import { berekenVoortgang } from '@/utils/zwangerschapsweek';

/** De voorbije 6 dagen en vandaag. */
const DAGEN = [6, 5, 4, 3, 2, 1, 0];

export default function DagboekScherm() {
  const { t, i18n } = useTranslation();
  const taal = i18n.language as Taal;
  const terug = useTerug('/home');
  const groot = useGroteTekst();
  const { uitgerekend, fase } = useAuth();
  const [dagboek, zetDagboek] = useLokaal('dagboek');
  const [, zetVragen] = useLokaal('vragen');
  // De dag van openen: blijft het scherm open na middernacht, dan hoort de invoer nog bij die dag.
  const [dag] = useState(() => naarIso(vandaag()));
  const bewaard = dagboek[dag] as DagboekDag | undefined;

  const [stemming, setStemming] = useState<Stemming | null>(bewaard?.stemming ?? null);
  const [merk, setMerk] = useState<Merkbaar[]>(bewaard?.merk ?? []);
  const [bespreken, setBespreken] = useState(bewaard?.bespreken ?? false);
  const [stand, setStand] = useState<'open' | 'kies' | 'opgeslagen' | 'mislukt'>('open');

  function wijzig(actie: () => void) {
    actie();
    setStand('open');
  }

  async function opslaan() {
    if (!stemming) return setStand('kies');
    const gelukt = await zetDagboek((oud) => ({ ...oud, [dag]: { stemming, merk, bespreken } }));
    // "Bespreken" zet deze dag bij Mijn vragen (V06), in elke taal; uitzetten haalt hem daar weer weg.
    const id = `dagboek-${dag}`;
    const inTaal = (l: Taal) => {
      const tl = i18n.getFixedT(l);
      const wat = [tl(`dagboek.stemming.${stemming}`), ...merk.map((m) => tl(`dagboek.merk.${m}`))].join(', ').toLowerCase();
      return tl('dagboek.vraag', { datum: langeDatum(dag, l), wat });
    };
    const tekst = { nl: inTaal('nl'), fr: inTaal('fr'), en: inTaal('en') };
    zetVragen((oud) => {
      const rest = (oud ?? []).filter((x) => x.id !== id);
      return bespreken ? [...rest, { id, tekst, gesteld: false }] : rest;
    });
    setStand(gelukt ? 'opgeslagen' : 'mislukt');
  }

  const week = uitgerekend && !fase ? berekenVoortgang(uitgerekend).week : null;
  const ondertitel = [dagTekst(dag, taal), week ? t('dagboek.week', { week }) : null].filter(Boolean).join(' · ');

  return (
    <FormulierScherm
      header={<GradientHeader compact title={t('dagboek.titel')} subtitle={ondertitel} onBack={terug} />}
      bottomBar={
        <BottomBar
          knopTitel={t('dagboek.opslaan')}
          onKnop={opslaan}
          fout={stand === 'kies' ? t('dagboek.kies') : stand === 'mislukt' ? t('authFout.nietBewaard') : undefined}
          boven={stand === 'opgeslagen' ? <Bevestiging tekst={t('dagboek.opgeslagen')} /> : null}
        />
      }>
      <Card style={styles.kaart}>
        <View style={styles.week}>
          {DAGEN.map((n) => {
            const iso = naarIso(plusDagen(vandaag(), -n));
            const gevoel = iso === dag ? stemming : (dagboek[iso] as DagboekDag | undefined)?.stemming;
            const naam = iso === dag ? t('dagboek.vandaag') : dagTekst(iso, taal);
            return (
              <View
                key={iso}
                style={styles.dag}
                accessible
                accessibilityLabel={`${naam}: ${gevoel ? t(`dagboek.stemming.${gevoel}`) : t('dagboek.nietIngevuld')}`}>
                <Tekst style={[styles.dagTekst, iso === dag && styles.dagNu]} maxFontSizeMultiplier={1.4}>
                  {korteWeekdag(iso, taal).slice(0, 2)}
                </Tekst>
                <View
                  style={[
                    styles.bol,
                    iso === dag && styles.bolNu,
                    gevoel && { backgroundColor: STEMMING_KLEUR[gevoel], borderColor: STEMMING_KLEUR[gevoel] },
                  ]}
                />
              </View>
            );
          })}
        </View>
      </Card>

      <View style={styles.blok}>
        <Tekst style={styles.vraag} accessibilityRole="header">
          {t('dagboek.hoe')}
        </Tekst>
        <View style={styles.rij} accessibilityRole="radiogroup">
          {STEMMINGEN.map((s) => {
            const gekozen = s === stemming;
            const kleur = STEMMING_KLEUR[s];
            return (
              <Pressable
                key={s}
                onPress={() => wijzig(() => setStemming(s))}
                accessibilityRole="radio"
                accessibilityState={{ checked: gekozen }}
                style={[styles.stemming, { flexBasis: groot ? '46%' : '22%' }, gekozen && { backgroundColor: kleur, borderColor: kleur }]}>
                <Tekst style={[styles.stemmingTekst, gekozen && styles.wit]}>{t(`dagboek.stemming.${s}`)}</Tekst>
              </Pressable>
            );
          })}
        </View>
      </View>

      <View style={styles.blok}>
        <Tekst style={styles.vraag} accessibilityRole="header">
          {`${t('dagboek.wat')} `}
          <Tekst style={styles.magLeeg}>{t('dagboek.magLeeg')}</Tekst>
        </Tekst>
        <View style={styles.rij}>
          {MERKBAAR.map((m) => (
            <Keuzechip
              key={m}
              kleur="donker"
              label={t(`dagboek.merk.${m}`)}
              gekozen={merk.includes(m)}
              onPress={() => wijzig(() => setMerk((oud) => (oud.includes(m) ? oud.filter((x) => x !== m) : [...oud, m])))}
            />
          ))}
        </View>
      </View>

      {stemming ? (
        <View style={styles.antwoord} accessibilityLiveRegion="polite">
          <View style={styles.afzender}>
            <Sparkles color={kleuren.paarsAccent} size={16} />
            <Tekst style={styles.afzenderTekst}>PregnancyBuddy</Tekst>
          </View>
          <Tekst style={styles.quote}>{t(`dagboek.antwoord.${stemming}`)}</Tekst>
        </View>
      ) : null}

      {/* Alarmsignalen (V07) gaat over de zwangerschap. */}
      {!fase && merk.some((m) => MET_ALARM.includes(m)) ? (
        <Pressable
          onPress={() => router.push('/alarmsignalen')}
          accessibilityRole="button"
          style={({ pressed }) => [styles.alarm, pressed && styles.ingedrukt]}>
          <TriangleAlert color={zwangerKleuren.alarmTekst} size={20} />
          <Tekst style={styles.alarmTekst}>{t('dagboek.alarm')}</Tekst>
          <ChevronRight color={zwangerKleuren.alarmTekst} size={18} />
        </Pressable>
      ) : null}

      <Card style={styles.schakel}>
        <SchakelRij
          titel={t('dagboek.bespreken')}
          uitleg={t('dagboek.besprekenUitleg')}
          aan={bespreken}
          onWissel={(aan) => wijzig(() => setBespreken(aan))}
          laatste
        />
      </Card>
      <Tekst style={styles.privacy}>{t('dagboek.privacy')}</Tekst>
    </FormulierScherm>
  );
}

const styles = StyleSheet.create({
  kaart: {
    borderRadius: 24,
  },
  week: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  dag: {
    alignItems: 'center',
    gap: 6,
  },
  dagTekst: {
    fontFamily: lettertypen.tekstVet,
    fontSize: 12,
    color: kleuren.tekstGrijs,
  },
  dagNu: {
    color: kleuren.aubergine,
  },
  bol: {
    width: 30,
    height: 30,
    borderRadius: 15,
    borderWidth: 1,
    borderColor: '#D6CCE6',
  },
  bolNu: {
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: kleuren.paarsAccent,
  },
  blok: {
    gap: 10,
  },
  vraag: {
    fontFamily: lettertypen.tekstExtraVet,
    fontSize: 15,
    color: kleuren.aubergine,
  },
  magLeeg: {
    fontFamily: lettertypen.tekstMedium,
    color: kleuren.tekstGrijs,
  },
  rij: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  stemming: {
    flexGrow: 1,
    minHeight: 64,
    paddingHorizontal: 4,
    paddingVertical: 8,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#D6CCE6',
    backgroundColor: kleuren.kaart,
  },
  stemmingTekst: {
    textAlign: 'center',
    fontFamily: lettertypen.tekstExtraVet,
    fontSize: 13,
    color: kleuren.aubergine,
  },
  wit: {
    color: kleuren.kaart,
  },
  antwoord: {
    gap: 6,
    padding: 18,
    borderRadius: 22,
    backgroundColor: kleuren.lilaLicht,
  },
  afzender: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  afzenderTekst: {
    fontFamily: lettertypen.tekstExtraVet,
    fontSize: 13,
    color: kleuren.paarsAccent,
  },
  quote: {
    fontFamily: lettertypen.handschriftVet,
    fontSize: 25,
    lineHeight: 30,
    color: kleuren.paarsDonker,
  },
  alarm: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: zwangerKleuren.alarmRand,
    backgroundColor: zwangerKleuren.alarmAchtergrond,
  },
  alarmTekst: {
    flex: 1,
    fontFamily: lettertypen.tekst,
    fontSize: 14,
    lineHeight: 20,
    color: zwangerKleuren.alarmTekst,
  },
  ingedrukt: {
    opacity: 0.85,
  },
  schakel: {
    paddingVertical: 4,
    borderRadius: 16,
  },
  privacy: {
    textAlign: 'center',
    fontFamily: lettertypen.tekst,
    fontSize: 12,
    lineHeight: 17,
    color: kleuren.tekstGrijs,
  },
});
