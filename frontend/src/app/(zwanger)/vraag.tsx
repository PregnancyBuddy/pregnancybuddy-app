/** Vraagscherm (chatbot): de zwangere vrouw stelt een alledaagse vraag en krijgt een antwoord met bron. */
import { useState } from 'react';
import { Linking, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { AppText, Button, Card, GradientHeader, Screen, TextField } from '@/components/ui';
import { afronding, afstanden, kleuren } from '@/constants/theme';
import { stelVraag, type ChatAntwoord } from '@/services/chat';

/** Eén bericht in het gesprek: een vraag van de gebruiker of een antwoord van de chatbot. */
type Bericht = { id: number; vraag: string } | { id: number; antwoord: ChatAntwoord };

export default function VraagScherm() {
  const { t } = useTranslation();
  const [vraag, setVraag] = useState('');
  const [berichten, setBerichten] = useState<Bericht[]>([]);
  const [bezig, setBezig] = useState(false);
  const [fout, setFout] = useState<string>();

  async function verstuur() {
    const tekst = vraag.trim();
    if (!tekst || bezig) return;
    setBerichten((oud) => [...oud, { id: Date.now(), vraag: tekst }]);
    setVraag('');
    setFout(undefined);
    setBezig(true);
    try {
      const antwoord = await stelVraag(tekst);
      setBerichten((oud) => [...oud, { id: Date.now(), antwoord }]);
    } catch {
      setFout(t('vraag.fout'));
    } finally {
      setBezig(false);
    }
  }

  return (
    <Screen header={<GradientHeader title={t('schermen.vraag')} />}>
      <Card style={styles.kaart}>
        <AppText>{t('vraag.intro')}</AppText>
        <AppText variant="caption">{t('vraag.geenMedischAdvies')}</AppText>
      </Card>

      {berichten.map((bericht) =>
        'vraag' in bericht ? (
          <View key={bericht.id} style={styles.jouwVraag}>
            <AppText>{bericht.vraag}</AppText>
          </View>
        ) : (
          <Card key={bericht.id} style={[styles.kaart, bericht.antwoord.kind === 'alarm' && styles.alarm]}>
            <AppText color={bericht.antwoord.kind === 'alarm' ? kleuren.rozeAccent : undefined}>
              {bericht.antwoord.answer}
            </AppText>
            {bericht.antwoord.source ? (
              <AppText
                variant="caption"
                accessibilityRole={bericht.antwoord.source.url ? 'link' : undefined}
                onPress={
                  bericht.antwoord.source.url
                    ? () => Linking.openURL(bericht.antwoord.source!.url!)
                    : undefined
                }
                style={bericht.antwoord.source.url ? styles.link : undefined}>
                {t('vraag.bron', {
                  partner: bericht.antwoord.source.partner,
                  naam: bericht.antwoord.source.guideline_name,
                })}
              </AppText>
            ) : null}
          </Card>
        ),
      )}

      {bezig ? <AppText variant="caption">{t('vraag.bezig')}</AppText> : null}

      <TextField
        label={t('vraag.label')}
        placeholder={t('vraag.placeholder')}
        value={vraag}
        onChangeText={setVraag}
        onSubmitEditing={verstuur}
        maxLength={500}
        returnKeyType="send"
        error={fout}
      />
      <Button title={t('vraag.verstuur')} onPress={verstuur} disabled={!vraag.trim() || bezig} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  jouwVraag: {
    alignSelf: 'flex-end',
    maxWidth: '85%',
    backgroundColor: kleuren.lilaLicht,
    borderRadius: afronding.veld,
    padding: afstanden.md,
  },
  kaart: {
    gap: afstanden.sm,
  },
  alarm: {
    backgroundColor: kleuren.rozeLicht,
  },
  link: {
    textDecorationLine: 'underline',
  },
});
