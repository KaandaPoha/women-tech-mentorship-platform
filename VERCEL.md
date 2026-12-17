# EmpowerHer — a permanent link on Vercel

Vercel is the shortest route to a link you can send anyone: nothing to keep running, no tunnel that
expires, no window that has to stay open on your laptop. It builds the React frontend and runs the
Node API as a *function* — a small piece of code Vercel starts for each request — and the whole app
ends up on one address:

```
https://women-tech-mentorship-platform.vercel.app
```

The database lives at MongoDB Atlas (free), because Vercel does not host databases.

## What runs where

| Part | Where | How |
| --- | --- | --- |
| Frontend (React build) | Vercel | static files on Vercel's CDN |
| API (Node + Express) | Vercel | `api/index.js` hands each request to the same Express app |
| Database | MongoDB Atlas | free 512 MB cluster — far more than this demo needs |

**About the Python recommender.** `ml-service` is a long-running Flask service with heavyweight
dependencies (scikit-learn, scipy, pandas), which does not fit Vercel's per-request functions, so
this deployment leaves it out. Nothing breaks: the API already falls back to its own keyword scoring
when the recommender cannot be reached, so the learner dashboard still shows **Recommended Mentors
for You** — the same cards, ranked in the database instead of by the model. When you want the model
itself, run everything on the laptop with Option A (`share-link.cmd`), or host `ml-service` on
Render as in DEPLOY.md and set `ML_SERVICE_URL` on Vercel to that address.

Vercel also reads `vercel.json` from the repository: it installs `backend` and `frontend`
dependencies (`installCommand`), builds the frontend (`buildCommand`, output `frontend/dist`), and sends
every non-API path to the React app. The `functions` entry gives the handler its own install command
and 30-second limit, because a function in the `api/` folder installs its dependencies separately from
the build. All of that lives in the repository, which is why the settings below need no manual work.

One detail decides whether anything works, so it is worth repeating: a file in `api/` answers its own
name and nothing deeper. `api/index.js` therefore serves `/api` and only `/api` — on its own it does
**not** see `/api/auth/login`, and that request 404s before your code runs. The `rewrites` entry
`{"source": "/api/:path*", "destination": "/api"}` is what carries every path under `/api` to that
one function, and `api/index.js` puts the captured path back before handing the request to Express
(Vercel passes the destination and appends the segments as `?path=...`). Remove that rewrite and login,
bookings, messages and the wallet all stop working — which is exactly the shape this project was in
on its first deployment.

The root `package.json` holds nothing but `"engines": { "node": "24.x" }` on purpose — the real
manifests are `backend/package.json` and `frontend/package.json`. Its only job is to pin the Node.js
version, and since `vercel.json` sets the install and build commands, having a root manifest does not
make Vercel install or build anything at the root.

---

## Step 1 — Get the code onto GitHub

The project is already a git repository that points at
**https://github.com/KaandaPoha/women-tech-mentorship-platform**. After any change, from the project
folder:

```bash
git add -A
git commit -m "Describe what you changed"
git push
```

Nothing secret is pushed: `backend/.env` and `frontend/.env` are in `.gitignore` and stay on your
laptop, which is exactly why the values from Step 3 have to be entered in Vercel instead.

If `git push` asks for a password, GitHub wants a **personal access token** (Settings → Developer
settings → Personal access tokens → Fine-grained tokens), not your account password. Git for Windows
usually stores the credential after the first successful push, so this happens once.

## Step 2 — Create the free database (MongoDB Atlas)

Skip this only if you already made the cluster for Render.

1. https://www.mongodb.com/cloud/atlas/register — sign up (no card needed).
2. **Create** → **M0 / Free** → AWS → the region closest to you, e.g. **Mumbai (ap-south-1)** →
   **Create Deployment**.
3. **Database Access** → create a user (`empowerher`) and let it **Autogenerate** the password —
   **copy it**, you need it in the next step.
4. **Network Access** → **Add IP Address** → **Allow access from anywhere** (`0.0.0.0/0`). Vercel's
   functions have changing addresses, so a fixed list would block them.
5. **Database** → **Connect** → **Drivers** → copy the string and put your password and a database
   name into it:

   ```
   mongodb+srv://empowerher:MyPassword123@cluster0.abcd123.mongodb.net/empowerher?retryWrites=true&w=majority
   ```

   That one line is the only value you are forced to have for Step 3.

Two things about that string:

- **Name the database** (`/empowerher`, between the host and the `?`). Atlas' dialog leaves it out,
  and MongoDB then uses the database called `test` — which may already belong to another project,
  since one free cluster can hold several. `npm run seed` refuses to run at all if the name is
  missing, so this cannot be got wrong silently.
- **Keep it to one project per cluster only if you like.** The app touches nothing outside the
  database named in this string, so a cluster that already holds other data is fine — just point
  this string at a database name of its own.

## Step 3 — Import the project into Vercel

1. https://vercel.com/signup → **Continue with GitHub** (free Hobby plan, no card).
2. https://vercel.com/new → **Import Git Repository** → pick
   `women-tech-mentorship-platform` → **Import**.
3. On the **Configure Project** screen, leave everything as it is, except:
   - **Root Directory**: `./` (the repository root — not `frontend`)
   - **Framework Preset**: `Other`
   - **Build and Output Settings**: leave empty, `vercel.json` supplies them
4. Open **Environment Variables** and add these (only the first is required):

   | Name | Value | Why |
   | --- | --- | --- |
   | `MONGODB_URI` | the Atlas line from Step 2 | the database |
   | `JWT_SECRET` | any long random text, e.g. 40 characters | signs logins; without it a default placeholder is used |
   | `CLIENT_URL` | your Vercel address, once you know it | optional: the API already allows its own hostname |

   Leaving `ML_SERVICE_URL` unset is correct — that is the keyword-ranking mode described at the top.
5. **Deploy**. The first build takes about two minutes; the log ends with a `Ready` line.

## Step 4 — Let it settle, then check the link

Vercel's default runtime is now newer than the one this project was built and tested on, so the
repository pins Node 24 in the root `package.json` (`"engines": { "node": "24.x" }`). Vercel
honours that over its own default, so there is nothing to click. If you want to be certain the build
used it, the build log's first lines name the Node version.

Open, in this order:

```
https://<your-project>.vercel.app/api/health          ->  {"success":true,... "System operational"}
https://<your-project>.vercel.app                     ->  the home page
```

A `503` means the function ran but could not reach MongoDB, and the response says which of the two
causes applies:

- `Database is not configured: add MONGODB_URI…` — the variable is not on this deployment. Add it
  under **Settings → Environment Variables** (Production ticked), then **Redeploy** — a variable only
  reaches deployments made after it.
- `Database unreachable: … Network Access …` — the variable is there and the connection was refused.
  Atlas is not allowing this IP: **Network Access → 0.0.0.0/0** (Step 2 item 4).

The function tries the connection again on every request until it succeeds, so a fix takes effect on
the next reload — no redeploy or waiting for a cold start. The driver's own message is in the logs
(**Deployments → the deployment → Logs**), and `EXPOSE_DB_ERROR=1` as an environment variable puts a
masked version in the response while debugging; leave it unset afterwards.

## Step 5 — Put the demo data in the database

Atlas starts empty, and the demo logins on the login page (`admin@womentech.org`,
`mentor.demo@womentech.org`, `maya.learner@example.com`, password `password123`) exist only after
the seed script runs once. Run it from your laptop, pointed at Atlas — this is Step 4 of DEPLOY.md,
repeated here because everything else on this page is useless without it:

1. In `backend/.env`, temporarily set:
   ```ini
   MONGODB_URI=mongodb+srv://empowerher:MyPassword123@cluster0.abcd123.mongodb.net/empowerher?retryWrites=true&w=majority
   ```
2. In the `backend` folder: `npm run seed` → wait for `Database seeded successfully!`
   (The script refuses to run with `NODE_ENV=production`, because it clears the collections first,
   and it prints `Target database: …` before touching anything — check that name is the one you
   meant, especially on a cluster that holds other projects.)
3. **Put `MONGODB_URI` back** to `mongodb://localhost:27017/women-tech-mentorship`, so a later local
   seed cannot wipe the hosted database.

The 55 sample mentors are different: the API adds them itself on its first request, so they appear
without any extra step. That first visit takes a few seconds, and a reload shows them.

## Step 6 — Share it

That Vercel address is the link: send it to your teacher, put it on your CV, open it on your phone.
The login page has one-click buttons for the demo accounts.

Everyone who opens the link shares the same database, and the demo admin password is public in this
repository, so anyone can change session states. That is fine for a college project — just do not
put real data in it, and re-run Step 5 whenever you want a clean state.

## Changing something later

Edit, commit, push. Vercel rebuilds automatically and the link stays the same. To watch a deployment:
**Project → Deployments**.

## If something looks broken

| Symptom | Cause and fix |
| --- | --- |
| `503`, `Database is not configured…` | `MONGODB_URI` is not on the deployment: **Settings → Environment Variables**, Production ticked, then **Redeploy**. |
| `503`, `Database unreachable…` | Atlas **Network Access** does not include `0.0.0.0/0` (this affects your laptop too, not just Vercel), or the password in `MONGODB_URI` is wrong. Fix it and reload — the function retries on the next request. |
| Login fails but `/api/health` is fine | The demo accounts are missing: run Step 5 against the same database. |
| Every `/api/...` path answers `404 The page could not be found` (plain text, not JSON) | The rewrite from `/api/:path*` to `/api` is missing, so Vercel never hands the request to the function. Keep the `rewrites` entry in `vercel.json` and push. |
| Login says "invalid email or password" | The database has no demo accounts — Step 5 has not run against *this* database. |
| Blank page at a URL like `/login` | `vercel.json` is missing from the deployment: confirm it is committed to the repository root and push again. |
| Login says "session expired" / everyone got logged out | You re-seeded, so old tokens no longer match. Log in again. |
| First visit is slow, mentor list empty or short | The function is adding the 55 sample mentors to the empty database. Reload once. |
| Recommendations do not mention the ML model | Expected on Vercel — the Python recommender is not deployed, so the API ranks mentors itself. See the note at the top. |
| Build fails on `npm ci` | The lockfiles must be committed alongside `package.json`. Run `npm install` in `backend` (and `frontend`) locally, commit the lockfiles, push. |
| Function errors with `Cannot find module 'express'` / `'mongoose'` | The `functions` entry in `vercel.json` installs the backend's dependencies for the handler; if that entry is edited, keep its `installCommand` pointing at `backend`. |
| Deploy fails mentioning `maxDuration` | The plan does not allow 30-second functions. Delete the `maxDuration` line from `vercel.json`, push, and turn on Fluid compute in **Settings → Functions** if it is offered. |
| Build log shows a Node version warning | The root `package.json` pins `24.x`; if it is missing from the deployment, commit it and push. |
| Emails never arrive | Expected: `EMAIL_USER` / `EMAIL_PASS` are placeholders. Everything in the app works without them. |

## Optional — your own domain

**Project → Settings → Domains → Add**, type your domain, and point the DNS record Vercel shows you
at your registrar. Then add the new address to `CLIENT_URL` (comma-separated, e.g.
`https://empowerher.example.com,https://women-tech-mentorship-platform.vercel.app`) and redeploy,
so the API answers requests from both hosts.

## Taking it down

**Project → Settings → Delete Project** stops the link immediately, and the Atlas cluster can be
deleted from the Atlas dashboard. While it exists, the free plan costs nothing: functions are billed
per request, and this demo sees far too few to matter.

## Where the moving parts are

| File | What it does |
| --- | --- |
| `vercel.json` | install/build commands, static output, the `/api/:path*` → `/api` rewrite that reaches the function, and the SPA fallback |
| `package.json` (root) | pins the Node.js version Vercel builds and runs with |
| `api/index.js` | the only Vercel-specific code: rebuilds the path from the rewrite, one Express app, one database connection |
| `backend/tests/vercelHandler.test.js` | the regression test for that rewrite, in both path shapes |
| `backend/tests/vercelHandlerRetry.test.js` | proves a failed database attempt is retried on the next request |
| `backend/src/config/db.js` | `connectDB` for a long-lived process, `connectDBOnce` for functions |
| `backend/src/config/env.js` | reads the environment variables, allows the host's own hostname |
| `frontend/src/utils/constants.js` | a production build calls `/api` on its own origin |
