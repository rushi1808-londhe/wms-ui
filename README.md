# Warehouse Management System (WMS)

A small warehouse management application: a 5×5 warehouse floor (A1 = transfer point, 24 storage locations),
pallet load/unload through a shuttle, a shuttle status page, an auditor dashboard with 7-day occupancy history,
and role-based user access management.

- **UI (this repository):** React 19 + TypeScript + Vite. Charts: Recharts. Tests: Playwright.
- **API:** Django 5.2 + Django REST Framework, JWT authentication, raw-SQL repositories.
  Repository: https://github.com/rushi1808-londhe/wms-api (submitted commit `c2089cb839a6dc596ec82cc3bcb4f7fd519dc5a9`) ·
  setup: [API README at that commit](https://github.com/rushi1808-londhe/wms-api/blob/c2089cb839a6dc596ec82cc3bcb4f7fd519dc5a9/README.md)
- **Hosted:** UI https://wms-ui-eta.vercel.app · API https://wms-api-znir.onrender.com (health: `/health/`) ·
  login https://wms-ui-eta.vercel.app/login
- **Hosting:** UI on Vercel, API on Render (free plan, Ohio), PostgreSQL on Neon (us-east-2).
- **Design and decisions:** [DESIGN.md](DESIGN.md) · **AI usage:** [AI_USAGE.md](AI_USAGE.md)

## Demo accounts

| Role | Username | Can do |
|---|---|---|
| Admin | `demo_admin` | everything, including user and role administration |
| Auditor | `demo_auditor` | read-only: map, pallets, shuttle, dashboard |
| Technician | `demo_technician` | map, pallets, shuttle, load and unload |

Hosted passwords are submitted separately and are not stored in either repository. Locally, the API's
`python manage.py seed` creates or updates these accounts from the `EVAL_*` variables you supply.

## Supported runtimes

- Node.js **20.19+** (tested 22.23), npm 10.
- Python **3.12** for the API (see the API README).
- Chromium via Playwright for the end-to-end tests.

## Run locally

Start the API first (full instructions in the [API README](https://github.com/rushi1808-londhe/wms-api/blob/c2089cb839a6dc596ec82cc3bcb4f7fd519dc5a9/README.md)):

```bash
# in the API repository
python3.12 -m venv .venv && source .venv/bin/activate && pip install -r requirements.txt
export SQLITE_PATH=./db.sqlite3 CORS_ALLOWED_ORIGINS=http://localhost:5173
export EVAL_ADMIN_USERNAME=demo_admin EVAL_ADMIN_PASSWORD='<choose>' \
       EVAL_AUDITOR_USERNAME=demo_auditor EVAL_AUDITOR_PASSWORD='<choose>' \
       EVAL_TECHNICIAN_USERNAME=demo_technician EVAL_TECHNICIAN_PASSWORD='<choose>'
python manage.py migrate --noinput && python manage.py seed
python manage.py runserver 127.0.0.1:8000 --noreload
```

Then this UI:

```bash
npm install
API_BASE_URL=http://127.0.0.1:8000 npm start      # http://localhost:5173 (HOST and PORT honoured)
npm run build                                       # type-check + production build
```

### UI environment variables

| Name | Purpose |
|---|---|
| `VITE_API_BASE_URL`, `API_BASE_URL`, `REACT_APP_API_BASE_URL` | API address, root (`http://host:8000`) or `/api`; first one set wins. Default `http://127.0.0.1:8000`. |
| `HOST`, `PORT` | Dev server address for `npm start` (default `localhost:5173`). |
| `UI_BASE_URL` or `BASE_URL` | UI address the Playwright tests open. |
| `EVAL_{ADMIN,AUDITOR,TECHNICIAN}_{USERNAME,PASSWORD}` | Credentials the tests sign in with (same values given to the API seed). |
| `PLAYWRIGHT_JSON_OUTPUT_FILE` | When set, a full JSON report is written there (in addition to the list output). |

See `.env.example`. Real shell variables win over `.env`.

## End-to-end tests

The suite runs against an already running UI and API; it starts no server.

```bash
npx playwright install chromium      # once
UI_BASE_URL=http://localhost:5173 API_BASE_URL=http://127.0.0.1:8000 \
EVAL_ADMIN_USERNAME=… EVAL_ADMIN_PASSWORD=… EVAL_AUDITOR_USERNAME=… EVAL_AUDITOR_PASSWORD=… \
EVAL_TECHNICIAN_USERNAME=… EVAL_TECHNICIAN_PASSWORD=… \
PLAYWRIGHT_JSON_OUTPUT_FILE=playwright-report.json npm test
```

| Test | Checks |
|---|---|
| technician loads then unloads a pallet | Load dialog → success message → cell shows Occupied with the pallet number → Unload with confirmation → cell is Free again |
| occupied destination and duplicate barcode are rejected | API returns 409 for an occupied cell; the UI shows the server's duplicate-barcode message in the dialog |
| auditor sees no load/unload controls and the API refuses the call | No Load/Unload buttons in the UI; direct API load and unload as auditor return 403 |
| technician is refused the dashboard | No Dashboard link; `/dashboard` shows Access denied; API returns 403 |
| a second session sees a change within 5 seconds | An auditor's open map shows a pallet loaded by another session within 5 s |

Data: tests use the seeded accounts, pick free cells at run time, create pallets numbered `E2E-…` and unload
them afterwards, so the suite can be repeated. Unloaded test pallets stay in history, as real unloads do.

**Last recorded run (2026-11-28, fresh clone of both repositories, empty SQLite database, Chromium, Node 22,
Python 3.12):** `npm test` → **5 passed, 0 failed, 0 skipped**, exit code 0; the JSON report agreed. A second run
against the same database also passed 5/5 and left no test pallet stored.

**Hosted run (2026-11-29, against the URLs above, hosted demo accounts):** `npm test` → **5 passed**.

API tests in the same session: `python manage.py test iam warehouse` → 66 passed on PostgreSQL 18; 65 passed +
1 skipped (the PostgreSQL-only race test) on SQLite.

## Known limitations

- The shuttle is read-only (status and battery come from the database); no hardware or movement simulation, as allowed.
- The map polls every 3 seconds; there is no push channel.
- Login is rate-limited to 30 attempts per minute per IP.
- The hosted API (Render free plan) sleeps after 15 minutes idle; the first request then takes up to about a minute,
  and each login takes about 2 s (password hashing on a small CPU).
