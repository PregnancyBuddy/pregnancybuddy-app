# Backend

API van PregnancyBuddy (FastAPI + PostgreSQL).

Branches: werk vanuit `backend-develop` met `feature/...`, `fix/...` of `docs/...`.

## Deploy to Azure

De image draait zelfstandig op Azure Container Apps. Bij elke start voert `start.sh` eerst
`alembic upgrade head` uit en start daarna uvicorn op poort 8000 (zonder `--reload`, als gewone gebruiker, niet root).
Lokaal verandert er niets: `docker compose` gebruikt zijn eigen command met `--reload`.

Omgevingsvariabelen (als secrets in de Container App, nooit in git of in een chat):

| Naam | Verplicht | Uitleg |
|---|---|---|
| `DATABASE_URL` | ja | `postgresql+psycopg://<user>:<wachtwoord>@<server>.postgres.database.azure.com:5432/<db>?sslmode=require` |
| `ENCRYPTION_KEY` | ja | Fernet-sleutel voor de gezondheidsgegevens. Een **nieuwe** sleutel voor Azure, niet die van je eigen `.env`. Niet verliezen: zonder sleutel zijn de versleutelde gegevens onleesbaar. |
| `JWT_SECRET` | ja | geheim voor de login-tokens (nieuw voor Azure) |
| `EXPO_ACCESS_TOKEN` | nee | maakt het versturen van pushberichten veiliger |
| `CORS_ORIGINS` | nee | web-origins die de API mogen aanroepen, met komma's (standaard alleen localhost) |

De database heeft de extensie `vector` nodig (pgvector): zet die aan in de serverparameters van Azure (`azure.extensions`).

Eenmalig de testdata laden (in de console van de container of als eenmalige job):

    python -m app.seed

De dagelijkse job (herinneringen, pushberichten, oude gegevens verwijderen) eenmalig testen:

    python -m app.daily_job

Later draait die elke dag als Container Apps Job met dezelfde image en hetzelfde command.
