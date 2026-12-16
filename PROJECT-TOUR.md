# Codebase Tour — what to open when someone says "show me the code"

Keep this file open in a second VS Code tab. Every file below is real, and the line numbers
are where the interesting part starts.

---

## 0. First: open the folder the right way

Open the **project root** (the folder containing `backend`, `frontend`, `ml-service`), never a
sub-folder — otherwise VS Code cannot see all three parts.

```bash
code "C:\Users\piyus\Downloads\women-tech-mentorship-platform (2)\women-tech-mentorship-platform\women-tech-mentorship-platform"
```

Or: right-click the folder in File Explorer → **Open with Code**.

`node_modules`, `.venv`, `dist` and `__pycache__` are hidden from the sidebar by the included
`.vscode/settings.json`, so the tree shows only the 126 source files that were written for this
project. That is what makes it readable in a viva.

**Say this first:** "Three parts. React frontend, Node/Express API, and a separate Python ML
service. They talk over HTTP and share one MongoDB database."

---

## 1. The 60-second shape of the project

```
backend/            Node + Express — the server. Everything is checked here.
  server.js         starts it: connect DB, sync mentors, listen
  src/app.js        wires middleware and mounts /api
  src/routes/       URL → controller  (11 route files, 59 endpoints)
  src/controllers/  request handling + permission checks
  src/services/     business logic: wallet, booking, certificates, ML call
  src/models/       the 12 Mongoose schemas
  tests/            13 Jest + Supertest tests

frontend/           React + Vite — what the browser shows
  src/api/          10 files, one per backend resource
  src/pages/        one folder per role: learner, mentor, admin, auth, messages…
  src/components/   reusable pieces (BookingCard, MentorCard, Button…)
  src/routes/       which URL shows which page, and who is allowed

ml-service/         Python + Flask — the recommender
  app.py            the HTTP endpoint
  recommender/      TF-IDF + cosine similarity
```

---

## 2. Follow one click through the whole system (the best demo)

This is the single most convincing thing to show. Pick **Accept a request** and trace it.

| Step | File | Line | What you point at |
| --- | --- | --- | --- |
| 1 | `frontend/src/components/booking/BookingCard.jsx` | 24 | `viewerIsMentor` — the button is shown because of *who is logged in*, not because of which page it is |
| 2 | `frontend/src/api/booking.api.js` | — | one thin `axios` call, no logic in the UI |
| 3 | `backend/src/routes/booking.routes.js` | 19 | `protect` middleware, then validator, then controller |
| 4 | `backend/src/controllers/booking.controller.js` | 146 | `updateStatus` — who may do what |
| 5 | `backend/src/controllers/booking.controller.js` | 19 | `sameUser` — the ownership check |
| 6 | `backend/src/services/booking.service.js` | 54 | **`findOneAndUpdate({_id, status:'pending'})`** — the atomic guard |
| 7 | `backend/src/services/wallet.service.js` | 228 | `releaseBookingEarning` — 90 % to the mentor |
| 8 | `backend/src/services/certificate.service.js` | — | one certificate per booking, unique index |

**The sentence that lands:** "The database decides who wins, not the UI. Step 6 only matches if
the booking is still pending, so the second click finds nothing and does nothing."

---

## 3. If she asks "show me the database design"

Open `backend/src/models/` — 12 small files, each a schema with field types, required flags
and indexes. Show these four, in this order:

1. `User.js` — one collection for all three roles (`role: learner | mentor | admin`), password
   `select: false`.
2. `Booking.js` — status, price, `paymentStatus`, `mentorEarning`, `earningReleased`.
3. `Wallet.js` — one wallet per user, unique index on the owner.
4. `Certificate.js` — unique `certificateId` **and** unique `booking`, which is what makes a
   duplicate certificate impossible.

Then say: "Twelve collections, and the uniqueness is enforced by the database, not by an
`if` in JavaScript."

---

## 4. If she asks "where is the ML?"

`ml-service/recommender/mentor_recommender.py`:

- line 26 — `TfidfVectorizer(ngram_range=(1,2), sublinear_tf=True)` — turns each mentor profile
  into a weighted word vector, so rare skills count more than common words.
- line 108 — `cosine_similarity(...)` — the angle between the learner and every mentor; the
  smallest angle is the best match.

Then `backend/src/services/recommendation.service.js`:

- line 34 — the HTTP call to the Python service.
- line 38 — `AbortSignal.timeout(5000)` — a 5-second limit.
- line 104 — `source: 'fallback_database'` — if Python is down, the API still answers with
  keyword matching. "A broken recommender must never break the site."

---

## 5. If she asks "how do you stop double payments?"

Three files, in one breath:

1. `backend/src/services/wallet.service.js:43` — `incrementWallet` uses a single
   `$inc` operation, so concurrent updates add up instead of overwriting.
2. `backend/src/services/wallet.service.js:151` — `chargeBookingPayment` decrements only if
   the balance covers the fee; otherwise it refuses.
3. `backend/src/services/booking.service.js:54` and `:102` — the status guards.

Then give the numbers: "20 parallel top-ups gave exactly the right balance. 3 parallel
completes gave one payout and one certificate. 5 parallel accepts returned one confirmation."

---

## 6. If she asks "how do you know it works?"

Open `backend/tests/booking.test.js` — 10 tests, each named after a behaviour, not a function:

- accepts a pending request
- is idempotent on a second accept **and does not resend the email**
- blocks a different mentor
- does not accept an already-declined request
- lets the mentor complete and **issues a certificate**
- is idempotent when completing twice
- refuses to complete a still-pending session
- blocks a learner, blocks a foreign mentor
- lets an admin confirm and complete

Then run them live: **Terminal → Run Task → Test · Backend test suite** (or `npm test` in
`backend`). 13 pass in about 7 seconds.

---

## 7. The F5 demo (optional, very strong)

`.vscode/launch.json` is included, so breakpoint debugging works out of the box.

1. Open `backend/src/services/booking.service.js`, click in the gutter at **line 54** to set a
   red dot.
2. Press **F5** → choose **"1 · Backend API (debug)"**.
3. In the browser, click **Accept** on a pending request.
4. VS Code freezes on that line. Hover over `booking._id` and `status`. Press **F10** to step.
   The guard is now visible, not just described.

That is the difference between "I built a website" and "I built a system I can explain".

---

## 8. Useful VS Code shortcuts for the viva

| Keys | Does |
| --- | --- |
| `Ctrl+P` | jump to any file by name — fastest way to open a file she asks for |
| `Ctrl+Shift+F` | search the whole project, e.g. type `findOneAndUpdate` |
| `Ctrl+Shift+E` | back to the file tree |
| `Ctrl+B` | hide/show the sidebar (more room when projecting) |
| `Ctrl+` ` | open a terminal without leaving the editor |
| `Alt+Click` | open a second file side by side |
| `Ctrl+K Z` | zen mode — code only, nothing else on screen |

**Pro tip:** before the viva, press `Ctrl+P`, type the name of the file you will show, and
leave those tabs open in the order of section 2. Then you never fumble for a file.

---

## 9. Running it from inside VS Code (no separate terminals)

**Terminal → Run Task…** gives you these five:

| Task | What it starts |
| --- | --- |
| `Run · Backend (port 5000)` | the API |
| `Run · Frontend (port 5173)` | the website |
| `Run · ML service (port 8000)` | the recommender (optional) |
| `Data · Seed demo data` | resets all demo data |
| `Test · Backend test suite` | runs the 13 tests |

Start them in that order, each in its own terminal panel. They are the same commands as
`SETUP.md`, just without typing.

---

## 10. Honest answers, in one line each

- **No build step for the frontend in dev** — Vite serves the source directly; `npm run build`
  is only for deploying.
- **No TypeScript** — plain JavaScript with JSDoc-free simplicity; the schemas do the
  type-checking at runtime.
- **No Docker** — deliberately kept to `npm install` so it runs on a college laptop.
- **No payment gateway** — the wallet is simulated; the ledger is real, the money is not.
- **No automated frontend tests** — the frontend was verified in a browser; the guarantees that
  matter (money, permissions, certificates) are tested on the server, where they are enforced.
