# DarkFortune

Private giveaway platform for hosting controlled-access giveaways. Reaper-themed, featuring automatic winner draws, admin audit logs, and a kill switch.

## Stack

- **Frontend**: React 19 + Vite, Lucide icons, vanilla CSS
- **Backend**: Express 4, Firebase Admin SDK
- **Database**: Cloud Firestore
- **Scheduler**: Auto-draw winners when giveaway timers expire

## Setup

### 1. Firebase

- Create a Firebase project at [console.firebase.google.com](https://console.firebase.google.com)
- Enable Cloud Firestore
- Download a service account key and place it at `backend/serviceAccountKey.json`
- Deploy the Firestore rules: `firebase deploy --only firestore:rules`

### 2. Frontend

```bash
npm install
cp .env.example .env
# Fill in your Firebase config and API URL in .env
npm run dev
```

### 3. Backend

```bash
cd backend
npm install
cp .env.example .env
# Fill in ADMIN_PASSWORD_HASH, ADMIN_SECRET, etc.
node server.js
```

### 4. Admin Login

Default credentials (change the password hash in backend `.env`):
- **Username**: `Dark`
- **Password**: `DarkAdmin123`

## Deploy on Render

1. Push repo to GitHub
2. On Render → **New Web Service** → connect your repo
3. Set:
   - **Root Directory**: `backend`
   - **Build Command**: `cd .. && npm install && npm run build:production && mkdir -p public && cp -r dist/* public/`
   - **Start Command**: `node server.js`
4. Add **Environment Variables**:
   - `NODE_ENV` = `production`
   - `PORT` = `10000`
   - `ADMIN_USERNAME` = your admin username
   - `ADMIN_PASSWORD_HASH` = bcrypt hash of your password
   - `ADMIN_SECRET` = any random secret string
   - `GOOGLE_APPLICATION_CREDENTIALS` = `./serviceAccountKey.json`
   - `VITE_API_URL` = `https://your-app.onrender.com/api`
   - All `VITE_FIREBASE_*` vars from your `.env`
5. Upload `serviceAccountKey.json` to the backend directory via Render's secret files, or embed the JSON content in an env var and modify `server.js` to parse it

> **Note**: Render free tier sleeps after 15 min of inactivity. Use [UptimeRobot](https://uptimerobot.com) to ping `/api/health` every 10 min to keep the auto-draw scheduler alive.

## Firestore Rules

Already configured in `firestore.rules`:
- Public read on giveaways, entries, comments, audit logs
- All writes blocked from client (backend uses Admin SDK which bypasses rules)

## License

Private — not for redistribution.
