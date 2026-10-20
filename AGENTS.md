# AGENTS.md

## Repo Shape
- This repo has two independent npm projects: `backend/` and `frontend-angular/`; there is no root `package.json` or workspace config.
- Install dependencies separately in each package with `npm install`; do not share or commit `node_modules/`, `.env`, `.angular/`, or `dist/`.
- `E:\Code\SAET` is not currently a Git repository, so do not rely on git status/diff for change tracking here.

## Backend
- Backend entrypoint is `backend/server.js`; run backend commands from `backend/`.
- Required setup: copy `backend/.env.example` to `backend/.env`, then import `backend/database.sql` into MySQL/MariaDB.
- Default backend port is `3015`; if `PORT` changes, update `frontend-angular/proxy.conf.json` because Angular proxies `/api` to `http://localhost:3015`.
- Useful commands from `backend/`: `npm run dev`, `npm start`, `npm run check`, `npm test`.
- `npm test` only runs `npm run check`; it is syntax checking via `node --check`, not a behavioral test suite.
- Health check is `GET http://localhost:3015/api/health`, and it requires the database connection to succeed for full `database: ok`.

## Frontend
- Frontend is Angular 22 in `frontend-angular/`; run frontend commands from that directory.
- Useful commands from `frontend-angular/`: `npm start`, `npm run build`, `npm run watch`.
- `npm start` runs `ng serve --open --proxy-config proxy.conf.json`; API calls use `environment.apiUrl = '/api'`.
- Routes are defined inline in `frontend-angular/src/main.ts`; there is no `app.routes.ts`.
- Angular build output is `frontend-angular/dist/saet-angular`; backend production serving expects `frontend-angular/dist/saet-angular/browser`.

## Verification
- Backend focused check: `cd backend && npm run check`.
- Frontend focused check: `cd frontend-angular && npm run build`.
- End-to-end local smoke path: import `backend/database.sql`, start backend, start frontend, log in with `admin / admin123`, generate a QR for an active operator, verify it, then test revoke/suspend behavior.
