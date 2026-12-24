/** Checklist als PDF (V05): maakt het bestand op de gsm en opent het deelmenu (printen, bewaren of sturen). */
// GDPR: de taken gaan over haar zwangerschap. Het bestand blijft op de gsm en we wissen het na het delen.
import { File, Paths } from 'expo-file-system';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { Platform } from 'react-native';

export type PdfGroep = { naam: string; taken: { titel: string; week: string; klaar: boolean }[] };

/** Eigen taken bevatten vrije tekst: zo wordt die nooit HTML. */
const veilig = (tekst: string) => tekst.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

export function checklistHtml(titel: string, onderschrift: string, groepen: PdfGroep[]): string {
  const rij = (t: PdfGroep['taken'][number]) =>
    `<tr><td class="vak">${t.klaar ? '&#9745;' : '&#9744;'}</td><td>${veilig(t.titel)}</td><td class="week">${veilig(t.week)}</td></tr>`;
  const groep = (g: PdfGroep) => `<h2>${veilig(g.naam)}</h2><table>${g.taken.map(rij).join('')}</table>`;
  return `<!DOCTYPE html><html><head><meta charset="utf-8"><style>
    body { font-family: sans-serif; color: #241A47; padding: 32px; }
    h1 { font-size: 26px; margin: 0 0 4px; } h2 { font-size: 16px; color: #5B3FA0; margin: 22px 0 6px; }
    p { font-size: 12px; color: #625A7A; margin: 0; } table { width: 100%; border-collapse: collapse; }
    tr { page-break-inside: avoid; } td { padding: 7px 4px; border-bottom: 1px solid #E6DDF3; font-size: 13px; }
    .vak { width: 24px; font-size: 18px; } .week { width: 110px; text-align: right; color: #625A7A; }
  </style></head><body><h1>${veilig(titel)}</h1><p>${veilig(onderschrift)}</p>${groepen.map(groep).join('')}</body></html>`;
}

/** true als de PDF gemaakt is en het deelmenu open ging. */
export async function deelPdf(html: string): Promise<boolean> {
  let bestand: File | null = null;
  try {
    // Op het web (enkel om te testen) opent de browser zijn printvenster.
    if (Platform.OS === 'web') {
      await Print.printAsync({ html });
      return true;
    }
    const { uri } = await Print.printToFileAsync({ html });
    bestand = new File(uri);
    // Een leesbare naam in het deelmenu.
    const doel = new File(Paths.cache, 'pregnancybuddy-checklist.pdf');
    if (doel.exists) doel.delete();
    await bestand.copy(doel);
    bestand.delete();
    bestand = doel;
    await Sharing.shareAsync(doel.uri, { mimeType: 'application/pdf', UTI: 'com.adobe.pdf' });
    return true;
  } catch {
    return false;
  } finally {
    if (bestand?.exists) bestand.delete();
  }
}
