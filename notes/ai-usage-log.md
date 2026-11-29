# AI usage log (draft for AI_USAGE.md)

- Stage 0: Claude read the brief and proposed open decisions and a schedule. User checked tool versions and created the repos.
- Claude advised Python 3.12. Claude decided A1-A5 (now D1-D5) at the user's request, based on the brief.
- Unverified so far: claim that SQLite ignores `select_for_update`. To be tested in Stage 1.
- Python 3.12.16 installed via Homebrew (compiled from source on Intel Mac, ~17 min). Created venv in warehouse-api; installed Django 6.1.3 and DRF 3.18.3 (versions as resolved by pip).
- User decisions and actions: checked Python/Node versions, created both repos, set up git identity with a private noreply email, installed Python 3.12 and VS Code extensions, and questioned or approved each design choice before it was applied.
- Stage 1 part 1: Claude wrote models and settings edits from memory; verified by the user's real check/makemigrations/migrate/sqlmigrate output (all passed). User verified the partial indexes in sqlite_master. User skipped the paper ER exercise.
- Stage 1 part 2: Claude wrote services.py and tests from memory. User ran them: 12 tests passed. User verified has_select_for_update is False on SQLite.
- Stage 2 part 1: Claude wrote auth, permissions, views, urls and API tests from memory (DRF 3.18 / Django 6.1 newer than Claude's knowledge). Not verified until the user's test output.
- Stage 2 part 2: Claude wrote user-admin endpoints, dashboard endpoint, history calculation and tests from memory. User ran the tests: 43 passed (Claude had predicted 45; the prediction was a miscount).
- Stage 3: Claude wrote the seed command, health view, env settings, CORS config, evaluation.json and tests from memory. User ran the tests (50 passed), ran migrate and seed_demo twice on a fresh temp database (second run created 0 pallets), and called the login and dashboard endpoints over HTTP; history matched the hand calculation.
- Stage 4 part 1: Claude wrote the Vite/React/TS setup, API client, auth context and login page from memory. User ran `npm run build` (passed), then tested in the browser against the real API: wrong password gave 401, correct login gave 200, logout gave 204, refresh kept the session, PORT=5199 worked. Claude wrongly guessed the CSS was not applying (it was fine; the screenshot showed it styled).
- Stage 4 part 2: Claude wrote the map, polling, load and unload dialogs from memory. Results to be added after the user runs the build and browser checks.