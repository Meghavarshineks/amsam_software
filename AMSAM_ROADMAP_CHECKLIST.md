# Amsam Agency ERP — Master Roadmap & Testing Checklist

> **Golden Rule:** Test **every** change (queries, P&L fixes, Railway migration, backups, API auth, and web portal) on **`amsam-dev`** FIRST. Never run untested changes directly on the customer's **`amsam-prod`** database.

---

## 1. GitHub Repository Setup
- [x] Create `.gitignore` excluding `node_modules/`, `dist/`, `dist-electron/`, `frontend/dist/`, `.env*`, `Invitation/`, logs, and OS/editor files
- [x] Initialize Git repository on `main` and configure local author (`Meghavarshineks`)
- [x] Push initial commit (`40c4e5d`) to `https://github.com/Meghavarshineks/amsam_software`
- [ ] Push future changes to GitHub regularly (double-check `.env` is never committed)

---

## 2. Profit & Loss Fixes (Tab 17 & Dashboard)
> **Test with `amsam-dev` before deploying to prod!**

Current issue: Sales are filtered to the selected period (e.g. August 2026), **but purchase cost rate is averaged across ALL recorded purchases from the beginning (including later months)**. Also, `Cost of Goods Sold` and `Net Profit` cards show unrounded floating-point decimals.

- [ ] Decide costing rule for period-filtered P&L:
  - [ ] Option A: Strict period average (purchases inside selected period only, with fallback if zero purchases in that period)
  - [ ] Option B: Latest purchase cost rate active on/before each sale date
- [ ] Confirm whether supplier discount campaigns (`discountedAmount`) stay deducted (default: yes) and whether freight/unloading stays excluded
- [ ] Add dedicated filter modes in Tab 17: **Day**, **Month**, **Year**, **Custom Range**, **Till Date**, **All Dates**
- [ ] Update `getProfitData()` (Tab 17) and `getPeriodProfit()` (Dashboard) to use the agreed period-only costing rule
- [ ] Round `Cost of Goods Sold` and `Net Profit` `<Statistic>` cards cleanly to 2 decimal places (`precision={2}`)
- [ ] **TEST on `amsam-dev`:** check **August 2026** (and one single day, one full year, and a custom range) and manually verify against the underlying sales & purchases

---

## 3. Railway Cloud Database Migration (Dev First, Then Prod)

> **Chosen Platform:** **Railway** (PostgreSQL + `backend/server.js` together with **private networking**, Singapore region, ~\$6–\$12/mo est.). Standard PostgreSQL + Node/Express means zero vendor lock-in (can move to Supabase, Neon, AWS, etc. anytime).

### Phase A — Dev Database (`amsam-dev`)
- [ ] Create a Railway account at https://railway.com
- [ ] Provision a **`amsam-dev`** PostgreSQL database (Singapore region)
- [ ] Save a backup copy of existing local `backend/.env` before editing it
- [ ] Update `DATABASE_URL` in `backend/.env` to the `amsam-dev` public TCP URI (for local dev testing; use Railway **private networking** URL when backend runs on Railway)
- [ ] Push schema: `cd backend && npx prisma db push`
- [ ] Load dev data into `amsam-dev`:
  - Option 1: Built-in Excel Import (`.xlsx`) via app (`POST /api/backup/excel/import`), **OR**
  - Option 2: `pg_dump --no-owner --no-acl` + `psql` restore
- [ ] **TEST EVERYTHING on `amsam-dev`:**
  - [ ] Login & user permissions
  - [ ] Customers, suppliers, products, brands, despatch locations, bank accounts
  - [ ] Create / edit / delete a sale, purchase, discount, receipt, and supplier payment
  - [ ] Ledgers & customer/supplier balances (`Recalculate_Balances.bat`)
  - [ ] Profit & Loss Statement (Tab 17) & Dashboard KPIs
  - [ ] Local Excel backup download (`.xlsx`)
  - [ ] Local SQL DB backup (`.sql`) with SSL enabled

### Phase B — Production Database (`amsam-prod`) *(ONLY after Phase A passes & customer confirms)*
- [ ] Create a **separate Railway account/workspace under the customer's email** (customer owns data & billing)
- [ ] Provision **`amsam-prod`** PostgreSQL + backend API in **Singapore** region with **private networking** + automated backups enabled
- [ ] Take a fresh backup of the customer's **live** local database (`.sql` AND `.xlsx`)
- [ ] Push schema to `amsam-prod` via `npx prisma db push` (or `npx prisma migrate deploy`)
- [ ] Restore customer's live data via `pg_dump --no-owner --no-acl` + `psql`
- [ ] Verify row counts and customer/supplier balances match the old local DB
- [ ] Keep `amsam-dev` strictly separate from `amsam-prod`

---

## 4. Keep Local Backups Working Identically
- [ ] Keep **Excel Backup** (`GET /api/backup/excel`) saving `.xlsx` locally on the customer's PC (already works)
- [ ] Update **SQL DB Backup** (`POST /api/backup` in `backend/server.js`):
  - [ ] Pass SSL (`PGSSLMODE: 'require'` or full `--dbname=` URL) for cloud PostgreSQL
  - [ ] Confirm local `pg_dump.exe` version is `>=` cloud PostgreSQL version
  - [ ] When backend API runs on Railway, add streaming download (e.g. `GET /api/backup/sql`) so Electron still saves `.sql` directly into the customer's local `D:\Backups\` folder
- [ ] **TEST both `.sql` and `.xlsx` backup + restore on `amsam-dev`!**

### Safe Manual SQL / Restore Rules
- [ ] Always test SQL `UPDATE` / `DELETE` queries on `amsam-dev` first
- [ ] Always take a fresh local backup before editing prod
- [ ] Preview with `SELECT`, then wrap writes in `BEGIN; ... COMMIT;` (or `ROLLBACK;` if wrong)
- [ ] Re-run `Recalculate_Balances.bat` (`POST /api/system/recalculate-balances`) after manual ledger changes
- [ ] Add a **Refresh button** in the app UI that re-fetches fresh data from the DB after any recalculation or manual DB change (test on `amsam-dev`)
- [ ] Use `npx prisma db push` (or `prisma migrate deploy`) with optional/default fields for schema upgrades (preserves live data)

---

## 5. Backend Security & Cloud Hosting (Required Before Web Portal)
> **Architecture:** Electron desktop app runs **locally** on the customer's PC. Backend API (`backend/server.js`) + PostgreSQL both run on **Railway** (same region, connected via **private networking**) so the local desktop app and the web portal share one fast, secure HTTPS API.

- [ ] **Security fixes (mandatory before exposing API publicly):**
  - [ ] Replace open `app.use(cors())` with restricted allowed origins
  - [ ] Strong password hashing using `bcrypt` / `argon2` + strict password policy (length/complexity)
  - [ ] Real JWT / session login and auth middleware protecting all `/api/*` routes
  - [ ] Rate limiting & brute-force lockout protection on login routes
  - [ ] Stop blindly trusting `x-user-username` / `x-user-role` / `x-user-name` headers
  - [ ] Enforce server-side role checks (Owner / Admin / Team)
  - [ ] Restrict or disable destructive routes (e.g. `POST /api/backup/excel/import`) from public web access
  - [ ] Keep `DATABASE_URL`, JWT secret, and `SECRET_USER_*` strictly in Railway environment variables over HTTPS
  - [ ] Security headers (`helmet`) & clean token expiration / logout
- [ ] Deploy `backend/` to Railway (Singapore) connected to Railway Postgres via **private networking**
- [ ] Point local Electron app `amsam_api_base` to `https://<your-api-domain>/api`
- [ ] Update `electron/main.js` to skip forking local `backend/server.js` when running in cloud API mode
- [ ] **TEST full desktop app against Railway cloud API + `amsam-dev` before switching to `amsam-prod`**

---

## 6. Mobile-Friendly Web Portal (PWA) *(After Customer Confirmation)*
> Chosen over starting with a native APK: works on both **Android & iPhone**, zero app-store fees, instant updates, and equally safe over HTTPS + JWT + strong password auth.

- [ ] Define required web portal features & roles:
  - [ ] Owner dashboard / KPIs / P&L summaries (with period-only filtering & Refresh button)
  - [ ] Customer & supplier ledgers / outstanding balances
  - [ ] Sales / purchase / receipt / payment entry on mobile (if needed)
  - [ ] PDF / WhatsApp sharing (if needed)
- [ ] Build responsive mobile-friendly web UI + "Add to Home Screen" (PWA) support
- [ ] Connect web portal to the **secured HTTPS Railway API** (never directly to PostgreSQL)
- [ ] Enforce strong password auth, session expiry, and login rate limiting
- [ ] **TEST thoroughly on phone (Android & iOS) against `amsam-dev` first**, then connect to `amsam-prod`
- [ ] *(Optional future phase)* Build a native mobile app (React Native + Expo) using the same API only if offline entry or push notifications are needed later
