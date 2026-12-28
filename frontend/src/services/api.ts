/** Eén fetch-helper voor de FastAPI-backend: basis-URL uit .env, JSON, timeout van 10 s en nette fouten. */
import Constants from 'expo-constants';

// GDPR: log hier nooit de body, de token of het antwoord: daar zitten persoonsgegevens in.

/** De pc waar Expo draait (zelfde adres als in de QR-code). Op een gsm is "localhost" de gsm zelf, dus dat werkt daar niet. */
const ontwikkelPc = Constants.expoConfig?.hostUri?.split(':')[0] ?? 'localhost';

/** Adres van de backend: uit frontend/.env, of anders poort 8000 op de pc waar Expo draait. */
export const API_URL = process.env.EXPO_PUBLIC_API_URL || `http://${ontwikkelPc}:8000`;

/** true (standaard): nepfuncties zonder netwerk. false: de echte backend via API_URL. */
export const GEBRUIK_NEP = process.env.EXPO_PUBLIC_USE_MOCK !== 'false';

const TIMEOUT_MS = 10_000;

/** Soorten fouten die een scherm kan tonen. */
export type ApiFoutSoort = 'geenVerbinding' | 'client' | 'server';

/** Fout van een API-call. status = HTTP-code (enkel bij client/server), detail = de "detail" van FastAPI. */
export class ApiFout extends Error {
  constructor(
    public soort: ApiFoutSoort,
    public status?: number,
    public detail?: unknown,
  ) {
    super(`API-fout: ${soort}${status ? ` ${status}` : ''}`);
  }
}

type Opties = {
  methode?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  body?: unknown;
  /** De login-token: wordt meegestuurd als "Authorization: Bearer <token>". */
  token?: string | null;
};

/** Roept de backend aan en geeft het JSON-antwoord terug. Gooit een ApiFout bij netwerkfout, 4xx of 5xx. */
export async function api<T>(pad: string, { methode = 'GET', body, token }: Opties = {}): Promise<T> {
  // Na 10 s breken we de vraag af: zo blijft een knop niet eeuwig laden.
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);

  let antwoord: Response;
  try {
    antwoord = await fetch(`${API_URL}${pad}`, {
      method: methode,
      headers: {
        Accept: 'application/json',
        ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal: controller.signal,
    });
  } catch {
    // Geen wifi, verkeerd IP, server uit of timeout.
    throw new ApiFout('geenVerbinding');
  } finally {
    clearTimeout(timer);
  }

  // 204 No Content: geen JSON om te lezen.
  const data: unknown = antwoord.status === 204 ? null : await antwoord.json().catch(() => null);

  if (!antwoord.ok) {
    const detail = data && typeof data === 'object' && 'detail' in data ? data.detail : undefined;
    throw new ApiFout(antwoord.status >= 500 ? 'server' : 'client', antwoord.status, detail);
  }
  return data as T;
}
