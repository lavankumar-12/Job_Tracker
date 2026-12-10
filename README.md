# CareerTrack — Job Application Tracker

A full-stack JavaScript job application tracker built for students and freshers to save job openings, track stage-by-stage progress, and manage assessments, interviews, and follow-ups.

## Tech Stack

- **Frontend:** React, Vite, React Router, Tailwind CSS (`client/`)
- **Backend:** Node.js, Express.js, Mongoose (`server/`)
- **Database:** MongoDB (`MONGODB_URI`)
- **Authentication & Security:** `bcrypt` password hashing, JWT stored in an `HttpOnly` cookie, double-submit CSRF protection (`X-CSRF-Token`), Helmet headers, and rate-limited auth endpoints

## Prerequisites

- **Node.js** v20+ (tested on Node v22) and **npm**
- **MongoDB** Community Server running locally (or a MongoDB connection URI)

## Environment Variables

Copy `.env.example` to `.env` in the repository root and update values as needed:

```bash
cp .env.example .env
```

| Variable | Description | Default / Example |
| --- | --- | --- |
| `MONGODB_URI` | MongoDB connection string | `mongodb://127.0.0.1:27017/job_tracker` |
| `PORT` | Backend Express server port | `5000` |
| `NODE_ENV` | `development`, `production`, or `test` | `development` |
| `JWT_SECRET` | Secret key used to sign JWT auth cookies (required in production) | `replace-with-a-long-random-secret-key` |
| `JWT_EXPIRES_IN` | JWT expiration window | `7d` |
| `COOKIE_SECURE` | Optional override for `Secure` cookie flag (`true`/`false`) | `true` in production |

## Local Setup

1. **Install dependencies** for both `server/` and `client/`:

   ```bash
   npm run install:all
   ```

2. **Start MongoDB** (for example, ensure the MongoDB service is running on `127.0.0.1:27017`).

3. **(Optional) Seed sample data**:

   ```bash
   npm run seed
   ```

   This creates a demo account (`student@example.com` / `password123`) with fictional sample applications and events.

4. **Run in development mode** (two terminals):

   - Terminal 1 — Backend API (`http://localhost:5000`):
     ```bash
     npm run dev:server
     ```
   - Terminal 2 — Frontend Vite dev server (`http://localhost:5173`, proxies `/api` to `:5000`):
     ```bash
     npm run dev:client
     ```

5. **Run in production mode** (serves built React app and API from the same origin):

   ```bash
   npm run build
   NODE_ENV=production npm start
   ```

## Tests & Linting

- **Run backend integration tests** (requires MongoDB reachable at `TEST_MONGODB_URI` or `mongodb://127.0.0.1:27017/job_tracker_test`):
  ```bash
  npm test
  ```
- **Run ESLint** across both `server/` and `client/`:
  ```bash
  npm run lint
  ```
- **Build production frontend bundle**:
  ```bash
  npm run build
  ```

## Features

- **Authentication & Security:** Register, sign in, and sign out with `bcrypt` password hashing, `HttpOnly` JWT cookies, CSRF protection, and auth rate limiting.
- **Job Applications:** Save and manage openings with company, role, location, job type, posting URL, deadline, notes, **Job Description snapshot** (for interview preparation), timestamped status history, and List/Kanban board views.
- **Events & Timeline:** Schedule, edit, complete, and remove assessments, interviews, and follow-ups with local timezone formatting.
- **Analytics Dashboard:** View weekly application totals, response and offer rates, stage funnel breakdown, 6-week submission trend, opportunity mix, upcoming schedule, and `Saved` deadlines.
- **Resume ATS Analyzer:** Upload PDF, DOCX, TXT, or MD resumes to get a 0–100 ATS score, section and contact audit, keyword alignment against a target role/job description, and actionable recommendations.

## Planned for Future Versions

- Automated email reminders
- Job-board scraping
- AI-assisted resume and application features
