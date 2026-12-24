/** Slot over de hele app (V16): bij het openen, en telkens de app op de achtergrond stond. */
import { Lock } from 'lucide-react-native';
import { useEffect, useEffectEvent, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AppState, StyleSheet, View, type AppStateStatus } from 'react-native';

import { Button, Tekst } from '@/components/ui';
import { kleuren, lettertypen } from '@/constants/theme';
import { useAuth } from '@/hooks/useAuth';
import { useLokaal } from '@/hooks/useLokaal';
import { kanVergrendelen, vraagOntgrendeling } from '@/services/slot';
import { bevestig } from '@/utils/bevestig';

export function Vergrendeling() {
  const { t } = useTranslation();
  const { status, meldAf } = useAuth();
  const [slot, zetSlot] = useLokaal('slot');
  // Stond het slot al aan toen de app startte? Dan is ze nog dicht. Zet ze het nu aan, dan blijft ze open.
  const [open, setOpen] = useState(!slot);
  const dicht = status === 'aangemeld' && slot && !open;

  const ontgrendel = useEffectEvent(async () => {
    // Haalde ze de code van haar gsm weg? Dan kan ze zich niet meer aanmelden en vervalt het slot.
    if (!(await kanVergrendelen())) {
      zetSlot(false);
      return setOpen(true);
    }
    if (await vraagOntgrendeling(t('instellingen.slotVraag'), t('algemeen.annuleren'))) setOpen(true);
  });

  useEffect(() => {
    // Pas na de tekening vragen, zodat het slot er al over ligt.
    if (dicht) Promise.resolve().then(() => ontgrendel());
  }, [dicht]);

  // Enkel als het slot al aan staat: op Android gaat de app ook even naar de achtergrond terwijl ze haar code intikt.
  const wisselStaat = useEffectEvent((staat: AppStateStatus) => {
    if (staat === 'background' && slot) setOpen(false);
  });
  useEffect(() => {
    const luisteraar = AppState.addEventListener('change', (staat) => wisselStaat(staat));
    return () => luisteraar.remove();
  }, []);

  async function ontgrendelKnop() {
    if (await vraagOntgrendeling(t('instellingen.slotVraag'), t('algemeen.annuleren'))) setOpen(true);
  }

  async function afmelden() {
    if (await bevestig(t('algemeen.afmeldenTitel'), t('algemeen.afmeldenUitleg'), t('algemeen.afmelden'))) await meldAf();
  }

  if (!dicht) return null;
  return (
    <View style={styles.scherm} accessibilityViewIsModal>
      <Lock color={kleuren.paarsAccent} size={48} />
      <Tekst style={styles.titel} accessibilityRole="header">
        {t('slot.titel')}
      </Tekst>
      <Tekst style={styles.uitleg}>{t('slot.uitleg')}</Tekst>
      <Button title={t('slot.knop')} variant="dark" size="large" onPress={ontgrendelKnop} />
      <Button title={t('algemeen.afmelden')} variant="ghost" onPress={afmelden} />
    </View>
  );
}

const styles = StyleSheet.create({
  scherm: {
    ...StyleSheet.absoluteFill,
    alignItems: 'stretch',
    justifyContent: 'center',
    gap: 14,
    padding: 32,
    backgroundColor: kleuren.achtergrond,
  },
  titel: {
    fontFamily: lettertypen.tekstExtraVet,
    fontSize: 22,
    color: kleuren.aubergine,
  },
  uitleg: {
    marginBottom: 10,
    fontFamily: lettertypen.tekst,
    fontSize: 15,
    lineHeight: 21,
    color: kleuren.tekstGrijs,
  },
});
