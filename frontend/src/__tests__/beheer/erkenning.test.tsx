/** Buddy's erkennen: goedkeuren, weigeren en de vzw als gebeld aanduiden. */
import { fireEvent, screen, within } from '@testing-library/react-native';
import { Slot } from 'expo-router';
import { renderRouter } from 'expo-router/testing-library';

import BeheerLayout from '@/app/(beheer)/beheer/_layout';
import Erkenning from '@/app/(beheer)/beheer/erkenning';
import Dashboard from '@/app/(beheer)/beheer/index';
import { AuthProvider } from '@/hooks/useAuth';
import { wisAlles } from '@/services/opslag';
import { bewaarToken } from '@/services/tokenOpslag';

const wacht = { timeout: 4000 };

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
    },
    { initialUrl: '/beheer/erkenning' },
  );
  await screen.findByText('Lina', {}, wacht);
});

afterEach(() => wisAlles());

/** De rij van een buddy in de tabel (id's uit de demodata). */
const ID = { Lina: 'e1', Tom: 'e2', Fatima: 'e3', Jonas: 'e4' } as const;
const rij = (naam: keyof typeof ID) => within(screen.getByTestId(`rij-${ID[naam]}`));

test('goedkeuren maakt de buddy erkend en verwijdert de knoppen', async () => {
  await fireEvent.press(screen.getByRole('button', { name: 'Lina goedkeuren en code mailen' }));

  expect(rij('Lina').getByText('Erkend')).toBeTruthy();
  expect(rij('Lina').getByText('Activatiecode gemaild')).toBeTruthy();
  expect(screen.queryByRole('button', { name: 'Lina weigeren' })).toBeNull();
  // De andere buddy's blijven wachten.
  expect(rij('Tom').getByText('In afwachting')).toBeTruthy();
});

test('weigeren zet de status op geweigerd', async () => {
  await fireEvent.press(screen.getByRole('button', { name: 'Jonas weigeren' }));

  expect(rij('Jonas').getByText('Geweigerd')).toBeTruthy();
  expect(rij('Jonas').getByText('Geen code gestuurd')).toBeTruthy();
  expect(screen.queryByRole('button', { name: 'Jonas goedkeuren en code mailen' })).toBeNull();
});

test('de vzw als gebeld aanduiden en terug ongedaan maken', async () => {
  const vinkje = screen.getByRole('checkbox', { name: 'Fatima: vzw gebeld' });
  await fireEvent.press(vinkje);
  expect(rij('Fatima').getByText('Gebeld')).toBeTruthy();

  await fireEvent.press(vinkje);
  expect(rij('Fatima').getByText('Nog bellen')).toBeTruthy();
});

test('het dashboard telt de beslissingen mee', async () => {
  await fireEvent.press(screen.getByRole('button', { name: 'Lina goedkeuren en code mailen' }));
  await fireEvent.press(screen.getByRole('button', { name: 'Tom weigeren' }));

  // In de test is het scherm smal: het menu zit achter een knop.
  await fireEvent.press(screen.getByLabelText('Menu openen'));
  await fireEvent.press(screen.getByRole('link', { name: 'Dashboard' }));

  expect(await screen.findByText("2 buddy's wachten op je goedkeuring.", {}, wacht)).toBeTruthy();
  expect(screen.getByText('47')).toBeTruthy();
});
