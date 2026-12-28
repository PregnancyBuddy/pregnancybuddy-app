/** Scherm V09 Meldingen: wat er recent veranderde, en de voorkeuren voor herinneringen. */
import { router } from 'expo-router';
import { Info, ListChecks, UserCheck, UserX } from 'lucide-react-native';
import { useEffect, useEffectEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { SchermMetBalk } from '@/components/SchermMetBalk';
import { Card, Keuzechip, Kop, LijstRij, Melding, SchakelRij, Tekst } from '@/components/ui';
import { kleuren, lettertypen } from '@/constants/theme';
import { useLokaal } from '@/hooks/useLokaal';
import { useMeldingen, type Melding as MeldingType } from '@/hooks/useMeldingen';

const ICONEN = { taak: ListChecks, aanvaard: UserCheck, geweigerd: UserX } as const;
const DAGEN = [1, 3, 7] as const;

export default function MeldingenScherm() {
  const { t } = useTranslation();
  const { meldingen, ongelezen, markeerGezien } = useMeldingen();
  const [keuzes, zetKeuzes] = useLokaal('meldingen');
  const schakel = (sleutel: 'email' | 'bundel' | 'week') => (aan: boolean) => zetKeuzes((oud) => ({ ...oud, [sleutel]: aan }));

  // Dit scherm openen = gelezen: het bolletje op Home verdwijnt.
  const gelezen = useEffectEvent(markeerGezien);
  useEffect(() => {
    if (ongelezen) gelezen();
  }, [ongelezen]);

  function open(m: MeldingType) {
    if (m.taakId) router.push({ pathname: '/taak/[id]', params: { id: m.taakId } });
    else router.dismissTo('/hulp');
  }

  return (
    <SchermMetBalk titel={t('meldingen.titel')}>
      <Kop>{t('meldingen.recent')}</Kop>
      <Card style={styles.lijst}>
        {meldingen.length === 0 ? <Tekst style={styles.leeg}>{t('meldingen.geen')}</Tekst> : null}
        {meldingen.map((m, i) => (
          <LijstRij
            key={m.id}
            icoon={ICONEN[m.soort]}
            titel={m.titel}
            uitleg={m.uitleg}
            onPress={() => open(m)}
            laatste={i === meldingen.length - 1}
          />
        ))}
      </Card>

      <Kop>{t('meldingen.instellingen')}</Kop>
      <Melding soort="geel" icoon={Info}>
        {t('meldingen.nietVerstuurd')}
      </Melding>
      <Card style={styles.lijst}>
        <SchakelRij titel={t('meldingen.email')} uitleg={t('meldingen.emailUitleg')} aan={keuzes.email} onWissel={schakel('email')} />
        <SchakelRij titel={t('meldingen.bundel')} uitleg={t('meldingen.bundelUitleg')} aan={keuzes.bundel} onWissel={schakel('bundel')} />
        <SchakelRij titel={t('meldingen.week')} uitleg={t('meldingen.weekUitleg')} aan={keuzes.week} onWissel={schakel('week')} laatste />
      </Card>

      <View style={styles.blok}>
        <Tekst style={styles.label}>{t('meldingen.dagen')}</Tekst>
        <View style={styles.chips}>
          {DAGEN.map((n) => (
            <Keuzechip
              key={n}
              kleur="donker"
              label={t('meldingen.dag', { count: n })}
              gekozen={keuzes.dagen === n}
              onPress={() => zetKeuzes((oud) => ({ ...oud, dagen: n }))}
            />
          ))}
        </View>
      </View>
    </SchermMetBalk>
  );
}

const styles = StyleSheet.create({
  lijst: {
    paddingVertical: 4,
    borderRadius: 22,
  },
  leeg: {
    paddingVertical: 14,
    fontFamily: lettertypen.tekst,
    fontSize: 14,
    color: kleuren.tekstGrijs,
  },
  blok: {
    gap: 8,
  },
  label: {
    fontFamily: lettertypen.tekstHalfvet,
    fontSize: 14,
    color: kleuren.aubergine,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
});
