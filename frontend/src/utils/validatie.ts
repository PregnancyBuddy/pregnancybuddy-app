/** Eenvoudige controles voor formuliervelden (e-mail, wachtwoord). */

/** Minimale lengte van een wachtwoord. */
export const MIN_WACHTWOORD = 12;

/** Ruwe controle: iets@iets.iets zonder spaties. De backend controleert later strenger. */
export function isGeldigEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

export function isSterkGenoeg(wachtwoord: string): boolean {
  return wachtwoord.length >= MIN_WACHTWOORD;
}
