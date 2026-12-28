/** Bewaakt de schermen van de zwangere vrouw: zonder login naar welkom, en na afsluiten (V21) enkel nog de rustige schermen. */
import { router, usePathname } from 'expo-router';
import { useEffect } from 'react';

import { useAuth } from '@/hooks/useAuth';

/** Schermen die enkel werken met een account. De schermen van buddy, familie, vroedvrouw en beheer staan hier niet bij. */
const MET_LOGIN = [
  'home', 'hulp', 'tijdlijn', 'vraag', 'hulp-vragen', 'geen-buddy', 'review', 'bericht', 'afsluiten',
  'afspraken', 'agenda', 'alarmsignalen', 'contacten', 'instellingen', 'meldingen', 'taak',
];
/** Wat na "Zwangerschap afsluiten" nog open mag: niets over de baby. */
const NA_AFSLUITEN = ['home', 'contacten', 'instellingen', 'afsluiten'];

export function Bewaker() {
  const { status, fase } = useAuth();
  const scherm = usePathname().split('/')[1];
  const zonderLogin = status === 'afgemeld' && MET_LOGIN.includes(scherm);
  const gesloten = fase?.soort === 'afgesloten' && MET_LOGIN.includes(scherm) && !NA_AFSLUITEN.includes(scherm);

  useEffect(() => {
    if (!zonderLogin && !gesloten) return;
    // Eerst alle schermen sluiten, zodat de terugknop er niet meer naartoe gaat.
    if (router.canDismiss()) router.dismissAll();
    router.replace(zonderLogin ? '/welkom' : '/home');
  }, [zonderLogin, gesloten]);

  return null;
}
