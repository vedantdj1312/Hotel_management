# 🍽️ RestoPOS — Industry-Level Restaurant Management System
> Inspired by PetPooja | Built with React, Node.js, PostgreSQL

## Tech Stack
| Layer | Technology |
|---|---|
| Frontend | React 18 + Vite + Zustand + React Query |
| Backend | Node.js + Express.js |
| Database | PostgreSQL 15 |
| Auth | JWT + bcrypt |
| Real-time | Socket.IO (KOT live updates) |
| Containerization | Docker + Docker Compose |
| Styling | CSS Variables + Custom Design System |

## Features
- ✅ Full Billing / POS with cart, GST, KOT
- ✅ Table Management (dine-in, takeaway, delivery)
- ✅ Kitchen Order Tickets (KOT) with live timers
- ✅ Menu Management with categories, variants, add-ons
- ✅ Inventory tracking with low-stock alerts
- ✅ Reports (sales, item-wise, tax, payment)
- ✅ Customer CRM with loyalty points
- ✅ Multi-user with role-based access (Admin, Manager, Cashier, Waiter, Chef)
- ✅ Settings (GST, printer, outlet config)

## Quick Start

### Option A — Docker (Recommended)
```bash
git clone <repo>
cd restaurant-pos
cp .env.example .env
docker-compose up --build
```
App runs at: http://localhost:5173  
API runs at: http://localhost:4000

### Option B — Manual
```bash
# 1. Database
createdb restpos
psql restpos < backend/db/schema.sql
psql restpos < backend/db/seed.sql

# 2. Backend
cd backend
npm install
cp .env.example .env   # fill in DB credentials
npm run dev

# 3. Frontend
cd ../frontend
npm install
npm run dev
```

## Default Login
| Role | Email | Password |
|---|---|---|
| Admin | admin@restpos.com | admin123 |
| Manager | manager@restpos.com | manager123 |
| Cashier | cashier@restpos.com | cashier123 |

## Project Structure
```
restaurant-pos/
├── backend/
│   ├── config/        # DB connection, env config
│   ├── controllers/   # Business logic
│   ├── db/            # SQL schema + seed data
│   ├── middleware/     # Auth, error handling
│   ├── routes/        # Express routers
│   └── server.js      # Entry point
├── frontend/
│   └── src/
│       ├── api/       # Axios API client
│       ├── components/ # Reusable UI components
│       ├── hooks/     # Custom React hooks
│       ├── pages/     # Screen components
│       └── store/     # Zustand global state
└── docker-compose.yml
```

## API Endpoints
| Module | Base Path |
|---|---|
| Auth | POST /api/auth/login, /logout |
| Menu | GET/POST/PUT/DELETE /api/menu/items, /categories |
| Orders | GET/POST/PUT /api/orders |
| Tables | GET/PUT /api/tables |
| KOT | GET/POST/PUT /api/kot |
| Inventory | GET/POST/PUT /api/inventory |
| Reports | GET /api/reports/sales, /itemwise, /tax |
| Customers | GET/POST/PUT /api/customers |
