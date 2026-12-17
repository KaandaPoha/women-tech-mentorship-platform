# EmpowerHer — Women in Tech Mentorship Platform

A full-stack mentorship platform with learner and mentor dashboards, an ML-based mentor
recommender, in-app messaging, a demo wallet/payments ledger, and auto-issued certificates.

> Sharing this project with someone else? Send them **SETUP.md** — it has step-by-step install
> and run instructions for a fresh computer.

## Host it online (free)

**Option A — a shareable link in one command.** Double-click **`share-link.cmd`** (or run
`./share-link.sh` in Git Bash). It builds the frontend, starts the API and the ML service, loads
the demo data if the database is empty, opens a public HTTPS tunnel, checks the link actually
serves the app, and prints it:

```
  SHARE THIS LINK:
    https://xxxx-205-254-184-144.free.pinggy.net
```

The API serves the built frontend on the same origin, so there is no CORS setup and the link
works on any domain. The link lives while that window stays open; a free tunnel expires after
60 minutes, so rerun the script (a minute before a demo) for a fresh one.

**Option B — a permanent link on Render.**

[![Deploy to Render](https://render.com/images/deploy-to-render-button.svg)](https://render.com/deploy?repo=https://github.com/KaandaPoha/women-tech-mentorship-platform)

The button creates the three services from `render.yaml` in one step; you paste your MongoDB
Atlas connection string when asked. **DEPLOY.md** walks through the whole thing, including the
free database, seeding the demo data and sharing the link.

**Option C — a permanent link on Vercel.**

Vercel builds the frontend and runs the API as a function, so one address serves the whole app and
there is no CORS setup and nothing to keep running. **VERCEL.md** covers the GitHub push, the free
database, the environment variables and the first deploy. The Python recommender is not part of that
deployment — the API ranks mentors itself, as the note at the top of VERCEL.md explains.

## Stack

| Part | Tech | Port |
| --- | --- | --- |
| Frontend | React + Vite + Tailwind | 5173 |
| Backend | Node.js + Express + Mongoose | 5000 |
| ML service | Python Flask + scikit-learn | 8000 |
| Database | MongoDB | 27017 |

## Quick start

Run each block in its own terminal. MongoDB must be running — on Windows it normally installs
as a service that starts with the PC; use `net start MongoDB` in an admin terminal if it is
stopped.

```bash
# 1) Backend (API)
cd backend
npm install          # only needed the first time
npm run seed         # resets demo data — safe to re-run for a clean demo
npm run dev

# 2) ML recommender (optional)
cd ml-service
python -m venv .venv
.venv/Scripts/pip install -r requirements.txt      # macOS/Linux: .venv/bin/pip
.venv/Scripts/python app.py                        # macOS/Linux: .venv/bin/python

# 3) Frontend
cd frontend
npm install          # only needed the first time
npm run dev
```

Open http://localhost:5173. Each block needs its own terminal, and MongoDB must be running.
On a computer with nothing installed yet, follow **SETUP.md** instead — it covers installing
Node.js and MongoDB from scratch.

## Demo accounts

Password for every demo account: **password123**

| Role | Name | Email | Highlights |
| --- | --- | --- | --- |
| Admin | Ada Lovelace | `admin@womentech.org` | All sessions, wallet ledger, message oversight |
| Learner | Maya Lin | `maya.learner@example.com` | $110 wallet, 3 certificates, completed + pending sessions |
| Learner | Priya Sharma | `priya.learner@example.com` | $100 wallet, 1 certificate, refunded session |
| Mentor | Aisha Khan | `mentor.demo@womentech.org` | 2 pending requests, $90 earnings, unread chats |
| Mentor | Dr. Fei-Fei Li | `feifei@stanford.edu` | Free intro sessions, 1 pending request |
| Mentor | Margaret Hamilton | `margaret@apollo.org` | $36 earnings, one refunded session |

55 additional sample mentors are synced from the dataset with logins like
`men-001@sample.empowerher.org` (password `SampleMentor#2026!`).

The login page also has one-click demo account buttons.

## Feature tour

### Messaging
- Learner ↔ mentor 1-to-1 text chat (`/learner/messages`, `/mentor/messages`).
- Learners can message any active mentor from a mentor profile.
- Mentors can message learners who have booked a session with them.
- Unread counts, read receipts, 5-second polling for new messages.
- Admin gets a **read-only** oversight view at `/admin/messages`.

### Wallet & payments (demo)
- Learners top up a demo wallet at `/learner/wallet` (no real gateway).
- When a booking is requested, the mentor's hourly rate is reserved from the learner's wallet.
- Paid sessions earn the mentor 90% (10% platform fee); earnings are released when the mentor
  marks the session completed.
- Declined/cancelled sessions are refunded automatically to the learner's wallet.
- Mentors see earnings and can make demo withdrawals at `/mentor/wallet`.
- Admin sees all balances, top-ups, payments and payouts at `/admin/wallets`.

### Certificates
- Completing a session automatically issues a certificate to the learner.
- Learners view and print/save-as-PDF certificates at `/learner/certificates`.
- Each certificate has a unique ID; public verification:
  `GET /api/certificates/verify/:certificateId`.

### Session & mentor management
- Pending requests are visible only to the assigned mentor (and the admin oversight console).
- Mentors accept or decline a request from **Session Requests**.
- Admin can manage every session from `/admin/sessions` and approve mentors from **Manage Mentors**.

## API reference (new endpoints)

| Method | Endpoint | Description |
| --- | --- | --- |
| GET | `/api/messages/conversations` | List conversations (admin gets all) |
| POST | `/api/messages/conversations` | Start a conversation |
| GET | `/api/messages/conversations/:id` | Messages + auto mark read |
| POST | `/api/messages/conversations/:id` | Send a text message |
| GET | `/api/wallet/me` | Wallet, stats and recent transactions |
| POST | `/api/wallet/add-money` | Demo top-up |
| POST | `/api/wallet/withdraw` | Demo mentor withdrawal |
| GET | `/api/certificates/me` | Learner certificates |
| GET | `/api/certificates/:id` | Certificate detail (participant/admin) |
| GET | `/api/certificates/verify/:certificateId` | Public verification |
| GET | `/api/admin/overview` | Platform stats and money flow |
| GET | `/api/admin/bookings` | All sessions with filters |
| GET | `/api/admin/wallets` | All wallets, summary and recent transactions |
