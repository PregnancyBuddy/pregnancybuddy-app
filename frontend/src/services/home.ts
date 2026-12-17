/** Haalt de gegevens van Home op. Voorlopig nep (zie data/home.ts). */
// TODO backend: echte calls met de token zodra de endpoints er zijn.

import { nepHomeData, type HomeData } from '@/data/home';

import type { Resultaat } from './auth';

const wachtEven = () => new Promise((resolve) => setTimeout(resolve, 300));

export async function haalHome(_gebruikerId: string): Promise<Resultaat<HomeData>> {
  await wachtEven();
  return { ok: true, data: nepHomeData() };
}
