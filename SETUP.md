# Setup Guide — EmpowerHer (Women in Tech Mentorship Platform)

Written for a computer that has **nothing installed** — no Node.js, no MongoDB, no Python.
Do the steps in order; it takes about 15 minutes, mostly downloading. Internet is needed for
steps 1 and 2 only.

There are three parts, but only two are needed to use the app:

| Folder | What it is | Needed? | Runs on |
| --- | --- | --- | --- |
| `backend` | Node.js + Express REST API — the server | **yes** | http://localhost:5000 |
| `frontend` | React + Vite app — what you open in the browser | **yes** | http://localhost:5173 |
| `ml-service` | Python Flask mentor recommender | optional | http://localhost:8000 |

MongoDB is the database and is required. The ML service is optional: without it the backend
falls back to keyword matching and every screen behaves normally.

---

## Step 0 — Unzip it somewhere simple

Right-click the zip → **Extract All** and pick a path without brackets in it, for example
`C:\projects\`. You should end up with one folder containing `backend`, `frontend`,
`ml-service`, `README.md` and this file.

## Step 1 — Install the two programs that are actually required

**1. Node.js.** Download the **LTS** installer from https://nodejs.org (Windows `.msi`,
macOS `.pkg`) and click through it. Then **open a new terminal** and check:

```bash
node -v
npm -v
```

You need Node **18 or newer** — the frontend build tool will not start on an older version.
Both commands must print a version number.

**2. MongoDB Community Server (free).** Download from
https://www.mongodb.com/try/download/community and install with the default options.

- On **Windows**, leave **"Install MongoDB as a Service"** ticked. The database then starts
  automatically with the laptop, so you never have to start it yourself.
- **macOS:** `brew install mongodb-community && brew services start mongodb-community`
- **Linux:** install the package per MongoDB's instructions and enable the service.

If `mongod --version` is not recognised after reopening the terminal, the install is still
fine — the database simply is not on the PATH. Just make sure the **MongoDB** service shows
as *Running* in the Windows Services app.

> **Rather not install a database?** Create a free cluster at https://www.mongodb.com/atlas,
> copy its connection string, and paste it into `backend/.env` as `MONGODB_URI=...` in step 2.
> Then skip the MongoDB install above and go straight to step 2.

Python is only needed for the optional ML service — see step 6. Ignore it for now.

## Step 2 — Check the configuration files

The zip ships working `.env` files, so there is nothing to invent. Open these two in Notepad
and confirm they look like this:

`backend/.env`
```ini
PORT=5000
NODE_ENV=development
MONGODB_URI=mongodb://localhost:27017/women-tech-mentorship
JWT_SECRET=d08671bf5ac423e9
JWT_EXPIRE=7d
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USER=your_email@gmail.com
EMAIL_PASS=your_app_password
CLIENT_URL=http://localhost:5173
ML_SERVICE_URL=http://localhost:8000
```

`frontend/.env`
```ini
VITE_API_BASE_URL=http://localhost:5000/api
```

- **`MONGODB_URI`** — leave as-is for a local MongoDB. For Atlas, paste the string Atlas gave
  you and end it with a database name you recognise, e.g. `.../empowerher`.
- **`JWT_SECRET`** — change it to any long random string before using this for anything real.
- **`EMAIL_USER` / `EMAIL_PASS`** — placeholders on purpose. Booking emails are skipped;
  everything inside the app still works.

Nothing else needs editing.

## Step 3 — Start the backend (terminal 1)

Open a terminal **inside the `backend` folder**. On Windows: open the folder in File Explorer,
click the address bar, type `cmd`, press Enter. Then run these three:

```bash
npm install
npm run seed
npm run dev
```

- `npm install` downloads the server's libraries. Needs internet, first run only, takes a
  minute or two. **`node_modules` is not in the zip** — this step is what creates it.
- `npm run seed` builds the demo users, mentors, wallets, chats and certificates, and prints
  every login at the end. Run it once now.
- `npm run dev` starts the API and keeps logging requests. **Leave this window open.**

You should see `Server running in development mode on port 5000`. Confirm in a browser:
http://localhost:5000/api/health → `{"success":true,...}`.

## Step 4 — Start the frontend (terminal 2)

Open a **second** terminal inside the `frontend` folder and run:

```bash
npm install
npm run dev
```

`npm install` is first-run only. When Vite prints `Local: http://localhost:5173/`, open that
address in the browser.

Both terminals must stay open — one is the API, one is the website. Closing a terminal stops
that half. Dev mode needs no production build (`npm run build` is only for deploying).

## Step 5 — Log in

Password for every demo account: **password123**

| Role | Name | Email |
| --- | --- | --- |
| Admin | Ada Lovelace | `admin@womentech.org` |
| Learner | Maya Lin | `maya.learner@example.com` |
| Learner | Priya Sharma | `priya.learner@example.com` |
| Mentor | Aisha Khan | `mentor.demo@womentech.org` |
| Mentor | Dr. Fei-Fei Li | `feifei@stanford.edu` |
| Mentor | Margaret Hamilton | `margaret@apollo.org` |

The login page also has click-to-fill buttons for these accounts, so no email has to be typed.

**Two-minute tour:** log in as **Aisha Khan** → *Session Requests* → **Accept** a request (the
card becomes CONFIRMED) → *Messages* → **Mark as Completed**, which issues a certificate and
pays her wallet. Then log in as **Maya Lin** → *Certificates* → open and print it. Finally log
in as **Ada Lovelace** (admin) → *All Sessions*, *Wallet Ledger*, *Message Oversight*. The ML
service is not needed for any of this.

## Step 6 — ML service (optional)

Without it the app works and recommendations come from a keyword fallback. Install Python
3.10+ from https://python.org/downloads first (on Windows tick **"Add python.exe to PATH"**),
then in a third terminal inside `ml-service`:

```bash
python -m venv .venv
```

Activate that environment, then install and run:

**Windows (PowerShell):**
```powershell
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
python app.py
```

**Windows (Command Prompt):**
```bat
.venv\Scripts\activate.bat
pip install -r requirements.txt
python app.py
```

**macOS / Linux:**
```bash
source .venv/bin/activate
pip install -r requirements.txt
python app.py
```

It listens on port 8000. The learner dashboard then ranks mentors with TF-IDF and cosine
similarity instead of keyword overlap. The backend waits 5 seconds for it, so leave it out
entirely if you do not need it.

---

## Common problems

**PowerShell refuses to run npm — "npm.ps1 cannot be loaded because running scripts is
disabled on this system"**
Windows blocks scripts by default. Either run
`Set-ExecutionPolicy -Scope CurrentUser RemoteSigned` once in PowerShell and answer Y, or open
the folder's address bar and start **`cmd`** instead, where `npm` works as normal.

**`'node' is not recognized` / `nodemon: not recognised`**
Node.js did not install, or the terminal is an old one. Reopen the terminal (or restart the
laptop) and run `node -v` again.

**Backend starts but crashes with a MongoDB connection error**
The database is not running. Windows: Services → start **MongoDB**, or `net start MongoDB` in
an administrator terminal. macOS: `brew services start mongodb-community`. Still stuck? Point
`MONGODB_URI` at a free Atlas cluster.

**The page loads but login fails with a network error**
The backend terminal is closed, or the two `.env` files disagree. `frontend/.env` must say
`VITE_API_BASE_URL=http://localhost:5000/api` and the backend must be running on 5000. After
editing `frontend/.env`, stop and restart `npm run dev`.

**Login says the session expired, or the demo data looks wrong**
Run `npm run seed` again in `backend` and sign in again. An old token in the browser is
rejected, which is what that message means.

**Port already in use**
Each port is changed in a different place, and the other side must be told:

| Port | Where to change it | Also update |
| --- | --- | --- |
| Backend 5000 | `PORT` in `backend/.env` | `VITE_API_BASE_URL` in `frontend/.env` |
| Frontend 5173 | `npm run dev -- --port 5174` | `CLIENT_URL` in `backend/.env` (CORS) |
| ML 8000 | `server.port` at the bottom of `ml-service/app.py` | `ML_SERVICE_URL` in `backend/.env` |

Changing the frontend port does not affect `VITE_API_BASE_URL` — that value points at the
backend. It changes only when the backend port changes.

**An accepted request still shows as pending**
Refresh once. Accepting, declining and completing are safe to click twice: the server answers
"already confirmed" instead of creating a second effect, which is deliberate.

**Booking emails are not delivered**
Expected — the credentials in `backend/.env` are placeholders. Everything inside the app works
normally.

**Reset everything**
Stop both terminals and run `npm run seed` in `backend` again. That deletes and rebuilds every
collection in the configured database (`npm run seed` **clears the database named in
`MONGODB_URI`**, so never point that at data you want to keep; the script also refuses to run
when `NODE_ENV=production`). You do not need to drop anything by hand.
