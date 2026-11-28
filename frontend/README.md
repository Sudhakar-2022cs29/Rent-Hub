# RentIt — Frontend

React 19 + Vite + Tailwind CSS v4 + Redux Toolkit + React Router client for the RentIt rental marketplace. See the [root README](../README.md) for the full project overview, setup instructions, and environment variables.

## Development

```bash
npm install
npm run dev
```

Runs at `http://localhost:5173`. The dev server proxies `/api` and `/socket.io` to the backend at `http://localhost:5000` (see `vite.config.js`), so the backend must be running separately.

## Scripts

- `npm run dev` — start the dev server
- `npm run build` — production build to `dist/`
- `npm run preview` — preview the production build locally
- `npm run lint` — run oxlint

## Structure

- `src/api/` — axios instance (token refresh) and the Socket.IO client
- `src/app/store.js` — Redux store, one slice per domain under `src/features/`
- `src/components/` — shared UI, with `dashboard/` and `admin/` subfolders for their respective tab panels
- `src/pages/` — routed pages
- `src/routes/ProtectedRoute.jsx` — auth/role-gated route wrapper
