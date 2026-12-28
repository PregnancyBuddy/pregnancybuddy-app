/** Scherm V15 Laat anderen meevolgen: links voor partner of familie maken, delen en intrekken. */
import { Lock } from 'lucide-react-native';
import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, Share, StyleSheet, View } from 'react-native';

import { Avatar } from '@/components/hulp/Avatar';
import { SchermMetBalk } from '@/components/SchermMetBalk';
import { Bevestiging, Button, Card, Keuzechip, Kop, Laadfout, Melding, Tekst, TextField } from '@/components/ui';
import { kleuren, lettertypen } from '@/constants/theme';
import { useAuth } from '@/hooks/useAuth';
import type { Taal } from '@/i18n';
import { GEBRUIK_NEP } from '@/services/api';
import type { AuthFout } from '@/services/auth';
import { haalLinks, maakLink, trekLinkIn, type Volglink } from '@/services/delen';
import { bevestig } from '@/utils/bevestig';
import { korteDatum } from '@/utils/datum';

const RECHTEN = ['opvolging', 'planning'] as const;

export default function DelenScherm() {
  const { t, i18n } = useTranslation();
  const { zwangerschap } = useAuth();
  const id = zwangerschap?.id;
  const [links, setLinks] = useState<Volglink[] | null>(null);
  const [laadFout, setLaadFout] = useState<AuthFout | null>(null);
  const [naam, setNaam] = useState('');
  const [mag, setMag] = useState({ opvolging: true, planning: true });
  const [veldFout, setVeldFout] = useState<'naamFout' | 'watFout' | null>(null);
  const [bezig, setBezig] = useState(false);
  const [fout, setFout] = useState<string | null>(null);
  const [klaar, setKlaar] = useState<string | null>(null);

  const laad = useCallback(async () => {
    if (!id) return;
    const r = await haalLinks(id);
    if (r.ok) setLinks(r.data);
    setLaadFout(r.ok ? null : r.fout);
  }, [id]);

  useEffect(() => {
    // Pas na het antwoord wijzigt de state.
    Promise.resolve().then(laad);
  }, [laad]);

  async function deel(link: Volglink) {
    try {
      await Share.share({ message: t('delen.bericht', { url: link.url }) });
    } catch {
      setFout(t('delen.deelFout'));
    }
  }

  async function maak() {
    const schoon = naam.trim();
    if (!schoon) return setVeldFout('naamFout');
    if (!mag.opvolging && !mag.planning) return setVeldFout('watFout');
    if (!id) return;
    setBezig(true);
    setFout(null);
    setKlaar(null);
    const r = await maakLink(id, { naam: schoon, ...mag });
    setBezig(false);
    if (!r.ok) return setFout(t(`authFout.${r.fout}`));
    setLinks((oud) => [...(oud ?? []), r.data]);
    setNaam('');
    setKlaar(t('delen.gemaakt'));
    await deel(r.data);
  }

  async function trekIn(link: Volglink) {
    if (!(await bevestig(t('delen.trekIn'), t('delen.trekInUitleg', { naam: link.naam }), t('delen.trekIn')))) return;
    setFout(null);
    setKlaar(null);
    const r = await trekLinkIn(link.id);
    if (!r.ok) return setFout(t(`authFout.${r.fout}`));
    setLinks((oud) => (oud ?? []).filter((l) => l.id !== link.id));
    setKlaar(t('delen.ingetrokken', { naam: link.naam }));
  }

  const watZiet = (l: Volglink) =>
    RECHTEN.filter((r) => l[r])
      .map((r) => t(`delen.${r}`).toLowerCase())
      .join(` ${t('delen.en')} `);

  return (
    <SchermMetBalk titel={t('delen.titel')} ondertitel={t('delen.ondertitel')} terugNaar="/instellingen">
      <Kop>{t('delen.wie')}</Kop>
      {laadFout ? <Laadfout fout={laadFout} onOpnieuw={laad} /> : null}
      {!links && !laadFout ? <ActivityIndicator color={kleuren.paarsAccent} /> : null}
      {links?.length === 0 ? <Tekst style={styles.uitleg}>{t('delen.niemand')}</Tekst> : null}
      {links?.map((link) => (
        <Card key={link.id} style={styles.kaart}>
          <View style={styles.rij}>
            <Avatar naam={link.naam} grootte={44} />
            <View style={styles.wie}>
              <Tekst style={styles.naam}>{link.naam}</Tekst>
              <Tekst style={styles.uitleg}>{t('delen.sinds', { datum: korteDatum(link.sinds, i18n.language as Taal) })}</Tekst>
            </View>
          </View>
          <Tekst style={styles.uitleg}>{t('delen.ziet', { wat: watZiet(link) })}</Tekst>
          <View style={styles.linkVak}>
            <Tekst style={styles.link} selectable>
              {link.url}
            </Tekst>
          </View>
          <Button title={t('delen.deel')} variant="secondary" onPress={() => deel(link)} />
          <Button title={t('delen.trekIn')} variant="ghost" onPress={() => trekIn(link)} accessibilityLabel={`${t('delen.trekIn')}: ${link.naam}`} />
        </Card>
      ))}
      {GEBRUIK_NEP && links?.length ? <Tekst style={styles.uitleg}>{t('delen.voorbeeldlink')}</Tekst> : null}
      {klaar ? <Bevestiging tekst={klaar} /> : null}
      {fout ? (
        <Tekst style={styles.fout} accessibilityRole="alert" accessibilityLiveRegion="polite">
          {fout}
        </Tekst>
      ) : null}

      <Kop>{t('delen.nieuw')}</Kop>
      <TextField
        label={t('delen.naam')}
        placeholder={t('delen.naamVoorbeeld')}
        value={naam}
        onChangeText={(tekst) => {
          setNaam(tekst);
          setVeldFout(null);
        }}
        maxLength={50}
        error={veldFout === 'naamFout' ? t('delen.naamFout') : undefined}
      />
      <View style={styles.blok}>
        <Tekst style={styles.label}>{t('delen.watZien')}</Tekst>
        <View style={styles.chips}>
          {RECHTEN.map((r) => (
            <Keuzechip
              key={r}
              kleur="donker"
              label={`${mag[r] ? '✓ ' : ''}${t(`delen.${r}`)}`}
              gekozen={mag[r]}
              onPress={() => {
                setMag((oud) => ({ ...oud, [r]: !oud[r] }));
                setVeldFout(null);
              }}
            />
          ))}
        </View>
        {veldFout === 'watFout' ? <Tekst style={styles.fout}>{t('delen.watFout')}</Tekst> : null}
        <Tekst style={styles.uitleg}>{t('delen.watUitleg')}</Tekst>
      </View>
      <Button title={t('delen.maak')} variant="dark" size="large" onPress={maak} bezig={bezig} />
      <Melding soort="lila" icoon={Lock}>
        {t('delen.privacy')}
      </Melding>
    </SchermMetBalk>
  );
}

const styles = StyleSheet.create({
  kaart: {
    gap: 10,
    borderRadius: 24,
  },
  rij: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  wie: {
    flex: 1,
  },
  naam: {
    fontFamily: lettertypen.tekstVet,
    fontSize: 16,
    color: kleuren.aubergine,
  },
  uitleg: {
    fontFamily: lettertypen.tekst,
    fontSize: 13,
    lineHeight: 19,
    color: kleuren.tekstGrijs,
  },
  linkVak: {
    padding: 12,
    borderRadius: 16,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: '#C9BFEA',
  },
  link: {
    fontFamily: lettertypen.tekstHalfvet,
    fontSize: 13,
    lineHeight: 19,
    color: kleuren.paarsDonker,
  },
  blok: {
    gap: 8,
  },
  label: {
    fontFamily: lettertypen.tekstVet,
    fontSize: 14,
    color: kleuren.aubergine,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  fout: {
    fontFamily: lettertypen.tekstHalfvet,
    fontSize: 13,
    lineHeight: 19,
    color: kleuren.rozeDonker,
  },
});
