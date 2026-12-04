# HarborStone Transport — Project Memory & Engineering Rules

## 1. Domain & Brand Identity
- **Company**: HarborStone Transport (`harborstonetransport.com`)
- **Domain & Hosting Context**: Registered on **ZenBusiness**. Because ZenBusiness website builder cannot execute custom Node.js backends, relational databases, or RBAC auth, the entire dynamic application (public site, dynamic policies, tracking portal, owner dashboard, and admin console) is hosted externally and served under the main domain via ZenBusiness DNS (`A`/`CNAME` or Cloudflare nameserver delegation).
- **Operational Workflow**:
  1. **Package Owners** log in to submit **Shipment Pickup Orders** (`HST-ORD-...`) or view packages assigned to them.
  2. **Admin / Dispatch** reviews user-submitted orders, **approves** them, and uploads **Driver Details** (`HST-DRV-...`, name, phone, vehicle, license plate, photo, pickup ETA) so the owner knows who is arriving for pickup. Upon approval, a **Tracking ID** (`HST-TRK-...`) is auto-generated.
  3. **Drivers / Logistics** communicate location updates externally (phone/radio/dispatch) to the **Admin**.
  4. **Admin** logs each checkpoint location & status update in the Admin Rapid Dispatch Console, pushing live updates via SSE to Package Owners.
  5. **Tracking Visibility Rule**: Tracking is **private by default (login required, owner-only)**. Owners or Admins may toggle **Public Recipient Tracking** ON for a specific shipment so the sender can share the `HST-TRK-...` code with a recipient who does not have an account.

## 2. Tech Stack (End-to-End TypeScript)
- **Monorepo**: npm workspaces (`packages/shared`, `apps/api`, `apps/web`)
- **Shared (`packages/shared`)**: Zod validation schemas, state transition rules, branded ID patterns, TypeScript DTOs.
- **Backend (`apps/api`)**: Node.js (v18.13+ compatible), TypeScript, Fastify 4, Prisma 5, PostgreSQL 16, SSE real-time stream.
- **Frontend (`apps/web`)**: React 18, Vite 5, TypeScript, Tailwind CSS v3, Framer Motion, Lucide React, interactive SVG geo-corridor route map.

## 3. Branded Auto-Generated ID Standards
Every generated identifier uses `crypto.randomBytes` with an unambiguous Crockford-style uppercase alphabet (`23456789ABCDEFGHJKLMNPQRSTUVWXYZ`) — never sequential integers:
- **Order Number**: `HST-ORD-YYYYMM-XXXXXX`
- **Tracking ID**: `HST-TRK-XXXX-XXXX-XX`
- **Driver Dispatch Code**: `HST-DRV-XXXX`
- **Location / Hub Code**: `HST-HUB-XXX` (or admin-defined `HST-*` code)

## 4. Mandatory OWASP Security Invariants
Never violate these rules when adding or modifying features:
1. **Access Control & IDOR (A01)**: Every package/order/checkpoint endpoint MUST enforce `role === 'ADMIN'` OR `ownerId === request.user.id` in the database query/service layer. Unauthenticated `/api/track/:code` lookups MUST ONLY return sanitized public fields when `publicTrackingEnabled === true`; private or nonexistent codes MUST return an identical generic 404 response.
2. **Authentication & Sessions (A02/A07)**: Passwords hashed with strong KDF (`scrypt`, N=32768, r=8, p=1, random 16B salt, `timingSafeEqual`). Sessions stored server-side in PostgreSQL with SHA-256 hashed opaque tokens inside `HttpOnly`, `SameSite=Strict`, `Secure` (in production) cookies. Never store auth tokens in `localStorage`.
3. **CSRF & Headers (A04/A05)**: Mutating authenticated endpoints require `X-CSRF-Token` verified against the session's CSRF secret (constant-time). Helmet CSP, `X-Frame-Options: DENY`, `nosniff`, and strict CORS allowlist must stay active.
4. **Validation & Injection (A03)**: Validate all inputs with `packages/shared` Zod schemas before DB access. Use Prisma parameterized queries exclusively. Never render raw unsanitized HTML for Admin Policies or App Settings—render sanitized Markdown safely.
5. **Upload Safety**: Driver photo uploads MUST validate magic bytes (JPEG/PNG/WebP), enforce <= 2 MB size, use generated UUID filenames, and serve with `X-Content-Type-Options: nosniff`.
6. **Audit Trail (A09)**: All Admin mutations, order approvals, driver assignments, location updates, policy/setting updates, and auth security events MUST write to `AuditLog`.

## 5. UI / UX & Motion Standards
- **Aesthetic**: Maritime-precision logistics ("HarborStone") — Deep Harbor Navy (`#081226`), Slate Steel, Warm Stone neutrals, Cobalt/Emerald/Amber status signals, `Plus Jakarta Sans` + `JetBrains Mono` for tracking IDs & timestamps.
- **Animations**: Use Framer Motion (`MotionConfig reducedMotion="user"`), shared `layoutId` tab transitions, staggered card entrances, SVG route path drawing, and pulsing live checkpoint beacons. Always respect `prefers-reduced-motion`.
