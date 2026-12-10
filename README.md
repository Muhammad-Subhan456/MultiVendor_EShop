# Eshop Multivendor

A full-stack multivendor e-commerce marketplace where buyers shop from many sellers in one place, sellers manage their own store, and admins oversee the platform.

## Features

### Buyers
- Account signup, login, and email activation
- Browse home, categories, products, best sellers, and flash events
- Product details with ratings and suggested items
- Cart, wishlist, and checkout
- Payments via Stripe, PayPal, or cash on delivery
- Order history and order tracking
- Profile and address management
- Real-time inbox chat with sellers

### Sellers
- Shop registration, login, and email activation
- Seller dashboard with store overview
- Create and manage products (images via Cloudinary)
- Create and manage promotional events
- Coupon / discount codes
- Order management and refunds
- Withdraw earnings
- Shop settings and profile
- Real-time inbox chat with buyers

### Admins
- Admin dashboard
- Manage users and sellers
- View platform orders
- Manage products and events
- Review and process seller withdraw requests

## Tech stack

| Layer | Technologies |
|-------|----------------|
| Frontend | React 18, Redux Toolkit, React Router, Tailwind CSS, Material-UI Data Grid, Axios |
| Backend | Node.js, Express, MongoDB (Mongoose), JWT cookies, Cloudinary, Nodemailer, Stripe |
| Realtime | Socket.IO (standalone chat server) |
| Payments | Stripe, PayPal, COD |

## Project structure

```
backend/     Express REST API + Mongoose models
frontend/    Storefront, buyer profile, seller & admin dashboards
socket/      Socket.IO messaging server
```

## Quick start

**Requirements:** Node.js 18+, MongoDB, Cloudinary, SMTP, and Stripe keys.

```bash
# Backend
cd backend
npm install
# copy config/.env.example → config/.env and fill values
npm run dev

# Socket
cd socket
npm install
# copy .env.example → .env
npm start

# Frontend
cd frontend
npm install --legacy-peer-deps
# copy .env.example → .env
npm start
```

| Service  | Local URL              |
|----------|------------------------|
| Frontend | http://localhost:3000  |
| API      | http://localhost:8000  |
| Socket   | http://localhost:4000  |

Optional demo accounts (no sample products):

```bash
cd backend
node scripts/seed-store.js
```

| Role   | Email                       | Password   |
|--------|-----------------------------|------------|
| Buyer  | `smoke.user@example.com`   | `Test1234!` |
| Seller | `smoke.seller@example.com` | `Test1234!` |
| Admin  | `smoke.admin@example.com`  | `Test1234!` |

## Deployment

- **Frontend** → Vercel  
- **Backend API** → Render (web service)  
- **Socket** → Render (web service)  
- **Database / media** → MongoDB Atlas + Cloudinary  

Set `FRONTEND_URL` (and optional `CORS_ORIGINS`) on the API and socket to your live frontend URL. Set `REACT_APP_API_URL` and `REACT_APP_SOCKET_URL` on the Vercel frontend build.
