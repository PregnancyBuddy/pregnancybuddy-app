# Frontend

Mobiele app van PregnancyBuddy (React Native + Expo).

Branches: werk vanuit `frontend-develop` met `feature/...`, `fix/...` of `docs/...`.

## Beheerdersdashboard

Het beheer is gemaakt voor desktop (in de browser) en gebruikt voorlopig enkel demodata.

Openen:

1. `npm install`
2. `npx expo start --web`
3. Ga naar `/dev` en klik op **Open als beheerder**, of meld je aan via `/aanmelden` met het testaccount
   `beheer@voorbeeld.be` en wachtwoord `Wachtwoord12`. Je komt op `/beheer`.

Dit testaccount bestaat enkel met `EXPO_PUBLIC_USE_MOCK=true` (standaard). De login staat enkel in het geheugen:
na herladen van de pagina meld je je opnieuw aan. In Expo Go werkt het beheer ook, met het menu achter een knop.

Testen: `npm test` (Jest + React Native Testing Library), `npx expo lint` en `npx tsc --noEmit`.

Waar staat wat:

- `src/app/(beheer)/beheer/`: de schermen en de layout, die enkel de rol beheerder toelaat
- `src/components/beheer/`: Sidebar, Topbar, StatCard, StatusBadge, DataTable en FilterChips
- `src/services/beheerder.ts`: de enige plek die data ophaalt; hier komen later de echte API-calls
- `src/mocks/beheerder.ts`: de demodata

De controle op de rol in de frontend is geen beveiliging: de backend moet de rol bij elke call zelf nakijken.
Toon nooit adressen of gezondheidsgegevens van mama's in het beheer (GDPR).
