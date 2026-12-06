# Prana

Prana is a client management and financial tracking system for Ethiopian health facilities and organizations. The system uses Vue 3 + Vite, an Express/Node.js API, Mongoose, and MongoDB. Monetary values are stored as MongoDB `Decimal128` and the application currency is ETB.

## Repository layout

- `apps/api` — Express API, authentication middleware, and Mongoose models.
- `apps/web` — Vue 3 application shell.

## Requirements

- Node.js 20+
- MongoDB replica set or MongoDB Atlas (transactions are required for financial workflows)

## Run locally

1. Copy `apps/api/.env.example` to `apps/api/.env`, set a long random `JWT_SECRET` and your MongoDB URI.
2. Install dependencies with `npm install`.
3. Start the API and web development servers with `npm run dev`.

The API listens on port 3000 by default; Vite serves the web app on port 5173 and proxies `/api` requests to the API.

## API baseline

- `GET /api/health` — service and database readiness.
- `POST /api/auth/login` — authenticate an active employee; returns a short-lived bearer token.
- `GET /api/auth/me` — return the authenticated employee and current role permissions.

Passwords are bcrypt-hashed, secrets are read from environment variables, and protected routes use authentication middleware. Do not expose password hashes or token secrets in API responses. The initial implementation provides the domain model foundation; business workflows (including payment verification, invoice generation, funding consumption, audit events, reporting and their permission-checked endpoints) should be added as transactional service operations before production use.

## Financial integrity notes

- `PAYMENTS` is the authoritative record of customer payments; only verified payments may affect invoice balances.
- Financial records are derived snapshots, not a second source of money movement.
- Preserve invoices, contracts and verified payments; use controlled correction records rather than silent deletion.
- Never use JavaScript floating-point arithmetic for money. Use `Decimal128` and a decimal arithmetic library in financial services.
- Configure production HTTPS, secure cookie/token policy, rate limiting, CORS allowlists, backups and monitoring before deployment.
