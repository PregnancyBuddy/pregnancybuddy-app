/** Scherm V19 Info & blogs: artikels zoeken en filteren. Zonder inhoud staan ze op "Binnenkort". */
import { router } from 'expo-router';
import { BookOpen, ChevronRight, FileText, Mail, MessageCircleHeart, Search, ShieldPlus, type LucideIcon } from 'lucide-react-native';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';

import { SchermMetBalk } from '@/components/SchermMetBalk';
import { MeldFout } from '@/components/taak/MeldFout';
import { Card, Keuzechip, SchakelRij, Tekst, TextField, useGroteTekst } from '@/components/ui';
import { kleuren, lettertypen, tijdlijnKleuren, zwangerKleuren } from '@/constants/theme';
import { ARTIKELS, ARTIKELSOORTEN, type Artikel, type ArtikelSoort } from '@/data/artikels';
import { useLokaal } from '@/hooks/useLokaal';
import type { Taal } from '@/i18n';
import { GEBRUIK_NEP } from '@/services/api';

const STIJL: Record<ArtikelSoort, { icoon: LucideIcon; vak: string; kleur: string }> = {
  gezondheid: { icoon: ShieldPlus, vak: kleuren.lilaLicht, kleur: kleuren.paarsAccent },
  administratie: { icoon: FileText, vak: '#DCE8F8', kleur: '#2F5DA8' },
  verhalen: { icoon: MessageCircleHeart, vak: kleuren.rozeLicht, kleur: kleuren.rozeDonker },
};

export default function InfoScherm() {
  const { t, i18n } = useTranslation();
  const taal = i18n.language as Taal;
  const [zoek, setZoek] = useState('');
  const [soort, setSoort] = useState<'alles' | ArtikelSoort>('alles');
  const [nieuwsbrief, zetNieuwsbrief] = useLokaal('nieuwsbrief');

  const woord = zoek.trim().toLowerCase();
  const gevonden = ARTIKELS.filter(
    (a) =>
      // Verzonnen verhalen tonen we nooit in de echte app.
      (GEBRUIK_NEP || !a.voorbeeld) &&
      (soort === 'alles' || a.soort === soort) &&
      [a.titel[taal], a.kort?.[taal], a.bron].join(' ').toLowerCase().includes(woord),
  );

  return (
    <SchermMetBalk titel={t('info.titel')} ondertitel={t('info.ondertitel')}>
      <TextField label={t('info.zoekLabel')} icon={Search} placeholder={t('info.zoek')} value={zoek} onChangeText={setZoek} maxLength={60} />
      <View style={styles.chips}>
        {(['alles', ...ARTIKELSOORTEN] as const).map((s) => (
          <Keuzechip key={s} kleur="donker" label={t(`info.soort.${s}`)} gekozen={s === soort} onPress={() => setSoort(s)} />
        ))}
      </View>

      {gevonden.length === 0 ? <Tekst style={styles.uitleg}>{t('info.niets')}</Tekst> : null}
      {gevonden.map((a) => (a.inhoud ? <Uitgelicht key={a.id} artikel={a} /> : <Binnenkort key={a.id} artikel={a} />))}
      {gevonden.some((a) => a.soort === 'verhalen') ? <Tekst style={styles.uitleg}>{t('info.ervaringUitleg')}</Tekst> : null}

      <Card style={styles.schakel}>
        <SchakelRij
          icoon={Mail}
          titel={t('info.nieuwsbrief')}
          uitleg={t('instellingen.nieuwsbriefUitleg')}
          aan={nieuwsbrief}
          onWissel={zetNieuwsbrief}
          laatste
        />
      </Card>
      <MeldFout over="info" />
    </SchermMetBalk>
  );
}

/** Groene kaart van een artikel dat je kan lezen (V26). */
function Uitgelicht({ artikel }: { artikel: Artikel }) {
  const { t, i18n } = useTranslation();
  const taal = i18n.language as Taal;
  return (
    <Pressable
      onPress={() => router.push({ pathname: '/artikel/[id]', params: { id: artikel.id } })}
      accessibilityRole="button"
      style={({ pressed }) => [styles.uitgelicht, pressed && styles.ingedrukt]}>
      <View style={styles.kop}>
        <BookOpen color={zwangerKleuren.groenblauwTekst} size={16} />
        <Tekst style={styles.label}>{t('info.week', { week: artikel.week })}</Tekst>
      </View>
      <Tekst style={styles.titelGroot}>{artikel.titel[taal]}</Tekst>
      <Tekst style={styles.kort}>{artikel.kort?.[taal]}</Tekst>
      <View style={styles.kop}>
        <Tekst style={[styles.uitleg, styles.vul]}>{`${t('info.bron')} ${artikel.bron}`}</Tekst>
        <ChevronRight color={zwangerKleuren.groenblauwTekst} size={18} />
      </View>
    </Pressable>
  );
}

/** Titel van een artikel dat nog niet geschreven is: niet aantikbaar. */
function Binnenkort({ artikel }: { artikel: Artikel }) {
  const { t, i18n } = useTranslation();
  const { icoon: Icoon, vak, kleur } = STIJL[artikel.soort];
  const groot = useGroteTekst();
  const lezen = artikel.minuten ? t('info.lezen', { count: artikel.minuten }) : null;
  return (
    <View style={styles.rij} accessible>
      {groot ? null : (
        <View style={[styles.vak, { backgroundColor: vak }]}>
          <Icoon color={kleur} size={26} />
        </View>
      )}
      <View style={styles.tekst}>
        <Tekst style={styles.titel}>{artikel.titel[i18n.language as Taal]}</Tekst>
        <Tekst style={styles.uitleg}>{[artikel.bron, lezen].filter(Boolean).join(' · ')}</Tekst>
        <View style={styles.chips}>
          {artikel.soort === 'verhalen' ? <Tekst style={[styles.pil, styles.pilRoze]}>{t('info.ervaring')}</Tekst> : null}
          <Tekst style={styles.pil}>{t('info.binnenkort')}</Tekst>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  vul: {
    flex: 1,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  uitleg: {
    fontFamily: lettertypen.tekst,
    fontSize: 12,
    lineHeight: 17,
    color: kleuren.tekstGrijs,
  },
  schakel: {
    paddingVertical: 4,
    borderRadius: 22,
  },
  uitgelicht: {
    gap: 8,
    padding: 18,
    borderRadius: 22,
    backgroundColor: zwangerKleuren.groenblauwLicht,
  },
  ingedrukt: {
    opacity: 0.85,
  },
  kop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  label: {
    fontFamily: lettertypen.tekstExtraVet,
    fontSize: 12,
    color: zwangerKleuren.groenblauwTekst,
  },
  titelGroot: {
    fontFamily: lettertypen.tekstExtraVet,
    fontSize: 21,
    lineHeight: 26,
    color: kleuren.paarsDonker,
  },
  kort: {
    fontFamily: lettertypen.tekst,
    fontSize: 14,
    lineHeight: 20,
    color: tijdlijnKleuren.tekstDonker,
  },
  rij: {
    flexDirection: 'row',
    gap: 12,
    padding: 12,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: zwangerKleuren.randLicht,
    backgroundColor: kleuren.kaart,
  },
  vak: {
    width: 64,
    height: 64,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tekst: {
    flex: 1,
    gap: 4,
  },
  titel: {
    fontFamily: lettertypen.tekstExtraVet,
    fontSize: 15,
    lineHeight: 20,
    color: kleuren.aubergine,
  },
  pil: {
    paddingVertical: 3,
    paddingHorizontal: 10,
    borderRadius: 12,
    overflow: 'hidden',
    fontFamily: lettertypen.tekstHalfvet,
    fontSize: 12,
    color: kleuren.paarsDonker,
    backgroundColor: kleuren.lilaLicht,
  },
  pilRoze: {
    color: kleuren.rozeDonker,
    backgroundColor: kleuren.rozeLicht,
  },
});
