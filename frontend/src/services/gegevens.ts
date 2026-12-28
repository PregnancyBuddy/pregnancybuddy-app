/** Mijn gegevens downloaden (V28): alles in één JSON-bestand, dat je via het deelmenu van de gsm bewaart. */
// GDPR: het bestand bevat gezondheidsgegevens. We wissen het tijdelijke bestand meteen na het delen. Nooit loggen.

import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { Platform } from 'react-native';

import { naarIso } from '@/utils/datum';

import { api, ApiFout, GEBRUIK_NEP } from './api';
import { naarFout, type Resultaat } from './auth';
import { exporteer, lees } from './opslag';
import { laadToken } from './tokenOpslag';

/** Alles wat de server over haar weet. Een 404 betekent gewoon: dat is er niet. */
async function vanServer(): Promise<Record<string, unknown>> {
  if (GEBRUIK_NEP) return {};
  const token = await laadToken();
  const haal = (pad: string) =>
    api<unknown>(pad, { token }).catch((e) => {
      if (e instanceof ApiFout && e.status === 404) return null;
      throw e;
    });
  const id = lees('sessie')?.zwangerschap?.id;
  const [account, zwangerschap, aanvragen, basisinstellingen, taken, volglinks] = await Promise.all([
    haal('/auth/me'),
    haal('/me/pregnancy'),
    haal('/me/help-requests'),
    haal('/me/health-settings'),
    id ? haal(`/pregnancies/${id}/tasks`) : null,
    id ? haal(`/pregnancies/${id}/follow-links`) : null,
  ]);
  return { account, zwangerschap, aanvragen, basisinstellingen, taken, volglinks };
}

/** Maakt het bestand, opent het deelmenu en wist het bestand weer. */
export async function downloadGegevens(): Promise<Resultaat<null>> {
  let server: Record<string, unknown>;
  try {
    server = await vanServer();
  } catch (e) {
    return naarFout(e);
  }
  const datum = naarIso(new Date());
  const json = JSON.stringify({ gemaakt: datum, server, opDezeGsm: exporteer() }, null, 2);
  const naam = `pregnancybuddy-gegevens-${datum}.json`;

  // Op het web (enkel om te testen) downloadt de browser het bestand.
  if (Platform.OS === 'web') {
    const url = URL.createObjectURL(new Blob([json], { type: 'application/json' }));
    Object.assign(document.createElement('a'), { href: url, download: naam }).click();
    URL.revokeObjectURL(url);
    return { ok: true, data: null };
  }

  const bestand = new File(Paths.cache, naam);
  try {
    await bestand.write(json);
    await Sharing.shareAsync(bestand.uri, { mimeType: 'application/json', UTI: 'public.json' });
    return { ok: true, data: null };
  } catch {
    return { ok: false, fout: 'onbekend' };
  } finally {
    if (bestand.exists) bestand.delete();
  }
}
