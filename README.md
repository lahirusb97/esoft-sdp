# MediCare Clinic: appointment and clinic management

| Part | Technology | Folder | Address |
|---|---|---|---|
| Frontend | Next.js 16, shadcn, Tailwind | `frontend/` | http://localhost:3000 |
| Backend | NestJS 12, TypeORM, PostgreSQL | `backend/` | http://localhost:3001 |

Windows step-by-step instructions are in [SETUP_GUIDE.pdf](SETUP_GUIDE.pdf).

## First-time setup

1. Create a PostgreSQL database named `esoft`.
2. Copy `backend/.env.example` to `backend/.env` and `frontend/.env.example` to `frontend/.env`.
3. In `backend/.env` set `DB_PASSWORD` and `JWT_SECRET`.
4. Install, create the tables and add demo data:

```bash
cd backend
npm install --legacy-peer-deps
npm run migration:run
npm run seed

cd ../frontend
npm install
```

## Run

```bash
cd backend && npm run start:dev    # terminal 1
cd frontend && npm run dev         # terminal 2
```

## Demo accounts

`npm run seed` creates `admin@clinic.local`, `doctor@clinic.local`, `reception@clinic.local` and
`patient@clinic.local`. It prints their shared password (defined in `backend/src/database/seed.ts`).
For local development only.

## Email

Set `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER` and `SMTP_PASSWORD` in `backend/.env`.
A test inbox such as Mailtrap, or Mailpit running locally, works well. With `SMTP_HOST` empty,
notifications are saved and shown in the app but not emailed. Password setup and reset links are
only sent by email, so those features need SMTP.

## What each role can do

| Role | Features |
|---|---|
| Patient | Register, search doctors and services, book, reschedule, cancel, history, support tickets |
| Doctor | Manage slots, block and unblock availability, mark completed or no-show |
| Receptionist | Search and register patients, book on their behalf at their clinic, manage appointments |
| Administrator | Users, doctors, clinics, services, support tickets, reports with PDF export |

Everyone has a dashboard, profile and notifications. An account locks for 15 minutes after
5 failed logins; an administrator can unlock it.

## Changing the database

Edit the entities, then:

```bash
cd backend
npm run migration:generate
npm run migration:run
```

## Tests

End-to-end tests erase and use a database named `esoft_test`; create it first.

```bash
cd backend
npm test
npm run test:e2e
```

## Before going to production

- Set a long random `JWT_SECRET`, real SMTP settings, `FRONTEND_URL` and `NEXT_PUBLIC_API_URL`, and `NODE_ENV=production`.
- Serve both apps over HTTPS on the same domain. The frontend's login redirect expects the session cookie to reach it.
- Do not run the seed script.
- Add rate limiting on the login and password reset endpoints.

## Design notes

Diagram problems and how they were resolved, with the corrected ER, use case and class diagrams:
[docs/diagram-issues.md](docs/diagram-issues.md).
