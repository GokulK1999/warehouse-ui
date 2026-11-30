# Design

## Interpretation of the brief

- **Floor.** 25 fixed locations A1–E5. A1 is the transfer point. It is shown and clickable, but it never stores a pallet and is not counted as storage, so capacity is 24.
- **Load.** One request represents palletisation at A1 plus the shuttle transfer. It creates a pallet record at the chosen storage location immediately.
- **Unload.** One request moves the pallet back to A1, where it leaves stock. The pallet row is kept and stamped with `unloaded_at` and `unloaded_by`; nothing is deleted. A1 stays a transient point with no tray-clear step.
- **Roles.** The admin passes every role check. Technicians do stock operations. Auditors are read-only plus the dashboard. "Remove user access" means **deactivate**, which is reversible and keeps the history that references the user.
- **Assignable roles.** Admins assign only auditor or technician roles, as the brief says. Admin accounts can't be changed through the API. That makes self-lockout and "no admin left" impossible by construction.

## Architecture

```
Browser: React 19 + TypeScript SPA (Vite)        UI on Vercel (static)
   │  HTTPS, JSON, header "Authorization: Token <key>"
   ▼
Django 6.1 + DRF 3.18                            API on Vercel (Python function)
   │  accounts app: User(role), login/logout/me, user admin, role permissions
   │  warehouse app: models, services (load/unload rules), map/dashboard/shuttle views, seed_demo
   ▼
PostgreSQL (Neon, hosted)  |  SQLite (local, SQLITE_PATH)
```

- **Authentication:** DRF token auth, because the UI and API are on different origins, so cookies plus CSRF across sites would add complexity. Logout deletes the token on the server.
- **Server rules:** business rules live in `warehouse/services.py`, and views stay thin. Each service error carries its HTTP status.
- **Frontend libraries:** none for UI components, routing or charts. Routing uses the URL hash (`#/map`, `#/shuttle`, `#/dashboard`, `#/users`). Dialogs are native `<dialog>`. The chart is hand-drawn SVG.

## Data model

| Model | Key fields | Rules |
|---|---|---|
| `User` (custom) | `username`, `role` (admin / auditor / technician), `is_active` | Usernames unique, ignoring case (checked in the app) |
| `Location` | `code` (A1–E5), `column`, `row`, `is_transfer_point` | 25 rows, created by the seed |
| `Pallet` | `pallet_number`, `barcode`, `item_name`, `quantity`, `location`, `loaded_at`/`by`, `unloaded_at`/`by` | **Partial unique indexes over in-stock pallets** (`unloaded_at IS NULL`): one pallet per location, unique pallet number, unique barcode. Quantity > 0 (check constraint). Foreign keys use `PROTECT`. |
| `Shuttle` | `identifier`, `status`, `battery_percent` | Battery ≤ 100 (check constraint). Read-only in the app. |

A pallet is "in stock" while `unloaded_at` is empty. History is calculated from these timestamps rather than stored separately.

## Permissions

| Action | Technician | Auditor | Admin |
|---|:-:|:-:|:-:|
| Map, pallet details, shuttle | ✓ | ✓ | ✓ |
| Load / unload | ✓ | – | ✓ |
| Dashboard | – | ✓ | ✓ |
| User administration | – | – | ✓ |

These rules are enforced by DRF permission classes on every endpoint. The UI mirrors them by hiding navigation links and buttons, and by showing "no access" on a forbidden URL, but that's only a convenience. Backend tests and the Playwright suite both call the API directly and check the 401/403 responses.

## Validation and failure handling

- **Load input:** pallet number (≤ 50), barcode (≤ 100) and item (≤ 200) are required and trimmed. Comparisons are case-sensitive. Quantity is a whole number from 1 to 1,000,000. The destination must exist and must not be A1. The dialog offers only free locations, but the server re-checks everything.
- **Conflicts (409):**
  - the location is already occupied
  - the pallet number or barcode is already in stock
  - unloading an already-empty location
- **Races:** two people loading the same cell at once are stopped by the partial unique indexes. The loser gets a 409 ("just taken by another operation"), and the next poll shows the true state. On Postgres, `select_for_update` also locks the location row. SQLite has no row locks, so locally the indexes alone guarantee correctness.
- **Status codes:** 400 invalid input, 401 not signed in, 403 wrong role, 404 unknown location, 409 state conflict. The UI shows field errors under the matching input and a summary line. Any 401 signs the user out.
- **Unload** needs a confirmation step, because it removes the pallet from stock.
- **Passwords:** 12–128 characters, no whitespace, plus Django's validators. A reset signs the target user out everywhere. A deactivated user's token stops working immediately.
- **Network failure:** the map keeps the last known state and shows a "Connection problem" banner. A request counter drops slow responses that arrive after newer ones.
- **Readiness:** `/health/` needs no login and runs `SELECT 1`. It returns 503 if the database can't be reached.

## Live updates

The map polls `/api/locations/` every 3 s, and the dashboard and shuttle pages poll every 5 s. Polling pauses while the browser tab is hidden and refreshes when it becomes visible again. The user's own actions refresh the view immediately. This meets the "within five seconds" requirement without WebSockets, which serverless hosting doesn't suit. A Playwright test checks the 5-second bound.

## Historical occupancy chart

- **What one bar means:** the number of occupied storage locations at the **end of that day** in Asia/Kolkata, 23:59:59.999999. That's every pallet loaded by then and not yet unloaded. Each bar also shows free = 24 − occupied. **Today's bar is as of now**, so it always equals the current count.
- **Where the values come from:** they're calculated on each request from `loaded_at` and `unloaded_at`, and A1 is never counted.
- **Sample history:** `seed_demo` creates 12 real pallet rows (`DEMO-001`…`012`), back-dated 1–6 days with loads at 09:00 and unloads at 15:00 local time. On a freshly seeded database, the chart reads **2, 4, 6, 7, 8, 8, 8**, with 8 pallets in stock and 4 recently unloaded. This was calculated by hand and is asserted by a backend test.
- **How it relates to current state:** the history is made of ordinary pallet rows, so it stays consistent with the map. From then on, every load and unload becomes part of the history. The hosted database was seeded on 30 Nov 2026, so its window moves forward with real time.

## Seeding and setup

`seed_demo` reads the six `EVAL_*` variables and creates or updates the three demo accounts. If a password changed, it revokes that account's old sessions. It creates the 25 locations and the shuttle (`SHUTTLE-01`, idle, 87%) only if they're missing, and skips demo pallets that already exist. Re-running it never duplicates accounts and never deletes non-demo data. No destructive reset command is offered.

## Testing strategy

- **Backend:** Django tests (50) cover services, the race and constraint paths, permissions per endpoint, user admin, the history calculation and the seed's re-run behaviour.
- **End to end:** Playwright (14 tests) drives the real UI against the real API: workflows, roles in the UI and API, the cross-session update and the dashboard against API figures. It's data-independent and cleans up after itself. Details are in README.md.

## Trade-offs

- **Polling** is simpler and stateless; the cost is extra requests and up to 3 s of delay.
- **No UI, chart or router libraries:** fewer dependencies and every line is explainable; the cost is more hand-written CSS and SVG, and fewer ready-made features.
- **Token in localStorage** keeps a cross-origin setup simple; the cost is that an XSS bug could read the token, which a cookie-based design would avoid.
- **Deactivate instead of delete** keeps the audit trail; the cost is that usernames stay reserved.
- **Admins are immutable through the API**, which keeps things safe; the cost is that there's no in-app way to promote or demote an admin.
- **Serverless hosting** is free with no server to manage; the cost is cold starts.

## Deferred work

- Token expiry, login rate limiting, and an audit log of admin actions
- Pagination and search for large pallet histories
- Shuttle status editing and simulation (out of scope in the brief)
- Push updates (SSE or WebSockets) instead of polling
- Admin role management with a "last admin" safeguard