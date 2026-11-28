# RentIt

A full-stack MERN rental marketplace. Users list items (laptops, bikes, mobiles, and more), other users browse, book them for a date range, pay online, message the owner, and leave a review afterward.

## Features

- **Auth** — JWT access token + httpOnly refresh cookie, bcrypt password hashing, role-based access control, forgot/reset password
- **Item listings** — categories, multi-image upload (Cloudinary), search/filter/sort/pagination, admin approval before a listing goes public
- **Bookings** — date-range availability checks, double-booking prevention, request → accept/reject → pay lifecycle, auto-completion based on dates
- **Payments** — Cash on Delivery only: checkout with price breakdown, booking ID, and owner/admin "mark cash received"
- **Dashboards** — renter (bookings, favorites), owner (listings, earnings, incoming requests), admin (user management, listing moderation, all bookings, analytics)
- **Reviews & ratings** — one review per completed booking, rolled up into each item's average rating
- **Extras** — wishlist/favorites, real-time chat between renter and owner (Socket.IO), email notifications on booking status changes, geolocation "near me" search

## Tech stack

| | |
|---|---|
| Frontend | React 19 (Vite), Tailwind CSS v4, Redux Toolkit, React Router v7 |
| Backend | Node.js, Express 5, Mongoose 9 |
| Database | MongoDB |
| Auth | JWT + bcrypt |
| Images | Cloudinary (via Multer) |
| Payments | Cash on Delivery (no online gateway) |
| Real-time | Socket.IO |

## Project structure

```
RentHub/
  backend/
    src/
      config/       # db, cloudinary, razorpay, multer
      models/       # Mongoose schemas
      controllers/  # route handlers
      routes/       # Express routers
      middleware/   # auth, validation, error handling
      services/     # payment refunds, chat message persistence
      sockets/      # Socket.IO handlers
      utils/        # shared helpers (booking math, notifications, API response shape)
      seed/          # seed scripts
  frontend/
    src/
      api/          # axios instance, socket client
      app/          # Redux store
      features/     # one Redux slice per domain (auth, items, bookings, ...)
      components/   # shared UI, including dashboard/ and admin/ subfolders
      pages/        # routed pages
      routes/       # ProtectedRoute
```

## Getting started

### Prerequisites

- Node.js 20+
- A running MongoDB instance (local or Atlas)

### Backend

```bash
cd backend
npm install
cp .env.example .env   # fill in values — see below
npm run seed:categories
npm run seed:admin admin@example.com yourpassword "Admin Name"
npm run dev             # http://localhost:5000
```

### Frontend

```bash
cd frontend
npm install
npm run dev              # http://localhost:5173
```

The Vite dev server proxies `/api` and `/socket.io` to `http://localhost:5000`, so no CORS setup is needed in development.

## Environment variables (`backend/.env`)

| Variable | Required for |
|---|---|
| `MONGO_URI` | Everything |
| `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET` | Auth |
| `CLIENT_URL` | CORS + password reset links |
| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | Item image upload |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS` | Sending real emails (optional — without these, emails are logged to the console instead) |

Everything else works without the Cloudinary/SMTP keys — those features fail gracefully with a clear error until configured.

## Notable design choices

- **Item moderation**: new listings default to `pending` and only appear in public search after an admin approves them (`/admin` → Listing Moderation).
- **Booking availability**: only `confirmed`/`ongoing` bookings block a date range. Multiple `pending` requests can compete for the same dates; accepting one auto-rejects the other overlapping requests.
- **Payments (COD)**: the renter books on /checkout, the owner confirms, and the renter pays rent + deposit in cash on delivery or pickup. The owner or an admin then marks the cash as received. This is a manual record, not verified by any payment gateway.
- **Chat**: REST endpoints are the source of truth; Socket.IO is used for real-time delivery on top of the same persistence path, with a REST fallback if the socket is disconnected.

## Scripts

| Location | Script | Purpose |
|---|---|---|
| `backend` | `npm run dev` | Start the API with nodemon |
| `backend` | `npm run seed:categories` | Seed default item categories |
| `backend` | `npm run seed:admin <email> [password] [name]` | Create or promote an admin user |
| `backend` | `npm run seed:samples` | Add ~20 demo listings with photos (`-- --reset` to recreate them). Demo owners: `arun.demo@rentit.demo`, `priya.demo@rentit.demo`, `vikram.demo@rentit.demo`, password `demo1234` |
| `frontend` | `npm run dev` | Start the Vite dev server |
| `frontend` | `npm run build` | Production build |
