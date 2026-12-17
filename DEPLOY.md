# EmpowerHer — putting it online

There are three ways to get a link you can send people.

| | Option A — from your laptop | Option B — Render | Option C — Vercel |
| --- | --- | --- | --- |
| Setup | one command, no accounts | ~20 minutes, two free accounts | ~20 minutes, two free accounts |
| Link | new one each run | permanent | permanent |
| Lives while | your laptop is on and the window is open | always | always |
| Expires | free tunnel, 60 minutes | never | never |
| Runs the ML recommender | yes | yes | no — the API ranks mentors itself |
| Good for | showing someone right now | submitting, CV, teacher, portfolio | the same, with a shorter path |

This file covers Options A and B. Option C needs no blueprint file — its settings live in Vercel's
own dashboard — so it is written up separately in **VERCEL.md**.

---

## Option A — a shareable link in one command

Double-click **`share-link.cmd`** in the project root (or run `./share-link.sh` in Git Bash).

It builds the frontend, starts the API and the ML recommender, loads the demo data if the
database is empty, opens a public HTTPS tunnel and prints the link:

```
  SHARE THIS LINK:

    https://xxxx-205-254-184-144.free.pinggy.net

  Verified working. Logins (password: password123):
    Mentor  mentor.demo@womentech.org
    Learner maya.learner@example.com
    Admin   admin@womentech.org
```

Send that link to anyone: it works on any device, no install, no login needed to look around.

How it works: the script builds the frontend with a **relative** API path and lets the Express
API serve it, so the whole app sits on one origin. That removes CORS from the picture and means
the link works on any domain the tunnel hands out. The script also downloads the app's
JavaScript through the tunnel and refuses a link that is too slow to be usable.

Options: `share-link.cmd --seed` reloads the demo data even if the database already has some
(this clears the configured database, so only for a demo database), and `--no-seed` never
touches it. With no option, it only loads the demo data when the database is empty. A link with
an empty mentor list is not worth sending, so the default is to fill an empty database.

Rules for this option:

- **Keep the window open.** Closing it, sleeping the laptop or losing internet takes the link down.
- **Free tunnels expire after 60 minutes.** Rerun the script for a fresh link; before a demo,
  start it a minute early and open the link once yourself so it is warm.
- **MongoDB must be running**, since the data lives on your laptop.
- **Git Bash is required** if you use `share-link.cmd` (it comes with Git for Windows). If it is
  not found, the script says so and tells you what to install, or run `bash share-link.sh` from
  any shell that has bash, ssh and curl.

---

## Option B — a permanent link on Render (recommended for submitting)

This takes about 20 minutes, needs two free accounts, and ends with a link that works at any
time from anywhere, laptop off:

```
https://empowerher-app.onrender.com
```

(That is the address this project expects, from the service name in `render.yaml`. Render appends
a suffix if a name is already taken, so **treat the URL on the service page as the real one** —
the section "If Render says a name is taken" below says what to update if it differs.)

What runs where:

```
empowerher-app   static React build      https://empowerher-app.onrender.com
empowerher-api   Node + Express          https://empowerher-api.onrender.com
empowerher-ml    Python recommender      https://empowerher-ml.onrender.com
MongoDB Atlas    free 512 MB database    (no public URL — only the API connects to it)
```

`render.yaml` in the project root describes all three services, so Render creates them in one
step. The database lives at MongoDB Atlas, because Render does not host MongoDB.

---

## Step 1 — Create the free database (MongoDB Atlas)

1. Go to https://www.mongodb.com/cloud/atlas/register and sign up (no card needed).
2. **Create** → choose **M0 / Free** → provider **AWS** → region closest to you, e.g.
   **Mumbai (ap-south-1)** → **Create Deployment**.
3. When it offers to create a user, set:
   - Username: `empowerher`
   - Password: click **Autogenerate**, then **copy it somewhere** — you need it in a moment.
4. **Network Access** → **Add IP Address** → **Allow access from anywhere** (`0.0.0.0/0`).
   Render's servers have changing addresses, so a fixed IP list will not work.
5. **Database** → **Connect** → **Drivers** → copy the string. It looks like:

   ```
   mongodb+srv://empowerher:<db_password>@cluster0.abcd123.mongodb.net/?retryWrites=true&w=majority
   ```

   Replace `<db_password>` with the password from step 3, and insert a database name before
   the `?`:

   ```
   mongodb+srv://empowerher:MyPassword123@cluster0.abcd123.mongodb.net/empowerher?retryWrites=true&w=majority
   ```

   Keep this line — it is the one value Render will ask you for.

## Step 2 — Get the code onto GitHub

The project lives at **https://github.com/KaandaPoha/women-tech-mentorship-platform** (public).
If you keep working on it, from the project folder:

```bash
git add -A
git commit -m "your change"
git push
```

Render redeploys automatically after a push.

## Step 3 — Create the three services on Render

1. Go to https://dashboard.render.com/register and sign up **with GitHub** (no card needed).
2. Open this one-click link:
   **https://render.com/deploy?repo=https://github.com/KaandaPoha/women-tech-mentorship-platform**
3. Render reads `render.yaml`, lists three services, and asks for one value:
   **`MONGODB_URI`** → paste the Atlas string from Step 1.
4. **Apply**. The first build takes about 5–8 minutes.

Your URLs are on each service page, and they follow the names in `render.yaml`:

| Service | URL |
| --- | --- |
| Frontend | `https://empowerher-app.onrender.com` |
| API | `https://empowerher-api.onrender.com` |
| ML | `https://empowerher-ml.onrender.com` |

Check the API first: open `https://empowerher-api.onrender.com/api/health`. It should say
`"status":"healthy"`. If it says 502, the service is still starting — wait a minute.

### If Render says a name is taken

Service names are unique across all of Render. Render then appends a suffix, which changes that
service's URL and breaks the references to it. Either way the fix is the same: rename it in
`render.yaml`, push, and update the values that point at it.

| Renamed | Also update |
| --- | --- |
| `empowerher-api` | `ML_SERVICE_URL` (API), `BACKEND_URL` (ML), `VITE_API_ORIGIN` (frontend) |
| `empowerher-ml` | `ML_SERVICE_URL` (API) |
| `empowerher-app` | `CLIENT_URL` (API) |

A hostname may be given with or without `https://` in all three settings — the app adds the
scheme (https for a real host, http for localhost), so you can paste exactly what the service
page shows.

## Step 4 — Put the demo data in the database

Atlas starts empty, so seed it **once** from your laptop. In `backend/.env`, temporarily point
`MONGODB_URI` at Atlas:

```ini
MONGODB_URI=mongodb+srv://empowerher:MyPassword123@cluster0.abcd123.mongodb.net/empowerher?retryWrites=true&w=majority
```

then, in the `backend` folder:

```bash
npm run seed
```

You should see `Database seeded successfully!` and the demo-login table. Check the
`Target database: …` line above it first: one cluster can hold several projects, and the seed
only ever clears the database named in the connection string. (If the string has no database name,
the script refuses to run rather than writing to MongoDB's default `test` database, which may
already belong to something else.) **Afterwards put
`MONGODB_URI` back** to `mongodb://localhost:27017/women-tech-mentorship`, so a later seed on
your laptop cannot wipe the hosted database.

The 55 sample mentors are added by the API itself on every boot, so they appear without any
extra step.

## Step 5 — Open the link and share it

Go to `https://empowerher-app.onrender.com`. Log in with the demo accounts (password
`password123`, the buttons on the login page fill them in):

| Role | Email |
| --- | --- |
| Mentor (Aisha) | `mentor.demo@womentech.org` |
| Learner (Maya) | `maya.learner@example.com` |
| Admin | `admin@womentech.org` |

That URL is the link you send to your teacher, your friends, or your CV.

---

## Runtime versions

`render.yaml` pins what this project was built and tested on, and the same versions are
committed as files so a service created by hand gets them too:

| Service | Setting | File |
| --- | --- | --- |
| API + frontend | `NODE_VERSION=24.14.1` | `backend/.node-version`, `frontend/.node-version` |
| ML service | `PYTHON_VERSION=3.13.14` | `ml-service/.python-version` |

The Python pin matters: Render's default for new services is now 3.14, while the recommender is
verified on Python 3.13 with scikit-learn 1.10, scipy 1.18 and pandas 3.1. If the ML build ever
fails while installing those three, that is the setting to look at.

## Things you should know about the free tier

- **A sleeping service wakes slowly.** Render idles a free web service after 15 minutes of no
  traffic; the next visit takes 30–60 seconds. So **open the link yourself one minute before a
  demo** and it will be warm for whoever you show.
- **The first recommendation may be keyword-based.** The API wakes the ML service when it
  boots, so by the time you click it is usually ready; if not, the dashboard still ranks
  mentors, just with the keyword fallback.
- **Everyone can log in as the admin.** The demo credentials are public in this file and in
  the app. That is fine for a college project, but it means anyone can change session states.
  Do not put real data in this database, and re-seed whenever you want a clean state.
- **Re-running `npm run seed` clears the database** named in `MONGODB_URI`. That is how you
  reset a messy demo: point it at Atlas, run it, point it back.
- **Atlas free tier** is 512 MB — far more than this demo needs — and never expires.

## Changing something later

Edit, commit, push. Render rebuilds the changed service in about two minutes. If you change a
frontend file, the static site rebuilds; if you change backend code, the API restarts.

## Taking it down

Render dashboard → each service → **Settings** → **Delete Service**. Delete the Atlas cluster
too if you are finished with it; the link stops working as soon as the services are gone.

## If something looks broken

| Symptom | Cause and fix |
| --- | --- |
| Page loads, spinner forever, console shows CORS error | `CLIENT_URL` on the API does not match the frontend URL. The API's log prints `CORS blocked origin <the one you actually used>`, so set exactly that value. Edit it in the Render dashboard and let the service restart. |
| Blank page at a URL like `/login` | A rewrite rule is missing. `render.yaml` includes `/* → /index.html`; re-apply the Blueprint. |
| `502` from the API | It is waking up or crashed. Open the service's **Logs** in Render. |
| Login says "session expired" | You re-seeded, so old tokens are invalid. Log in again. |
| Recommendations are "keyword" instead of ML | The ML service is asleep or still building. Open `https://empowerher-ml.onrender.com/health` once, then reload. |
| ML build fails installing scikit-learn, scipy or pandas | The Python version is not 3.13. Check `PYTHON_VERSION` on the service and that `ml-service/.python-version` exists in the repo. |
| Emails never arrive | Expected: `EMAIL_USER` / `EMAIL_PASS` are placeholders. Everything in the app still works. |

## Optional — your own domain

Render dashboard → **empowerher-app** → **Settings** → **Custom Domains** → add your domain
and point the DNS record it shows you. Then add the new URL to `CLIENT_URL` on the API,
comma-separated, e.g.
`https://empowerher-app.onrender.com,https://empowerher.yourdomain.com,http://localhost:5173`.