/** Agenda koppelen (V08): de geheime iCal-link ophalen of stopzetten, en de link die elke agenda-app opent. */
// GDPR: de feed-link is geheim (wie hem heeft, ziet de taken). Nooit loggen of tonen.

import { api, ApiFout, GEBRUIK_NEP } from './api';
import type { Resultaat } from './auth';
import { laadToken } from './tokenOpslag';

export const AGENDA_APPS = ['apple', 'google', 'outlook', 'samsung'] as const;
export type AgendaApp = (typeof AGENDA_APPS)[number];

/**
 * De link die de agenda-app opent om zich te abonneren op de feed.
 * Apple en Samsung kennen webcal://, Google en Outlook openen een webpagina met de feed als parameter.
 */
export function agendaLink(app: AgendaApp, feedUrl: string): string {
  const webcal = feedUrl.replace(/^https?:\/\//, 'webcal://');
  switch (app) {
    case 'google':
      return `https://calendar.google.com/calendar/render?cid=${encodeURIComponent(webcal)}`;
    case 'outlook':
      return `https://outlook.live.com/calendar/0/addfromweb?url=${encodeURIComponent(feedUrl)}`;
    default:
      return webcal;
  }
}

const echt = {
  /** POST /users/{id}/calendar-feed: geeft de link (maakt er een als ze nog geen had). */
  async haalFeedUrl(gebruikerId: string): Promise<Resultaat<string>> {
    try {
      const feed = await api<{ url: string }>(`/users/${gebruikerId}/calendar-feed`, {
        methode: 'POST',
        token: await laadToken(),
      });
      return { ok: true, data: feed.url };
    } catch {
      return { ok: false, fout: 'geenVerbinding' };
    }
  },

  /** DELETE /users/{id}/calendar-feed: de agenda krijgt geen taken meer. */
  async stopFeed(gebruikerId: string): Promise<Resultaat<null>> {
    try {
      await api(`/users/${gebruikerId}/calendar-feed`, { methode: 'DELETE', token: await laadToken() });
      return { ok: true, data: null };
    } catch (e) {
      // 404: er was geen feed (meer). Dan is er ook niets te stoppen.
      if (e instanceof ApiFout && e.status === 404) return { ok: true, data: null };
      return { ok: false, fout: 'geenVerbinding' };
    }
  },
};

const nep = {
  // TODO backend: nep-link; de agenda-app opent wel, maar kan zich nog niet abonneren.
  async haalFeedUrl(_gebruikerId: string): Promise<Resultaat<string>> {
    return { ok: true, data: 'https://api.pregnancybuddy.be/calendar/nep-token.ics' };
  },
  async stopFeed(_gebruikerId: string): Promise<Resultaat<null>> {
    return { ok: true, data: null };
  },
};

const bron = GEBRUIK_NEP ? nep : echt;

export const haalFeedUrl = bron.haalFeedUrl;
export const stopFeed = bron.stopFeed;
