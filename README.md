# Human Development Forum Bangladesh (HDFB) — REST API Backend

Production-ready REST API backend built with **Node.js, Express, TypeScript, and MongoDB (Mongoose)** for **Human Development Forum Bangladesh (HDFB)**.

## Architecture

```
src/
├── config/         # Environment validation (Zod), MongoDB connection, payment gateway configs
├── controllers/    # Public, CMS, Auth, Donation/Callback, and Admin Analytics handlers
├── middlewares/    # Strict 1h JWT auth guard, RBAC, Zod bilingual validation, rate limiter, error handler
├── models/         # 14 Mongoose schemas (Admin, Category, ProjectInitiative, Story, Donation, etc.)
├── routes/         # Public routes (/api/*) and protected Admin routes (/api/admin/*)
├── seed/           # Initial Super Admin, 6 default Categories, and SiteSettings seeder
├── services/       # Authentic payment gateways (SSLCommerz, bKash, Nagad, Bangla QR), PDFKit, Multer uploads
├── utils/          # AppError and slugify helpers
├── validators/     # Strict bilingual (_en / _bn) and public form Zod schemas
├── app.ts          # Express application setup
└── server.ts       # Database connection, seeding, and graceful shutdown
```

## Setup & Running

1. Install dependencies:
   ```bash
   npm install
   ```
2. Configure environment variables:
   ```bash
   cp .env.example .env
   ```
   Update `MONGODB_URI`, `JWT_SECRET`, `SEED_ADMIN_*`, and payment gateway credentials in `.env`.
3. Seed initial Super Admin, 6 default categories, and site settings:
   ```bash
   npm run seed
   ```
4. Build and run:
   ```bash
   npm run build
   npm start
   ```
   For development with auto-reload:
   ```bash
   npm run dev
   ```
5. Run automated tests:
   ```bash
   npm test
   ```

> **Note on Nagad RSA-PKCS1 in Node.js 20+:** `npm start` includes `--security-revert=CVE-2023-46809` so `crypto.privateDecrypt` can decrypt Nagad's PKCS#1 v1.5 `sensitiveData` payload. When running `npm run dev` with Nagad enabled, set `NODE_OPTIONS=--security-revert=CVE-2023-46809`.

## Key API Endpoints

### Public Endpoints (No User Registration/Login)
- `GET /health` — Health check
- `GET /api/home` — Aggregated homepage payload (hero slides, impact stats, focus categories, initiatives, stories, partners, active popup, footer)
- `GET /api/categories` — Active categories (`?navbar=true`, `?donation=true`)
- `GET /api/projects` & `GET /api/projects/:slug` — Published initiatives (collected/raised amounts are never exposed)
- `GET /api/stories` & `GET /api/stories/:slug` — Published stories (`?storyType=blog|milestone|media_news|award`)
- `GET /api/hero-slides`, `/api/impact-stats`, `/api/partners`, `/api/mous`, `/api/gallery`, `/api/careers`, `/api/careers/:slug`, `/api/settings`
- `POST /api/careers/:careerId/apply` & `POST /api/job-applications` — Submit job application (multipart `cv` upload or `cvUrl`)
- `POST /api/volunteers` — Submit volunteer application
- `POST /api/donations/initiate` — Initiate donation via `bkash`, `nagad`, `bangla_qr`, or `sslcommerz`
- `GET /api/donations/:transactionId/status` — Public donation status
- `GET /api/donations/:transactionId/invoice` — Download branded PDF receipt (`Anonymous Donor` if `isAnonymous === true`)
- Gateway Callbacks:
  - `POST|GET /api/donations/callbacks/sslcommerz/success|fail|cancel` & `POST .../ipn`
  - `GET|POST /api/donations/callbacks/bkash`
  - `GET|POST /api/donations/callbacks/nagad`
  - `POST /api/donations/callbacks/bangla-qr/ipn`

### Admin Endpoints (`/api/admin/*`)
- `POST /api/admin/auth/login` — Issues strict **1-hour** (`3600s`) JWT with **no refresh token**
- `GET /api/admin/auth/me` — Current admin profile
- `GET|POST /api/admin/admins` — List/create admin accounts (`super_admin` / `admin`)
- Full Bilingual CMS CRUD (`GET`, `GET /:id`, `POST`, `PUT /:id`, `PATCH /:id`, `DELETE /:id`):
  - `/api/admin/categories`, `/api/admin/projects`, `/api/admin/stories`, `/api/admin/hero-slides`, `/api/admin/impact-stats`, `/api/admin/partners`, `/api/admin/mous`, `/api/admin/gallery`, `/api/admin/careers`
- `GET|PUT|PATCH /api/admin/settings` — Manage `youtubeVideoUrl`, `popup`, `footer`, and `legalPages`
- `POST /api/admin/upload` — Upload image/video media (`multipart/form-data` field `file`)
- `GET /api/admin/dashboard-stats` — Aggregated total & category-wise donations + counts (no individual donor names)
- `GET /api/admin/donors` — Paginated, searchable (`?search=`), filterable (`?category=`, `?paymentMethod=`, `?status=`) donor records
- `GET /api/admin/donations/:transactionId/invoice` — Full admin PDF receipt
- `GET /api/admin/job-applications` & `GET /api/admin/volunteers` — Review submitted applications

