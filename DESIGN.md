# Design

## 1. Interpretation of the brief

- **One warehouse**, a fixed 5×5 grid (columns A–E, rows 1–5). **A1 is the transfer point**, never storage;
  the other **24 cells hold at most one pallet each**.
- **Load** = palletise at A1, then the shuttle moves the pallet to the chosen free cell. **Unload** = the shuttle
  brings the pallet back to A1 and it leaves stock. Both complete immediately; A1 is transient, so it never
  "holds" a pallet in the data.
- **Roles:** Admin (everything), Auditor (read-only + dashboard), Technician (load/unload). Everyone signed in can
  see the map, pallet details and the shuttle. Enforced in the API; the UI only hides what the API would refuse.
- **History:** the dashboard shows, for each of the last 7 days, how many locations were occupied and free.

## 2. Architecture

```
React (Vite, TS) ──JWT──▶ Django REST Framework ──raw SQL──▶ SQLite (local) / PostgreSQL (hosted)
  pages → hooks → services/http.ts      views → services → repositories
```

- **UI:** feature folders (`warehouse`, `dashboard`, `shuttle`, `uam`, `auth`, …). One HTTP client
  (`services/http.ts`) adds the token, refreshes once on 401, signs out if refresh fails, toasts on 403, and drives
  the global loader. Server state is fetched per page (`useAsync`); no global store.
- **API:** thin views declare the permission they need; services hold the rules and transactions; repositories
  hold all SQL, always parameterised. Django models exist for schema and migrations; application reads/writes use
  raw SQL (a project rule).
- **Auth:** username/password → JWT access (15 min, memory only in the UI) + refresh (12 h, `sessionStorage`,
  rotated and blacklisted on use/logout). Bearer tokens, so CSRF does not apply; CORS limited to the UI origin.

## 3. Data model

```
accounts_user ─< iam_user_role >─ iam_role ─< iam_role_permission >─ iam_permission >─ iam_module
wh_location (24 rows: A2…E5, never A1)  ─<  wh_pallet  >─ accounts_user (loaded_by, unloaded_by)
wh_shuttle
```

- Every table has `created_at/by`, `updated_at/by`; master tables have `is_active`. Nothing is hard-deleted.
- **Access (RBAC):** users get permissions only through roles; several roles per user; roles are flat; no
  direct user permissions (Django's `user_permissions`/`groups` links are removed). A permission counts only if
  the user, role, permission and its module are all active. Checked against the database on **every** request.
- **`wh_location`** has CHECK constraints (column A–E, row 1–5, code ≠ A1). Because A1 is not a row, a pallet
  can never reference it.
- **`wh_pallet`** is one stay of a pallet in a location: `loaded_at/by`, and `unloaded_at/by` once it leaves.
  Partial unique indexes over *stored* pallets (`unloaded_at IS NULL`) guarantee **one pallet per location, unique
  pallet number and unique barcode among stored pallets**, even when two requests race. After unloading, the same
  number/barcode may be loaded again.

## 4. Workflows and permissions

| Action | Who | Rules |
|---|---|---|
| View map, pallet details, shuttle | all roles | map polls every 3 s (requirement: within 5 s) |
| Load | Technician, Admin | all fields required; quantity a whole number 1–1,000,000; destination A2–E5, active and free; pallet number and barcode not used by a stored pallet |
| Unload | Technician, Admin | request names the location **and the pallet id the user saw**; one conditional UPDATE succeeds only if that pallet is still stored there |
| Dashboard | Auditor, Admin | current counts, 7-day chart, recent activity, searchable pallet table |
| Users, roles | Admin (`users.*`, `roles.*`) | create users, set/reset passwords, assign Auditor/Technician (multiple allowed), deactivate to remove access |

**Safeguards in user administration:** the last active Admin cannot be deactivated or lose the role; users cannot
change their own roles or deactivate themselves; nobody edits the permissions of a role they hold; the Admin role
always holds every permission; system roles cannot be deactivated; the modules needed to manage access cannot be
deactivated. Deactivation takes effect on the next request (no permission caching).

## 5. Validation and failure handling

- Input validated by serializers (types, ranges, lengths, A1–E5 pattern); business rules in services.
- One error shape: `{"detail", "errors"}`. 400 invalid input, 401 not signed in, 403 not allowed, 404 missing,
  409 conflict (occupied cell, duplicate barcode/number, stale unload, protected-role rules).
- **Races:** friendly pre-checks give clear messages; the database constraints are the real guarantee, and a lost
  race returns 409 with a specific message.
- **Stale screens:** unload checks the pallet id; the map refreshes after every operation and every 3 s.
- **UI:** every data card has loading (skeleton), empty and error-with-retry states; buttons are disabled while
  submitting; success and failure are toasts or inline messages; destructive actions ask for confirmation.
- Login uses one generic message for unknown user, wrong password and inactive account (no account enumeration)
  and is rate-limited.

## 6. The history chart

For each of the last 7 days (today included), the value is **the number of pallets stored at the end of that day**
in `Asia/Kolkata` time; for today it is "now". Free = 24 − occupied. It is derived from pallet stays
(`loaded_at ≤ t < unloaded_at`), so history and the live map always agree; today's bar equals the map.
**Sample history:** `seed` loads 20 sample pallets spread over the past 7 days and unloads about a third of them
30 hours later, so the chart moves. It runs once per database (it skips if sample pallets exist) and only uses
free cells. Real loads and unloads made afterwards appear in the chart immediately.

## 7. Assumptions

- Quantity is a whole number of units per pallet (1–1,000,000).
- **Pallet number:** 3–30 letters, digits or hyphens, stored upper-case (e.g. `PLT-261129-01`), so `plt-1` and
  `PLT-1` count as the same pallet. **Barcode:** 8–18 digits, covering EAN-8, UPC-A, EAN-13, GTIN-14 and SSCC-18;
  the check digit is not verified. **Item name:** up to 120 letters, digits, spaces and `. , & ( ) / ' % + -`.
- Other inputs: usernames 3–30 of `A–Z a–z 0–9 @ . + - _`; person names up to 50 letters, spaces, `' . -`;
  role/module/permission names up to 100 characters; descriptions up to 255, without `< >` or control characters.
  The UI applies the same limits (`src/utils/validation.ts`), but the API serializers are the real check.
- One shuttle is seeded; its status and battery are read-only data, as the brief allows.
- "Remove user access" = deactivate (keeps history and audit columns intact).
- Capacity alert at ≥ 90% occupancy (unrounded); "near capacity" from 75%.

## 8. Trade-offs

- **Raw SQL repositories** instead of the ORM for application data: explicit queries and a clear layer, at the
  cost of more code. Models still define the schema and migrations.
- **Polling** (3 s) instead of WebSockets: simple and meets the 5-second requirement.
- **Permission lookup on every request** instead of caching: changes apply immediately; one indexed query per request.
- **Configurable RBAC** (roles, modules, permissions editable in the UAM screens) is more than the brief requires;
  the three required roles are seeded as protected system roles.

## 9. Deferred work

Shuttle movement simulation and battery changes; push updates; pallet move between locations; audit-log screen;
password self-service; i18n.
