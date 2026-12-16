# Putting EmpowerHer online (free)

This takes about 20 minutes, needs two free accounts, and ends with a link you can send
anyone: `https://empowerher-app.onrender.com`.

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

Service names are unique across all of Render. Rename the service in `render.yaml`, push, and
update the URLs that point at it:

| Renamed | Also update |
| --- | --- |
| `empowerher-api` | `ML_SERVICE_URL` (API), `BACKEND_URL` (ML), `VITE_API_ORIGIN` (frontend) |
| `empowerher-ml` | `ML_SERVICE_URL` (API) |
| `empowerher-app` | `CLIENT_URL` (API) |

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

You should see `Database seeded successfully!` and the demo-login table. **Afterwards put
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
| Page loads, spinner forever, console shows CORS error | `CLIENT_URL` on the API does not match the frontend URL. Edit it in the Render dashboard and let the service restart. |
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