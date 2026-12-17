/** Stuurt een vraag naar de chatbot van de backend (POST /api/v1/chat) en geeft het antwoord terug. */
import type { Taal } from '@/i18n';

/** Adres van de FastAPI-backend. Op een echte gsm: zet EXPO_PUBLIC_API_URL op het IP van je pc (bv. http://192.168.1.20:8000). */
const API_URL = process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:8000';

/** info = antwoord uit een bron, medical = vraag het je vroedvrouw/arts, alarm = bel 112, topic = ze typte een onderwerp, unknown = geen info. */
export type AntwoordSoort = 'info' | 'medical' | 'alarm' | 'topic' | 'unknown';

export type Bron = {
  partner: string;
  guideline_name: string;
  url: string | null;
};

export type ChatAntwoord = {
  kind: AntwoordSoort;
  answer: string;
  source: Bron | null;
  /** Id van het onderwerp dat ze typte, alleen bij kind "topic". */
  category: string | null;
  /** Id van het antwoord, om te zeggen of het nuttig was (alleen bij kind "info"; ontbreekt bij een oudere backend). */
  topic?: string | null;
};

/** Vraagt een antwoord aan de chatbot, in de taal van de app. Gooit een fout als de backend niet bereikbaar is of een fout geeft. */
export async function stelVraag(vraag: string, taal: Taal): Promise<ChatAntwoord> {
  // Log de vraag nooit: die kan gezondheidsdata bevatten (GDPR).
  const antwoord = await fetch(`${API_URL}/api/v1/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ question: vraag, language: taal }),
  });
  if (!antwoord.ok) {
    throw new Error(`Chatbot gaf status ${antwoord.status}`);
  }
  return antwoord.json();
}

/** Meldt anoniem of een antwoord nuttig was: alleen het id van het antwoord, nooit de vraag zelf. */
export async function stuurFeedback(topic: string, nuttig: boolean): Promise<void> {
  const antwoord = await fetch(`${API_URL}/api/v1/chat/feedback`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ topic, useful: nuttig }),
  });
  if (!antwoord.ok) {
    throw new Error(`Feedback gaf status ${antwoord.status}`);
  }
}

/** Een onderwerp (categorie) met voorbeeldvragen, voor de knoppen in het vraagscherm. */
export type Onderwerp = {
  id: string;
  label: string;
  questions: string[];
};

/** Haalt de onderwerpen en hun vragen op in de taal van de app (GET /api/v1/chat/topics). */
export async function haalOnderwerpen(taal: Taal): Promise<Onderwerp[]> {
  const antwoord = await fetch(`${API_URL}/api/v1/chat/topics?language=${taal}`);
  if (!antwoord.ok) {
    throw new Error(`Onderwerpen gaven status ${antwoord.status}`);
  }
  return antwoord.json();
}
