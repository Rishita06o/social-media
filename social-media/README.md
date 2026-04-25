# Pixora Social Media

Frontend (React) + backend API (Express + MongoDB).

This README is for sharing the code with another developer, especially after deleting `node_modules`.

## 1) Requirements

- Node.js 18+ (Node 20 recommended)
- npm
- MongoDB (optional, only needed for API mode)

## 2) Fresh setup after deleting `node_modules`

From project root:

```bash
npm install
```

From backend folder:

```bash
cd backend
npm install
```

## 3) Environment files

### Frontend (`.env` at project root)

Create/edit `.env`:

```env
REACT_APP_API_URL=http://localhost:4000
# REACT_APP_MONGODB_URI=mongodb://127.0.0.1:27017/pixora
```

Behavior:
- If `REACT_APP_MONGODB_URI` is set to a non-empty value, frontend can use backend APIs.
- If `REACT_APP_MONGODB_URI` is missing/empty (or set to `none`), app works in localStorage-only mode (no API calls).

### Backend (`backend/.env`)

Create `backend/.env`:

```env
PORT=4000
# MONGODB_URI=mongodb://127.0.0.1:27017/pixora
FRONTEND_ORIGIN=http://localhost:3000
# FRONTEND_ORIGINS=http://localhost:3000,http://127.0.0.1:3000,http://localhost:5173
```

Notes:
- Use `FRONTEND_ORIGIN` for one frontend URL.
- Use `FRONTEND_ORIGINS` (comma-separated) for multiple URLs.
- If Mongo is not available, backend still runs but DB-backed endpoints return unavailable status.

## 4) Run the project

Open 2 terminals.

Terminal 1 (backend):

```bash
cd backend
npm run dev
```

Terminal 2 (frontend):

```bash
npm start
```

Frontend: `http://localhost:3000`  
Backend: `http://localhost:4000`

## 5) Useful scripts

From project root:

- `npm start` -> start frontend
- `npm run build` -> production frontend build
- `npm test` -> frontend tests
- `npm run server` -> start backend from root
- `npm run server:dev` -> run backend in watch mode from root

From `backend/`:

- `npm start` -> start backend
- `npm run dev` -> start backend with watch mode

## 6) Quick troubleshooting

- **Port 3000 already in use**
  - Stop old process or run on another port.
- **CORS error**
  - Ensure backend `FRONTEND_ORIGIN` / `FRONTEND_ORIGINS` includes your frontend URL.
  - Restart backend after changing env.
- **API not being called**
  - Set `REACT_APP_MONGODB_URI` in root `.env`, then restart frontend.

