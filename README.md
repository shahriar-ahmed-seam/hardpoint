<div align="center">

# 🛒 Hardpoint

### A real-time hardware marketplace — buyer, seller & shared backend

Hardpoint is a two-sided computer-hardware marketplace: a neon **buyer storefront**
and a **seller command dashboard** that share one live inventory. Buy an item on one
side and watch stock, revenue and profit update on the other in real time.

[![React](https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=white)](https://react.dev)
[![Vite](https://img.shields.io/badge/Vite-5-646CFF?logo=vite&logoColor=white)](https://vitejs.dev)
[![Express](https://img.shields.io/badge/Express-4-000000?logo=express&logoColor=white)](https://expressjs.com)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)

</div>

---

## ✨ What's inside

| App           | Folder        | What it is                                                        |
| ------------- | ------------- | ----------------------------------------------------------------- |
| **Buyer**     | `buyer-app/`  | HyperGear storefront — catalog, cart, mock payment gateway        |
| **Seller**    | `seller-app/` | NexusControl dashboard — live ledger, stock/price controls, sales |
| **API**       | `backend/`    | Express service — products, atomic checkout, sales & financials   |

- **Atomic checkout** — stock is verified and deducted synchronously on the server,
  preventing oversell race conditions.
- **Live two-way sync** — both apps poll the shared API; a purchase instantly drops
  stock and lifts revenue/profit on the seller dashboard.
- **Standalone demo mode** — each front end also ships a browser-local mock, so it
  runs on Vercel with **zero backend** required. Point it at the API for live sync.

## 🚀 Quick start

```bash
# 1. Backend
cd backend && npm install && npm start        # http://localhost:5000

# 2. Buyer storefront
cd buyer-app && npm install
echo "VITE_API_BASE=http://localhost:5000" > .env.local
npm run dev                                    # http://localhost:5173

# 3. Seller dashboard
cd seller-app && npm install
echo "VITE_API_BASE=http://localhost:5000" > .env.local
npm run dev                                    # http://localhost:5174
```

Open buyer and seller side by side, buy something, and watch the dashboard update.

> Omit `VITE_API_BASE` to run either app fully standalone with browser-local demo data.

## 📡 API

```
GET  /health                 Health check
GET  /api/products           List products
POST /api/products           Create product          (seller)
PUT  /api/products/:id       Update product / stock  (seller)
POST /api/orders             Checkout (atomic stock)  (buyer)
GET  /api/sales              Revenue, profit & orders (seller)
POST /api/reset              Reset to seed data
```

## ☁️ Deployment

- **Backend → Render.** The [`render.yaml`](render.yaml) blueprint builds
  `backend/Dockerfile` and exposes `/health`. Render injects `$PORT`.
- **Buyer & Seller → Vercel.** Two projects, root directories `buyer-app/` and
  `seller-app/`. Set `VITE_API_BASE` to the Render URL for live sync, or leave it
  unset for a standalone demo.

## 🧱 Tech

React 18 · Vite 5 · Express 4 · a shared client with live/mock transports · a
neon-cyberpunk design system.

## 📄 License

MIT © [Shahriar Ahmed](https://github.com/shahriar-ahmed-seam)
