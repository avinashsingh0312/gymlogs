# GymLog

Personal workout tracker (Next.js 16 + MongoDB), built for phones.

- Routines with target sets, warm-up / drop / failure set types
- Workout logging with **last time's numbers, intensity and comment shown per set**
- **Intensity per set** (Easy / Moderate / Tough) and **a comment per set**
- **Weekly guard**: rolling 7 days, warns when a muscle goes over its set limit, when the same movement pattern is trained too often, and when a routine has redundant exercises
- Weekly plan check across all routines (× times per week)
- Progress per exercise: est. 1RM, heaviest weight, volume, best reps, PR badges
- Password-protected, autosaves while you log (keeps a copy on the phone if the network drops)
- JSON backup download

## 1. MongoDB (free)

1. Create a free cluster on [MongoDB Atlas](https://www.mongodb.com/atlas).
2. *Database Access* → add a user with a password.
3. *Network Access* → add `0.0.0.0/0` (Vercel uses changing IPs).
4. *Connect → Drivers* → copy the connection string.

The app creates its collections and loads the ~85-exercise library on first use.

## 2. Run locally

```bash
npm install
cp .env.example .env.local   # fill in the 4 values
npm run dev
```

Open http://localhost:3000 and log in with `APP_PASSWORD`.

## 3. Deploy on Vercel

1. Push this folder to a GitHub repo and import it in Vercel (framework: Next.js, no settings to change).
2. In *Settings → Environment Variables* add: `MONGODB_URI`, `MONGODB_DB` (optional), `APP_PASSWORD`, `AUTH_SECRET`.
   Generate `AUTH_SECRET` with `openssl rand -hex 32` (or any long random string).
3. Deploy.

## 4. Put it on your phone

Open the Vercel URL in Chrome on Android → ⋮ menu → **Add to Home screen / Install app**. It opens full-screen like an app.

## How the weekly guard counts

- Window: rolling last 7 days (not Mon–Sun).
- Every non-warm-up set counts as 1 set for the exercise's primary muscles and ½ for secondary muscles (changeable in Settings). Intensity doesn't affect counting.
- While logging or editing a routine, it adds this session's planned sets to what you already did, so you see the warning **before** doing the extra sets.
- Limits per muscle are editable in Settings (defaults ≈ 10–20 sets/week for big muscles).
- "Same movement" = exercises with the same pattern (e.g. barbell bench, dumbbell bench and machine chest press are all *Flat press*). You can change any exercise's muscles/pattern from its page.

## Project layout

```
app/                pages + API routes (app/api/*)
components/         UI (WorkoutLogger, RoutineEditor, GuardPanel, …)
lib/guard.ts        weekly guard logic (pure functions)
lib/exercise-library.ts   built-in exercises with muscle + pattern tags
lib/data.ts         MongoDB queries
proxy.ts            password gate
```
