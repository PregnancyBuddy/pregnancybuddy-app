/** Hulpfunctie voor namen op het scherm. */

/** Geeft enkel de voornaam: "Amine Zerouali" wordt "Amine", "Anne-Marie Peeters" wordt "Anne-Marie". */
export function eersteNaam(naam: string): string {
  return naam.trim().split(/\s+/)[0];
}
