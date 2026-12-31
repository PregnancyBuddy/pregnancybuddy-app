# PregnancyBuddy backend – instructions for AI assistants

This file explains the project and our rules to an AI assistant (Claude Code reads it
automatically; for other assistants, paste it at the start of the chat).
Team: Ismael and Hassan (backend), Marwan (chatbot), Rania and Amine (frontend).
EhB, IT Project TI2, group 6.

## The project

PregnancyBuddy is a mobile app (React Native + Expo) so that no pregnant woman has to manage alone.
Core (decided 7 Dec 2026, "start small and grow step by step"):
- **Buddies (main goal)**: recognised people from a non-profit (vzw) who give practical help
  (groceries, going along to an appointment, household). Never medical advice. Recognition is simulated in the project.
- **Proactive follow-up**: week, trimester, progress, tasks per week (ultrasounds, vaccines, admin), reminders, iCal feed.
- **Simple chatbot** (Marwan): only everyday questions (sport, food, sleep, drinking), checked sources, no medical advice.
- **Follow link**: family and friends get a link to follow along (only follow-up and planning). They are not buddies and have no account.
- **Basic settings** (allergies, diabetes): optional, encrypted, for professionals.
- The app never judges how serious a symptom is: alarm signs -> 112/emergency, otherwise midwife, GP or gynaecologist.
- Later (after the evaluation, with Televitas): teleconsultation. No eHealth integration.
Health data is sensitive (GDPR): privacy comes first.

## Stack

- Python 3.12, FastAPI, Uvicorn
- PostgreSQL 16 + pgvector (image `pgvector/pgvector:pg16`), SQLAlchemy 2.0 (`Mapped`/`mapped_column`), psycopg3
- Alembic (migrations), pytest + FastAPI `TestClient` (tests)
- Docker Compose locally (`api` + `db`). Later: Azure (Container Apps + Azure Database for PostgreSQL), EU region
- The chatbot (RAG, Marwan) will live in the same FastAPI app under `/api/v1/chat`

## Folder structure (backend/)

```
app/
  main.py          # creates the app, CORS, includes the routers (only one include_router line per router)
  database.py      # engine, SessionLocal, Base, get_db()
  models.py        # all tables (SQLAlchemy)
  planning.py      # planning engine: pure date functions, no database
  calendar_feed.py # build_ics(): .ics text for the iCal feed (pure, no database)
  tasks.py         # task_rules -> user_tasks: tasks_to_create() (pure) + generate_user_tasks(db, pregnancy)
  seed.py          # content + test data: python -m app.seed (on a real server only the content)
  routers/         # one file per feature (planning.py + tasks.py + calendar.py = Ismael, pregnancies.py = Hassan)
  schemas/         # Pydantic request/response schemas, one file per feature
alembic/versions/  # migrations (never edit an old one)
tests/             # test_planning.py (pure logic), test_api.py + test_tasks.py + test_calendar.py (use the real db)
```

## Commands (run in backend/)

```
docker compose up --build -d                  # start (use --build after requirements.txt changes)
docker compose exec api alembic upgrade head  # apply migrations
docker compose exec api python -m app.seed    # test data
docker compose exec api pytest                # all tests must pass
docker compose logs api --tail 30             # see errors (e.g. after a 500)
docker compose down                           # stop (add -v to also delete the data)
```

Useful URLs: http://localhost:8000/health, /health/db, /docs (Swagger).
Seed ids: user `11111111-1111-1111-1111-111111111111`, pregnancy `22222222-2222-2222-2222-222222222222`.

## Rules

- **English** in all code, names, comments, docstrings, commit messages and placeholders.
- **Explain how things work**: every file, class and important function gets a short docstring or comment.
- **Small steps**: do one thing at a time and explain it simply. Do not change files outside the task.
- **Never commit or push** unless the user asks. The user makes commits in GitHub Desktop.
- **Branches**: `feature/<name>` (or `fix/`, `docs/`) from `backend-develop`. Merge back when done and all tests pass.
- **Database**: only Ismael creates migrations. Change `app/models.py`, then
  `alembic revision --autogenerate -m "<what changed>"`; give foreign keys a name so `downgrade()` works.
- **Shared files**: `main.py` (only add your own `include_router` line), `requirements.txt`
  (always `name==x.y.z`; tell the team when you add a package; rebuild with `--build`).
- **Tests**: every new function or endpoint gets a test; API tests create and delete their own data.
- **Never commit `.env`** or any secret. Settings come from environment variables.
- **Privacy**: health dates (`due_date`, `last_period_date`, `birth_date`) are encrypted (`EncryptedDate`, needs
  `ENCRYPTION_KEY` in `.env`); push notifications use generic text only; data is deleted about 12 months after the
  due date (`delete_after`, rounded up to the first day of the next month).

## Planning engine (app/planning.py)

- A pregnancy is 280 days, counted from the first day of the last period: `last_period = due_date - 280 days`.
- `days_pregnant = (today - last_period).days` (ValueError before the start); `pregnancy_week = days_pregnant // 7`
- `trimester`: week < 14 -> 1, < 28 -> 2, else 3
- `days_left = max(due_date - today, 0)`; `progress = days_pregnant / 280` in %, max 100
- `task_start` = first day of `week_from`; `task_deadline` = last day of `week_to`
- The week is never stored: it is calculated from today's date on every request.

## Current state

- Tables: `users` (roles: pregnant, buddy, midwife, admin; `consent_at` = when the user accepted the privacy terms, empty = not yet), `pregnancies`, `task_rules` (+ `source_id`, `important`), `user_tasks` (+ `pregnancy_id`, ON DELETE CASCADE; `hidden` = "not for me", `snoozed_until` = "later"; "other date" changes `deadline`), `sources`, `week_info`, `calendar_feeds` (secret token per user, `revoked_at`), `organisations`, `buddy_profiles` (one per user, `helper_type` buddy|midwife, `organisation_id` empty only for an independent midwife, `recognized`, `postal_code`, `help_types`), `availability_slots` (free time slots of a helper: `helper_id` -> buddy_profiles ON DELETE CASCADE, `starts_at`, `ends_at`; check ends_at > starts_at; unique (helper_id, starts_at)), `help_requests` (= a booking of one slot: `pregnant_user_id`, `buddy_id` = the chosen helper, `slot_id`, `type`, `description`, `postal_code`, `status`, `accepted_at`; composite FK (slot_id, buddy_id) -> availability_slots (id, helper_id) ON DELETE RESTRICT, so the slot belongs to that helper and a booked slot cannot be deleted; partial unique index: one slot has at most one 'requested' or 'accepted' booking), `devices` (Expo push token per phone, ON DELETE CASCADE), `notifications` (`kind` task_reminder = one reminder per task per day, or booking_request = a helper got a new booking; `send_on`, `sent_at`, `read_at` = opened in the app; never stores text), `follow_links` (secret token per pregnancy, `name`, `show_timeline`, `show_planning`, `revoked_at`, ON DELETE CASCADE)
- `pregnancies` onboarding fields (screen V01, all optional): `first_child`, `work_situation` (`WORK_SITUATIONS` = employee, self_employed, student, job_seeker, other; the app maps the Dutch words), `municipality` (as typed), `postal_code` (4 digits). "Lives in Brussels" is not stored: use `is_brussels(postal_code, municipality)` in `app/regions.py` (postal code 1000-1299, else one of the 19 municipalities in nl/fr). Hassan adds the fields to GET/POST `/me/pregnancy`.
- `medical_appointments` (screen V23, her own appointments, not the buddy bookings: `kind` = `MEDICAL_APPOINTMENT_KINDS` midwife, gynaecologist, ultrasound, blood_test, other; `starts_at`; `title` and `location` optional, encrypted) and `appointment_questions` (screen V06: `text` encrypted, `asked`). Both per `pregnancy_id`, ON DELETE CASCADE. Endpoints in `routers/medical_appointments.py`.
- `help_request_stats` (anonymous counts only: `month` = first day of the month of the appointment, `region` = 2 digits of the postal code, `help_type`, `status`, `count` >= 0; unique (month, region, help_type, status); no user, helper, slot or foreign key; rows are never deleted). `app/privacy.py` (Hassan) fills it before deleting old `help_requests`.
- Encryption (`app/encryption.py`): `pregnancies.due_date`, `last_period_date` and `birth_date` use the column type `EncryptedDate` (Fernet, stored as text, a normal `date` in Python). Needs `ENCRYPTION_KEY` in `backend/.env` (make one with `Fernet.generate_key()`; never commit or share it in a chat; Azure gets its own key). The database cannot compare or sort these columns. `delete_after` stays a plain date, rounded up to the first day of the next month (`delete_after_date()` in `routers/pregnancies.py`).
- `health_settings` (optional basic settings, one row per user, ON DELETE CASCADE): `allergies`, `conditions`, `note` encrypted with `EncryptedText` (same `ENCRYPTION_KEY`); endpoints GET/PUT `/users/{id}/health-settings` (Hassan).
- Daily job `python -m app.daily_job` (`app/daily_job.py`): plans today's task reminders, sends ONE generic push per user and kind via Expo (`app/push.py`, texts in nl/fr, never health data, optional `EXPO_ACCESS_TOKEN`), deletes devices of removed apps and, first of all, deletes expired data with `delete_expired_data()` (`app/privacy.py`, Hassan). If Expo is down, the error is logged and the notifications are sent the next day. On Azure: a Container Apps Job (later).
- Planned tables: `consents`; full schema in the team doc "Databankschema" (version 3)
- Endpoints: `GET /health`, `GET /health/db`, `GET /pregnancies/{id}/week` (response schema `PregnancyWeek`), `GET /pregnancies/{id}/week-info` (`PregnancyWeekInfo`: user's language, falls back to nl; 404 if no info for that week), `GET /pregnancies/{id}/tasks` (sorted by deadline, with `overdue`), `PATCH /tasks/{id}` (`done`, `hidden` = "not for me", `snoozed_until` = "later", `deadline` = "other date"; only the sent fields change), `POST|DELETE /users/{id}/calendar-feed` (get or revoke the secret link), `GET /calendar/{token}.ics` (open tasks as all-day events on the deadline, no login: the token is the key), `POST /organisations` and `PATCH /buddies/{id}/recognize` (both only admin), `GET /organisations`, `POST /buddies`, `GET /buddies` (Hassan; with `first_name`), `POST|GET /pregnancies/{id}/follow-links`, `DELETE /follow-links/{id}` (revoke), `GET /follow/{token}` (public, only what the woman allowed: week/trimester/progress and/or open tasks; never health dates), `POST /devices` (save or refresh the Expo push token of a phone), `GET|POST /pregnancies/{id}/medical-appointments`, `PATCH|DELETE /medical-appointments/{id}` (`starts_at` needs a time zone; answers are in UTC), `GET|POST /pregnancies/{id}/questions`, `PATCH|DELETE /questions/{id}` (`asked` = crossed out in the app), `GET /me/notifications` (the bell, screen V09: newest first, up to today, `kind` + `task_id` + `read`, never a task title), `POST /me/notifications/read` (all mine as read), `GET /admin/buddies?recognized=false` and `GET /admin/stats` (only role admin, checked on the whole router in `routers/admin.py`; only counts in `app/admin_stats.py`, buddies only, weeks in UTC; never personal data of pregnant women)
- Tasks: `generate_user_tasks()` skips after-birth rules, existing tasks, and passed rules unless `important`. It only flushes: the caller commits. Hassan calls it in `POST /pregnancies`.
- Fixed lists in `app/models.py` (also checked by the database): `HELPER_TYPES` = buddy, midwife; `HELP_TYPES` = groceries, accompaniment, household (`PRACTICAL_HELP_TYPES`, buddies only) + medical_visit (`MEDICAL_HELP_TYPES`, midwives only); a buddy always belongs to a vzw; `HELP_REQUEST_STATUSES` = requested, accepted, declined, done, cancelled (after declined/cancelled the slot is free again). Region = Belgian postal code (4 characters). Example buddy in the seed: user 33333333-..., profile 44444444-..., recognised. The seed also creates the 5 app test accounts of the frontend mock (sarah@, lien@ (no consent), buddy@ (Youssef, 1070), geblokkeerd@ (status blocked, login 403), beheer@voorbeeld.be (Hassan, role admin: nobody can register as admin); password `Wachtwoord12`, public). On a real server (every database host except db/localhost) the seed only loads the content; with the secret `SEED_PASSWORD` it also makes these accounts, with that password.
- Login: every endpoint with personal data needs the JWT token (`get_current_user` in `app/security.py`): 401 without token, 404 (not 403) for the data of another user. Also tasks, week, week-info, follow links, calendar feed (`user_id` in the URL must be the logged-in user) and `POST /devices` (the user comes from the token, no `user_id` in the body). Only public: `/health`, `GET /follow/{token}` and `GET /calendar/{token}.ics` (the secret token is the key).

## Build order (who)

1. Frontend-ready: CORS, schemas, seed, healthcheck, pinned versions, API tests, `sources` + `week_info` (Ismael, done)
2. Create/get pregnancy: `POST /pregnancies`, `GET /pregnancies/{id}` + example data `app/seed_data.py` (Hassan)
3. `week_info` endpoint, tasks and iCal feed (Ismael, done)
4. Buddies, the main goal: organisations, buddy profiles (done, incl. midwives); appointments = time slots + bookings: tables (Ismael, done), endpoints (Hassan): slots (create, list, delete), book, accept/decline, done/cancel; helper types in the database (Ismael, done)
5. When the frontend is ready: login (JWT + Argon2), consents (Hassan); reminders: `devices`, `POST /devices`, daily task reminders in `app/reminders.py` (7 days before the deadline, then every day until done; Ismael, done); sending with Expo Push (Ismael, later)
6. Privacy: encrypt dates (Ismael, done), basic settings, delete after 12 months (Hassan); follow link (Ismael, done); chatbot tables (Ismael + Marwan)
7. Deploy to Azure (together), before the evaluation on 13 January. Login and encryption must be done first.
8. Later: teleconsultation (with Televitas), appointments
