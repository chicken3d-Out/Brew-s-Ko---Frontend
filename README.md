# Brew's Ko — Frontend

Angular 20 (standalone components + signals) app for Brew's Ko: customer
storefront, cashier POS, and Manager/Admin dashboards. Talks to a real
Django + DRF backend (see the separate `brews-ko-backend` project) — this
is no longer a localStorage-only demo.

## Stack
- Angular 20, standalone components, signal-based state (no NgModules)
- Angular Material 20 (icons, snackbars) + Tailwind CSS v4
- SCSS design tokens matching the brand spec (colors, 20px radius, shadows)
- Fraunces (display) / Plus Jakarta Sans (body) / IBM Plex Mono (prices, data)
- `HttpClient` + a JWT interceptor talking to the Django backend
- `html5-qrcode` (camera scanning), `qrcode` (generating QR images),
  `chart.js` (Admin sales charts), `jspdf`/`jspdf-autotable` + `xlsx`
  (Manager report exports)

## Getting started
This app needs the backend running to do anything beyond the static
landing page. See `brews-ko-backend/README.md` first.

```bash
npm install
npm start        # ng serve --configuration development, http://localhost:4200
npm run build    # production build -> dist/brews-ko
```

`ng serve` automatically uses `src/environments/environment.development.ts`
(→ `http://localhost:8000/api`, i.e. your local Django server). Production
builds use `src/environments/environment.ts` — **update its `apiUrl` to
your deployed backend URL before deploying the frontend** (see below).

## What's implemented
- **Employee login & roles**: a single Employee Login form authenticates
  against the real backend (`POST /api/auth/login/`), which checks a
  properly password-hashed Django `User`. Redirects by role: Cashier →
  `/cashier/pos`, Manager → `/manager`, Admin → `/admin`. "Scan QR Login"
  is fully wired to `POST /api/auth/qr-login/`.
- **Route guards** (`core/guards/role.guard.ts`): `/cashier/pos`, `/admin`,
  `/manager`, and `/profile` all require the matching role.
- **Profile page** (`/profile`, any role): edit name/position/address/
  contact, upload a profile photo (uploaded to the backend — Cloudinary in
  production, so it persists), and generate/download a personal QR code
  used for QR login and manager verification.
- **Product catalog** — reads/writes go through the backend
  (`core/services/product.service.ts`); Manager can add/edit/delete
  products (with photo upload) and manage categories from the Manager
  dashboard, and changes show up immediately on the storefront/menu.
- **Customer order slip** (`/order-slip`): generates a numbered slip via
  `POST /api/order-slips/` (numbers come from the backend, starting at
  100) and a QR code that's just the plain order number — the backend is
  the source of truth for what's in the order, so the QR stays tiny.
  Downloadable as a canvas-rendered image.
- **Cashier POS** (`/cashier/pos`): scan or type an order slip number
  (looked up via the API), add walk-in items, adjust quantities, complete
  the sale (posts to the backend, which records it for reporting) and
  print a receipt. **Reducing quantity, removing an item, or voiding the
  order** requires scanning a Manager's/Admin's QR — verified server-side
  via `POST /api/auth/verify-manager/`, not just checked in the browser.
- **Manager dashboard** (`/manager`): Products, Categories, Orders (the
  real completed-order log from the backend), and Reports (daily/weekly/
  monthly, with PDF/Excel export) — all backed by live API data.
- **Admin dashboard** (`/admin`): sales charts (daily/monthly/yearly, from
  `GET /api/orders/stats/`) and employee management (create accounts,
  reset passwords, enable/disable) — all real backend operations enforced
  by the backend's own role checks, not just hidden in the UI.

## Not yet built (next milestones)
- Token refresh handling — access tokens last 8 hours; when one expires
  the user will need to log in again rather than being silently refreshed
- Order history beyond what the Reports/Orders tabs show; no editing a
  completed order after the fact
- Any payment collection online — there's intentionally no payment method
  or GCash step for the customer; the transaction only happens in person
  at the cashier's POS
- Deploying the frontend itself isn't covered here — once the backend is
  live (see its README), build this with the right `apiUrl` and deploy the
  `dist/brews-ko` output to any static host (Render Static Site, Netlify,
  Vercel, etc.)
