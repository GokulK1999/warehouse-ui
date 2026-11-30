# AI usage

## Tools

- **Claude (Anthropic), in claude.ai chat:** planning, code, tests, debugging, deployment guidance and documentation drafts. One account was used for most of the work. A second account was used for one review session and for the deployment and Playwright work, after the user pasted the earlier conversation in for context.
- **The Claude desktop app's folder access:** in that second session, Claude read both repositories directly (git status and history, source files, notes) to check for gaps and secrets, and to write tests against the real code. It changed and committed no files. It also fetched the hosted `/health/` endpoints over HTTPS.
- **No other AI tools.** Editor: VS Code.

Claude wrote most of the code from memory and couldn't run it. Django 6.1, DRF 3.18, React 19, Vite 8 and TypeScript 7 are newer than its training data, so nothing was treated as correct until it was run here.

## Work split

- **Claude:** proposed the design decisions (logged in `notes/decisions-log.md`) and wrote the models, services, views, tests, seed command, React components, Playwright suite and these documents.
- **The user (me):** created every file and ran every command. I questioned or approved each decision before it was applied, did all the browser testing, created the hosting accounts, and handled every secret. Passwords and connection strings were entered directly into the shell or Vercel, never into committed files.

## How outputs were checked

- **Backend:** after each stage I ran `python manage.py check`, `makemigrations`/`migrate`/`sqlmigrate` and `python manage.py test`. The suite grew to 50 passing tests. I inspected the partial indexes in `sqlite_master`, confirmed `has_select_for_update` is False on SQLite, ran the seed twice on a fresh database (the second run created 0 pallets), and called the login and dashboard endpoints over HTTP. The history matched a hand calculation (2, 4, 6, 7, 8, 8, 8).
- **Frontend:** I ran `npm run build` (`tsc --noEmit` and a Vite build) after each stage, then went through a checklist in the browser for each stage. The checklists covered every role, wrong password, duplicate load, unload confirmation, a two-window live update, the auditor's read-only view, direct-URL route guards and a narrow screen.
- **Deployment:** `/health/` returned ok on the hosted API, and all three demo accounts signed in on the hosted UI, with load, unload, dashboard and user pages working.
- **Playwright:** 14 tests passed twice in a row against the local UI and API. The JSON report was checked: 14 expected, 0 unexpected, 0 skipped.

## Concrete corrections

1. **CSS lost:** new styles replaced the existing stylesheet instead of being appended, which removed the base CSS. A complete stylesheet replaced it.
2. **Dialogs never opened:** under React StrictMode's double mount, `Dialog.tsx` called `close()` in an effect cleanup, which closed the dialog instantly. The cleanup was removed.
3. **Ambiguous dates:** locale-dependent timestamps such as "23/11/2026" were changed to an explicit en-IN format ("23 Nov 2026, 09:00 am").
4. **A wrong prediction:** Claude predicted 45 backend tests at one stage; the real count was 43. It also wrongly guessed that the CSS wasn't loading, which a screenshot disproved.
5. **Deployment slips:**
   - a connection string was pasted three times into one shell variable; it was re-entered and checked with a count
   - the database password showed up in error output twice; it was reset both times
   - a duplicate Vercel project was created and then deleted
   - a `VITE_` variable had been stored as a Vercel "Secret"; it was recreated as Config, because it is public by design
6. **Test setup slips:** the Playwright files were first created in the wrong folder, and the editor showed errors until `e2e` was added to `tsconfig.json`.

## Remaining uncertainty

- **Concurrency on Postgres:** the row-lock path (`select_for_update`) has only been exercised through the hosted app under light manual use. The concurrency tests ran on SQLite, where the partial unique indexes are the only safeguard.
- **Hosting behaviour:** cold-start times and free-tier limits (Vercel Hobby, Neon Free) are as documented by the providers on 30 Nov 2026 and may change.
- **Hosted test coverage:** the Playwright suite has been run locally only, on purpose, so that it doesn't add test data to the hosted demo.