# AI usage

## Tools

- **ChatGPT (OpenAI):** planning and understanding, before and alongside coding:
  - breaking the brief down into components (map, load/unload, shuttle, dashboard, access management) and
    listing the deliverables;
  - understanding the architecture: the layered Django API (views → services → repositories), the React
    feature folders, JWT authentication and role-based access;
  - writing the prompts and project rule documents I gave Claude Code;
  - drafting the first version of the README files.
- **Claude Code (Anthropic, Claude Opus model) in VS Code:** the main coding agent for this project:
  implementation, tests, debugging, documentation, and running the app and tests locally.
- Plugins used inside Claude Code: *napkin* (a per-repo notes file of lessons learned), *ponytail* (keeps
  changes minimal), *Playwright* (browser checks), and a data-visualisation guideline with a colour validator.

## How the work was split

**My part:**
- Broke the brief into components and worked out the architecture with ChatGPT, then turned that into prompts
  for Claude Code.
- Wrote the project rules the agent had to follow (`CLAUDE.md` and rule files for backend, frontend, database,
  security and design), including the final access-control decisions.
- Supplied the design spec (`design.md`) and the login assets (logo, illustration, loader SVG).
- Took the product decisions: one UAM module with tabs, a topbar with a profile menu, centred modals, Recharts,
  realistic sample data, and PostgreSQL for hosting.
- Reviewed every screen in the browser and asked for corrections.

**Claude Code's part:**
- Wrote most of the code in both repositories: Django models, migrations, repositories, services and views; the
  React pages and components; the backend tests and the Playwright suite.
- Ran the tests, started both servers and fixed what failed.
- Completed the README files from the ChatGPT drafts, using the actual commands and test results.

I am responsible for all of it and can explain any part.

## How outputs were checked

- **Backend:** `python manage.py test iam warehouse` — 64 tests (authentication, role-based access, user and role
  administration, load/unload rules, history day boundaries, seed idempotency, a two-thread race on one cell).
  Run after every backend change.
- **End to end:** `npm test` (Playwright, Chromium) — 5 tests against the running UI and API.
- **API smoke script:** 61 checks calling every endpoint as admin, auditor, technician, a multi-role user and a
  deactivated user, comparing status codes.
- **Visual:** screenshots of every page at desktop and phone width, inspected before accepting a UI change.
- **Database:** schema inspected in `psql` (identity keys, TIMESTAMPTZ, foreign keys, partial unique indexes);
  seed run twice to confirm it does not duplicate.

## Concrete corrections found during verification

- **No direct user permissions:** a test found that Django's default user model still created
  `user_permissions`/`groups` tables, which contradicts "no direct user permissions". They were removed from the
  model.
- **Compatibility:**
  - Django 6 refused the local PostgreSQL 14, so the project moved to Django 5.2 LTS.
  - SQLite cannot parse `INSERT … SELECT … ON CONFLICT` without a `WHERE`.
  - The history query used PostgreSQL-only `unnest`; it was made portable.
- **Bugs caught by Playwright:**
  - The login rate limit (10/min) broke a normal test run, so test tokens are reused and the limit was raised
    to 30/min.
  - Two dialogs shared one hard-coded element id, giving the load form the wrong accessible name.
- **Chart colours:** the validator showed the design's red/green pair is not distinguishable for some
  colour-blind users, so the chart shows occupied (red) against a neutral grey track instead of green.
- **Permissions:** the brief limits the dashboard to Auditor and Admin, but the first seed gave Technicians
  dashboard access. A data migration removes it from existing databases.
- **Setup mistakes:**
  - A server started from a terminal with old exported settings was still using the wrong database; the map
    returned 500 until this was found.
  - The demo seed first left existing accounts untouched; the brief needs it to *create or update* them from
    `EVAL_*`, so it now resets the password and re-activates the account.

## Remaining uncertainty

- The hosted deployment is checked separately from local runs; free-tier sleep can make the first request slow.
- Concurrency is tested for loading (database constraints); other admin races rely on row locks, which SQLite does
  not have.
- The UI has not been tested with a screen reader; keyboard use and labels were checked through Playwright's
  role-based selectors only.
