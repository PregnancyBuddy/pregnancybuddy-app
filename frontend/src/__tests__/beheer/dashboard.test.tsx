/** Dashboard: de juiste cijfers en links, en het rekenwerk erachter. */
import { fireEvent, screen } from '@testing-library/react-native';
import { Slot } from 'expo-router';
import { renderRouter } from 'expo-router/testing-library';

import BeheerLayout from '@/app/(beheer)/beheer/_layout';
import Erkenning from '@/app/(beheer)/beheer/erkenning';
import Dashboard from '@/app/(beheer)/beheer/index';
import Meldingen from '@/app/(beheer)/beheer/meldingen';
import { AuthProvider } from '@/hooks/useAuth';
import { mockBeheerData } from '@/mocks/beheerder';
import { bewaarToken, wisToken } from '@/services/tokenOpslag';
import { asStappen, procent, telDashboard, wachtOpJou } from '@/utils/beheerDashboard';

const wacht = { timeout: 4000 };

describe('scherm', () => {
  beforeEach(async () => {
    await bewaarToken('nep-token-nep-beheer');
    await renderRouter(
      {
        _layout: () => (
          <AuthProvider>
            <Slot />
          </AuthProvider>
        ),
        'beheer/_layout': BeheerLayout,
        'beheer/index': Dashboard,
        'beheer/erkenning': Erkenning,
        'beheer/meldingen': Meldingen,
      },
      { initialUrl: '/beheer' },
    );
    await screen.findByText('Wacht op jou', {}, wacht);
  });

  afterEach(() => wisToken());

  test('toont de banner, de kerncijfers en het totaal van de donut', () => {
    expect(screen.getByText(/^Goede(morgen|middag|navond), Nadia$/)).toBeTruthy();
    expect(screen.getByText("4 buddy's wachten op je goedkeuring")).toBeTruthy();
    expect(screen.getByText('+14 deze maand')).toBeTruthy();
    expect(screen.getByText('2 zonder buddy')).toBeTruthy();
    expect(screen.getByText('2 dringend')).toBeTruthy();
    expect(screen.getByTestId('donut-totaal').props.children).toBe(116);
    expect(screen.getByText('45%')).toBeTruthy();
  });

  test('"Nu bekijken" gaat naar de erkenningen', async () => {
    await fireEvent.press(screen.getByRole('button', { name: 'Nu bekijken' }));
    expect(screen).toHavePathname('/beheer/erkenning');
  });

  test('een item in "Wacht op jou" gaat naar het juiste scherm', async () => {
    await fireEvent.press(screen.getByRole('link', { name: 'Meldingen: Buddy kwam niet · Karim Benali' }));
    expect(screen).toHavePathname('/beheer/meldingen');
  });
});

test('afgehandelde items tellen niet meer mee', () => {
  const klaar = {
    ...mockBeheerData,
    erkenningen: mockBeheerData.erkenningen.map((e) => ({ ...e, status: 'erkend' as const })),
    meldingen: mockBeheerData.meldingen.map((m) => ({ ...m, status: 'afgesloten' as const })),
    taken: [],
  };
  expect(telDashboard(klaar)).toMatchObject({ wachtendeBuddys: 0, openMeldingen: 0, dringendeMeldingen: 0 });
  expect(wachtOpJou(klaar)).toEqual([]);
});

test('percentages en schaal van de grafiek', () => {
  expect(procent(0, 0)).toBe(0);
  expect(procent(52, 116)).toBe(45);
  expect(asStappen([9, 21])).toEqual([0, 5, 10, 15, 20, 25]);
  expect(asStappen([])).toEqual([0, 1]);
  expect(asStappen([230])).toEqual([0, 50, 100, 150, 200, 250]);
});

test('de grafiek en de donut gaan over hetzelfde totaal', () => {
  const { aanvragenPerWeek, soortHulp } = mockBeheerData.statistieken;
  const som = (lijst: { aantal: number }[]) => lijst.reduce((s, x) => s + x.aantal, 0);
  expect(som(aanvragenPerWeek)).toBe(som(soortHulp));
});
