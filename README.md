# Warehouse Management System (UI)

A small warehouse management application: a 5×5 floor (A1 is the transfer point, the other 24 cells are storage), pallet load and unload by technicians, a read-only auditor dashboard with 7-day occupancy history, a shuttle status page, and user administration for admins. React + TypeScript frontend (this repository) and a Django REST Framework API.

## Links

| | |
|---|---|
| UI repository | https://github.com/GokulK1999/warehouse-ui |
| API repository | https://github.com/GokulK1999/warehouse-api (setup: [API README](https://github.com/GokulK1999/warehouse-api#readme)) |
| Hosted UI / browser login | https://warehouse-ui-pearl.vercel.app |
| Hosted API | https://warehouse-api-lovat.vercel.app (health: `/health/`) |
| Design and decisions | [DESIGN.md](DESIGN.md) |
| AI workflow and verification | [AI_USAGE.md](AI_USAGE.md) |
| Working notes (decision and AI logs) | [notes/](notes/) |

## Demo accounts

`demo_admin`, `demo_auditor`, `demo_technician`. Hosted passwords are supplied in the submission form only. Locally, the passwords are whatever you set in the `EVAL_*` variables (see below).

## Supported runtimes

- Node.js 20.19+ or 22.12+ (required by Vite 8; `engines` in package.json)
- Python 3.12 for the API
- Chromium, installed through Playwright, for the tests

## Run locally

**1. Start the API** (full details in the [API README](https://github.com/GokulK1999/warehouse-api#readme)):

```bash
cd warehouse-api
python3.12 -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
export EVAL_ADMIN_USERNAME=demo_admin EVAL_ADMIN_PASSWORD='<choose-one>'
export EVAL_AUDITOR_USERNAME=demo_auditor EVAL_AUDITOR_PASSWORD='<choose-one>'
export EVAL_TECHNICIAN_USERNAME=demo_technician EVAL_TECHNICIAN_PASSWORD='<choose-one>'
python manage.py migrate --noinput
python manage.py seed_demo
python manage.py runserver 127.0.0.1:8000 --noreload
```

**2. Start the UI:**

```bash
cd warehouse-ui
npm install
npm start            # http://127.0.0.1:5173 by default
```

## Environment variables

| Variable | Used by | Meaning |
|---|---|---|
| `VITE_API_BASE_URL`, `REACT_APP_API_BASE_URL`, `API_BASE_URL` | UI | API base URL; the first one set wins. Read when the dev server starts or the build runs. Default `http://127.0.0.1:8000`. |
| `HOST`, `PORT` | UI dev server | Default `127.0.0.1` and `5173` (strict port). |
| `UI_BASE_URL` or `BASE_URL` | tests | The UI under test. Default `http://127.0.0.1:5173`. |
| `API_BASE_URL` | tests | API used for setup, clean-up and direct permission checks. |
| `EVAL_ADMIN_USERNAME` / `_PASSWORD`, `EVAL_AUDITOR_…`, `EVAL_TECHNICIAN_…` | API seed and tests | Demo credentials. Never committed. |
| `PLAYWRIGHT_JSON_OUTPUT_FILE` | tests | JSON report path. Default `e2e-results/results.json`. |

See [.env.example](.env.example). Values there are placeholders.

## Tests

With the API and UI running and the same `EVAL_*` variables exported:

```bash
npx playwright install chromium   # once
npm test                          # = playwright test (Chromium, non-interactive)
```

The suite starts no servers itself. It runs one worker, because the tests share one database. It is repeatable on any database state: it reads free locations from the API, uses unique pallet numbers and usernames on every run, and unloads what it loaded even when a test fails.

**Coverage:**
- **Sign-in:** wrong-password message, per-role navigation, sign-out.
- **Stock operations:** load with details shown, duplicate pallet rejected, quantity validation, confirmed unload.
- **Live updates:** a change made in another session appears within 5 s.
- **Roles:** auditor read-only UI and route guards; the backend's 401/403 responses checked directly.
- **Dashboard:** figures match the API, and the chart has 7 bars.
- **Shuttle:** shows the values stored in the database.
- **User admin:** create a user, the user signs in, deactivation ends access.

**Recorded results (30 Nov 2026, local UI + API on SQLite):** 14 passed, 0 failed, 0 skipped (1.1 min). A second consecutive run on the same database also passed 14/14 and wrote the JSON report to `PLAYWRIGHT_JSON_OUTPUT_FILE`. The API's own suite is `python manage.py test` (50 tests, passing).

## Known limitations

- **Free-tier cold starts:** the hosted API (a Vercel function) and the database (Neon, which scales to zero) sleep when idle, so the first request after a pause can take a few seconds.
- **Hosted chart:** the hosted history was seeded on 30 Nov 2026. After that, the 7-day chart reflects real operations, so its values move as days pass (see DESIGN.md).
- **Sessions:** tokens don't expire, are kept in browser localStorage, and there's no login rate limiting.
- **Admin accounts:** they can't be created, demoted or changed through the UI or API by design. The API's password-reset endpoint does allow one admin to reset another admin's password; the UI hides that action.
- **Live updates use polling** (every 3 s on the map, every 5 s on the dashboard and shuttle), not push.
- **Test traces:** the Playwright suite leaves deactivated `e2e_*` users, and test pallets in the "Recently unloaded" list, as harmless traces.
- **Hosting plan:** Vercel Hobby is for non-commercial use, which fits this assessment.

## Libraries and attribution

No templates, starter kits or other people's code were used. The Django project was created with `django-admin startproject` and the Vite configuration was written by hand; everything else was written for this assessment with AI assistance (see [AI_USAGE.md](AI_USAGE.md)).

- **API:** Django, Django REST Framework (token auth), django-cors-headers, dj-database-url, psycopg. Versions are pinned in `requirements.txt`.
- **UI:** React, Vite, TypeScript, and Playwright for the tests. Versions are in `package.json`. No UI component, chart or router libraries are used.
- **Hosting:** Vercel (UI and API, Hobby plan) and Neon (PostgreSQL, Free plan).