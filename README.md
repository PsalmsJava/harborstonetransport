# HarborStone Transport (`harborstonetransport.com`)

Full-stack TypeScript logistics dispatch, order approval, driver identity verification, and OWASP-hardened tracking platform built for HarborStone Transport.

## Quick Start (Local Development & Preview)

The repository includes an isolated PostgreSQL 16 workspace runner (`scripts/dev-db.sh`) on port **`55432`** so it never collides with system PostgreSQL services already listening on `5432`/`5433`.

1. **Ensure `.env` uses port `55432`** (already configured by default):
   ```env
   DATABASE_URL="postgresql://harborstone@127.0.0.1:55432/harborstone_dev?schema=public"
   ```
   *(If you prefer your own system PostgreSQL on `5432`, create user `harborstone` and database `harborstone_dev`, update `.env`, and run `npm run db:push && npm run db:seed`.)*

2. **Start development mode** (auto-starts PostgreSQL 16 + Fastify API + Vite React UI):
   ```bash
   npm run dev
   ```
   Open `http://localhost:5173`

3. **Or run the built unified production server** (serves React UI + API on one origin):
   ```bash
   npm run build
   npm start
   ```
   Open `http://127.0.0.1:4000` (or `http://localhost:4000`)

4. **Render Free Tier Build & Start Commands:**
   - **Build Command:** `npm ci --include=dev && npm run build` (needed because `NODE_ENV=production` skips `devDependencies` like TypeScript, `@types/node`, and Vite unless `--include=dev` is passed)
   - **Start Command:** `npm run render:start`

## Demo Accounts
- **Admin Dispatch:** `dispatch@harborstonetransport.com` / `HarborAdmin#2026!`
- **Package Owner:** `client@atlanticcraft.com` / `HarborOwner#2026!`
- **Public Recipient Tracking ID:** `HST-TRK-7F9A-3K8M-4P`
- **Private Owner-Only Tracking ID:** `HST-TRK-9M2C-5X7V-8N`
