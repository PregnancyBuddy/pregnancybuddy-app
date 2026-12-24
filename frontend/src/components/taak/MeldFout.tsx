/** "Klopt deze info niet? Meld het" (V04, V19, V26): kies wat er niet klopt. */
import { Flag } from 'lucide-react-native';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet } from 'react-native';

import { Bevestiging, Card, NietVerbonden, Tekst } from '@/components/ui';
import { kleuren, lettertypen } from '@/constants/theme';
import { useLokaal } from '@/hooks/useLokaal';
import { GEBRUIK_NEP } from '@/services/api';
import { naarIso, vandaag } from '@/utils/datum';

const REDENEN = ['week', 'uitleg', 'bron'] as const;
type Reden = (typeof REDENEN)[number];

/** `over`: id van de taak of het artikel. */
export function MeldFout({ over }: { over: string }) {
  const { t } = useTranslation();
  const [stap, setStap] = useState<'dicht' | 'open' | 'verstuurd'>('dicht');
  const [reden, setReden] = useState<Reden | null>(null);

  const [, zetMeldingen] = useLokaal('foutmeldingen');

  // TODO backend: nog geen endpoint om een fout te melden. We bewaren ze op de gsm en zeggen dat eerlijk.
  function verstuur() {
    if (!reden) return;
    zetMeldingen((oud) => [...oud, { over, reden, datum: naarIso(vandaag()) }]);
    setStap('verstuurd');
  }

  if (stap === 'verstuurd') return GEBRUIK_NEP ? <Bevestiging tekst={t('taak.bedankt')} /> : <NietVerbonden />;

  if (stap === 'dicht') {
    return (
      <Pressable onPress={() => setStap('open')} accessibilityRole="button" style={styles.link}>
        <Flag color={kleuren.tekstGrijs} size={16} />
        <Tekst style={styles.linkTekst}>{t('taak.melden')}</Tekst>
      </Pressable>
    );
  }

  return (
    <Card style={styles.kaart}>
      <Tekst style={styles.titel} accessibilityRole="header">
        {t('taak.watKlopt')}
      </Tekst>
      {REDENEN.map((r) => {
        const gekozen = reden === r;
        return (
          <Pressable
            key={r}
            onPress={() => setReden(r)}
            accessibilityRole="radio"
            accessibilityState={{ checked: gekozen }}
            style={[styles.reden, gekozen && styles.redenGekozen]}>
            <Tekst style={styles.redenTekst}>{t(`taak.reden.${r}`)}</Tekst>
          </Pressable>
        );
      })}
      <Pressable
        onPress={verstuur}
        disabled={!reden}
        accessibilityRole="button"
        accessibilityState={{ disabled: !reden }}
        style={[styles.verstuur, !reden && styles.uit]}>
        <Tekst style={styles.verstuurTekst}>{t('taak.versturen')}</Tekst>
      </Pressable>
    </Card>
  );
}

const styles = StyleSheet.create({
  link: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  linkTekst: {
    flexShrink: 1,
    fontFamily: lettertypen.tekstHalfvet,
    fontSize: 14,
    color: kleuren.tekstGrijs,
  },
  kaart: {
    gap: 10,
    borderRadius: 24,
  },
  titel: {
    fontFamily: lettertypen.tekstVet,
    fontSize: 16,
    color: kleuren.aubergine,
  },
  reden: {
    minHeight: 44,
    justifyContent: 'center',
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#D6CCE6',
    backgroundColor: kleuren.kaart,
  },
  redenGekozen: {
    borderWidth: 2,
    borderColor: kleuren.paarsAccent,
    backgroundColor: kleuren.lilaLicht,
  },
  redenTekst: {
    fontFamily: lettertypen.tekstHalfvet,
    fontSize: 14,
    color: kleuren.aubergine,
  },
  verstuur: {
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 14,
    backgroundColor: kleuren.paarsAccent,
  },
  uit: {
    opacity: 0.4,
  },
  verstuurTekst: {
    fontFamily: lettertypen.tekstVet,
    fontSize: 15,
    color: kleuren.kaart,
  },
});
