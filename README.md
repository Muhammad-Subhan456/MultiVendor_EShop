# Eshop Multivendor

Local multivendor e-commerce stack: React frontend, Express/MongoDB API, and Socket.IO chat.

## Prerequisites

- **Node.js 18.x recommended** (backend `engines` field). Node 20–24 usually works because passwords use `bcryptjs` (not native `bcrypt`).
- MongoDB Atlas (or local MongoDB) connection string
- Cloudinary account (avatars, products, events, chat images)
- SMTP credentials (activation / withdraw emails)
- Stripe keys (card checkout)

## MongoDB Atlas Network Access (required)

If the API logs `MongoDB connection failed` / IP whitelist errors:

1. Open [MongoDB Atlas](https://cloud.mongodb.com) → your project → **Network Access**.
2. Click **Add IP Address**.
3. For local development, either:
   - **Add Current IP Address**, or
   - Allow all: `0.0.0.0/0` (dev only; tighten before production).
4. Wait ~1 minute, then restart the backend (`npm run dev` in `backend/`).
5. You should see: `mongod connected with server: ...`

## Cloudinary setup


1. Sign up at [https://cloudinary.com](https://cloudinary.com).
2. Open **Dashboard → Account Details / API Keys**.
3. Copy into `backend/config/.env`:

```env
CLOUDINARY_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret
```

Uploads use folders `avatars`, `products`, and `messages` (created automatically on first upload).

## Environment files

Copy the examples and fill in secrets (never commit real `.env` files):

```bash
# backend/config/.env
copy backend\config\.env.example backend\config\.env

# frontend/.env
copy frontend\.env.example frontend\.env

# socket/.env
copy socket\.env.example socket\.env
```

### Backend keys (`backend/config/.env`)

| Key | Purpose |
|-----|---------|
| `PORT` | API port (default local: `8000`) |
| `DB_URL` | MongoDB connection string |
| `JWT_SECRET_KEY` / `JWT_EXPIRES` | Auth cookies |
| `ACTIVATION_SECRET` | Email activation tokens |
| `FRONTEND_URL` | Activation links + CORS (`http://localhost:3000` locally) |
| `CORS_ORIGINS` | Optional comma-separated extra allowed origins |
| `NODE_ENV` | `DEVELOPMENT` locally; `PRODUCTION` on deploy |
| `SMPT_*` | Nodemailer SMTP (spelling matches the code) |
| `STRIPE_SECRET_KEY` / `STRIPE_API_KEY` | Payments |
| `CLOUDINARY_*` | Image uploads |

### Frontend keys (`frontend/.env`)

```env
REACT_APP_API_URL=http://localhost:8000/api/v2
REACT_APP_SOCKET_URL=http://localhost:4000
```

### Socket (`socket/.env`)

```env
PORT=4000
FRONTEND_URL=http://localhost:3000
```

Optional: `CORS_ORIGINS` for extra frontend URLs (same format as backend).

## Install

Use three terminals from the repo root.

```bash
cd backend
npm install

cd ../socket
npm install

cd ../frontend
npm install --legacy-peer-deps
```

> Frontend needs `--legacy-peer-deps` because `@material-ui/core` v4 peers React 16/17 while the app uses React 18.

## Run locally

```bash
# Terminal 1 — API (http://localhost:8000)
cd backend
npm run dev

# Terminal 2 — Socket (http://localhost:4000)
cd socket
npm start

# Terminal 3 — Frontend (http://localhost:3000)
cd frontend
npm start
```

## Smoke checklist

1. `GET http://localhost:8000/test` → `Hello world!`
2. Open `http://localhost:3000` — Network tab should call `localhost:8000`
3. User/seller signup uploads avatar to Cloudinary and sends activation email
4. Open activation link from email (points at `FRONTEND_URL`)
5. Login sets cookie; profile / seller dashboard load
6. Create a product with images
7. Inbox / seller messages connect to `localhost:4000`

### Seed the store (populate products/events)

With MongoDB connected:

```bash
cd backend
node scripts/seed-store.js
```

Creates 8 products, 3 events, coupons `WELCOME10` / `SAVE20`, and demo accounts:

| Role | Email | Password |
|------|-------|----------|
| Buyer | `smoke.user@example.com` | `Test1234!` |
| Seller | `smoke.seller@example.com` | `Test1234!` |
| Admin | `smoke.admin@example.com` | `Test1234!` |

Then hard-refresh the frontend (`http://localhost:3000`).

### Automated API smoke

With the backend running:

```bash
cd backend
node scripts/api-smoke.js
```

Hits public, auth, coupon, order, chat, and admin routes.

If uploads fail with Cloudinary **403** even though keys look correct, run:

```bash
cd backend
node scripts/check-cloudinary.js
```

A common root cause is: **API key authenticates but lacks `create`/Upload permission**.  
In Cloudinary → **Settings → API Keys** → edit/create a key with **Upload/Create** (full access) enabled, update `.env`, restart backend, then re-seed:

```bash
node scripts/seed-store.js
```

Local DEVELOPMENT still falls back to placeholders if upload permission is missing.

## Project layout

```
backend/     Express API + Mongoose models
frontend/    Create React App storefront + dashboards
socket/      Socket.IO realtime chat
```

## Deploy (Vercel + Render)

Recommended free-tier path:

| Piece | Host | Notes |
|-------|------|--------|
| Frontend | [Vercel](https://vercel.com) | CRA static build |
| Backend API | [Render](https://render.com) Web Service | Persistent Node (cookies + uploads) |
| Socket chat | Render Web Service | Socket.IO needs a long-lived process |
| Database / images | MongoDB Atlas + Cloudinary | Same as local |

CORS is env-driven: set `FRONTEND_URL` (and optional `CORS_ORIGINS`) on the API and socket. `http://localhost:3000` is always allowed.

### 1. MongoDB Atlas

1. Open **Network Access** → allow Render (or temporarily `0.0.0.0/0` if IPs change).
2. Use your existing Atlas `DB_URL` connection string.

### 2. Backend on Render

1. **New → Web Service** → connect this Git repo.
2. Settings:
   - **Root Directory:** `backend`
   - **Build Command:** `npm install`
   - **Start Command:** `npm start`
3. Environment variables (do **not** rely on `config/.env` in production — it is not loaded when `NODE_ENV=PRODUCTION`):

| Key | Value |
|-----|--------|
| `NODE_ENV` | `PRODUCTION` |
| `PORT` | Leave to Render (do not force `8000`) |
| `DB_URL` | Atlas connection string |
| `JWT_SECRET_KEY` | Strong secret |
| `JWT_EXPIRES` | e.g. `7d` |
| `ACTIVATION_SECRET` | Strong secret |
| `FRONTEND_URL` | `https://<your-app>.vercel.app` (no trailing slash) |
| `CORS_ORIGINS` | Optional extra origins, comma-separated |
| `SMPT_HOST` / `SMPT_PORT` / `SMPT_SERVICE` / `SMPT_MAIL` / `SMPT_PASSWORD` | SMTP for activation emails |
| `STRIPE_SECRET_KEY` / `STRIPE_API_KEY` | Stripe keys |
| `CLOUDINARY_NAME` / `CLOUDINARY_API_KEY` / `CLOUDINARY_API_SECRET` | Cloudinary |

4. Deploy, then smoke-test: `GET https://<api>.onrender.com/test` → `Hello world!`

### 3. Socket on Render

1. **New → Web Service** → same repo.
2. Settings:
   - **Root Directory:** `socket`
   - **Build Command:** `npm install`
   - **Start Command:** `npm start`
3. Environment:

| Key | Value |
|-----|--------|
| `PORT` | Leave to Render |
| `FRONTEND_URL` | Same Vercel URL as the API |
| `CORS_ORIGINS` | Optional, same as API if needed |

4. Smoke-test: open `https://<socket>.onrender.com` → `Hello world from socket server!`

### 4. Frontend on Vercel

1. Import the repo in Vercel.
2. Project settings:
   - **Root Directory:** `frontend`
   - **Install Command:** `npm install --legacy-peer-deps`
   - **Build Command:** `npm run build` (`frontend/package.json` sets `DISABLE_ESLINT_PLUGIN=true` so Vercel `CI=true` does not fail the build on ESLint warnings)
   - **Output Directory:** `build`
3. Environment variables (baked in at **build** time):

```env
REACT_APP_API_URL=https://<api>.onrender.com/api/v2
REACT_APP_SOCKET_URL=https://<socket>.onrender.com
```

4. Deploy. If you change env vars later, trigger a **Redeploy** so CRA picks them up.

5. Copy the final Vercel URL into Render `FRONTEND_URL` on **both** the API and socket services, then redeploy those services if they were created before the frontend URL existed.

### 5. Post-deploy checklist

1. Storefront Network tab calls the Render API (not `localhost`).
2. Signup / login / seller dashboard (HTTPS cookies use `sameSite=none` + `secure` when `NODE_ENV=PRODUCTION`).
3. Product image upload works (Cloudinary).
4. Checkout (Stripe / COD) as needed.
5. Buyer / seller inbox connects to the Render socket URL.
6. Activation emails open links on the production `FRONTEND_URL`.

### Free-tier note

Render free web services sleep after idle; the first request can take ~30–60s. Fine for demos; upgrade or add a keep-alive ping for always-on.
