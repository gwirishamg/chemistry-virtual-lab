# Chemistry Virtual Lab — Acid–Base Titration MVP

A full-stack starting point for the Chemistry Virtual Laboratory brief: React + TypeScript
frontend, Express + TypeScript backend, MySQL via Prisma, JWT auth, and one fully playable
experiment (acid–base titration) with real scoring and persistence.

This is a **working MVP**, not the entire 34-section spec. It implements Phases 1–6 from the
brief (auth, dashboard, experiment library, prep screen, interactive lab, titration engine,
notebook, scoring, mistake detection, completion, report, DB persistence) on a schema and
folder structure designed so you can add more experiments and the teacher/admin views without
rewriting anything.

## What's included
- Register / login with hashed passwords + JWT (`server/src/controllers/auth.controller.ts`)
- Experiment library API seeded with the titration experiment
- A real lab engine: rinse → fill burette → pipette analyte → indicator → titrate drop-by-drop
  or with the tap held open → record readings → repeat trials
- Server-side scoring (Procedure / Accuracy / Safety / Observations / Calculations / Final
  Result) computed from what the student actually did, stored in MySQL
- Downloadable/printable practical report per attempt
- Prisma schema covering User, Experiment, ExperimentAttempt, LabAction, Trial, Observation, Score

## What's stubbed / next steps
- Teacher dashboard route exists (`/api/teacher/attempts`) and returns real data, but there's no
  built UI page for it yet — `client/src/pages/Teacher.tsx` is a good place to start.
- Admin experiment/apparatus/chemical management CRUD isn't built — the `Experiment.config` JSON
  field is where a new experiment's engine parameters live, so an admin UI would mostly be a form
  writing to that.
- Only one experiment (titration) is implemented. `server/src/services/chemistry.service.ts` is
  where the reaction/pH model lives — a second experiment (e.g. redox titration) means a second
  service module plus a second React lab component that reads `experiment.config`.
- AI hint assistant isn't wired in. If you want it, add a `/api/attempts/:id/hint` route that
  calls the Anthropic API with the current attempt state and returns a guiding question, never
  the answer.
- The true concentration for an attempt is returned to the client on `start` so the lab UI can
  render live colour/pH changes without a network round trip per drop. That's fine for a learning
  tool but means a curious student could read it in devtools. If you need that to be tamper-proof,
  move `currentPH()` into a server endpoint the client calls on each addition instead.

## 1. Prerequisites

- Node.js 18+ and npm
- MySQL 8 running locally (or use the included `docker-compose.yml`)

## 2. Get a MySQL database

Easiest path — Docker:

```bash
docker compose up -d
```

This starts MySQL on `localhost:3306` with database `chemlab`, user `chemlab`, password `chemlab`.

No Docker? Install MySQL yourself and create a database:

```sql
CREATE DATABASE chemlab;
CREATE USER 'chemlab'@'localhost' IDENTIFIED BY 'chemlab';
GRANT ALL PRIVILEGES ON chemlab.* TO 'chemlab'@'localhost';
```

## 3. Backend setup

```bash
cd server
cp .env.example .env
npm install
npx prisma migrate dev --name init
npm run seed
npm run dev
```

The API runs at `http://localhost:4000`. Seeding creates the titration experiment and a demo
teacher account: `teacher@lab.local` / `password123`.

## 4. Frontend setup

In a second terminal:

```bash
cd client
npm install
npm run dev
```

The app runs at `http://localhost:5173` and talks to the API at `http://localhost:4000`.
Register a new student account from the app, or log in as the seeded teacher.

## 5. Project layout

```
chemistry-virtual-lab/
├── server/
│   ├── prisma/schema.prisma      Database models
│   ├── prisma/seed.ts            Demo experiment + teacher account
│   └── src/
│       ├── routes/               auth, experiments, attempts, teacher
│       ├── controllers/          request handlers
│       ├── services/
│       │   ├── chemistry.service.ts   pH/colour engine (the reaction model)
│       │   └── scoring.service.ts     score calculation from real attempt data
│       ├── middleware/           JWT auth + role checks
│       └── index.ts
└── client/
    └── src/
        ├── pages/                Landing, Login, Register, Dashboard, Prep, Lab, Complete, Report
        ├── components/           Burette, Flask, Notebook, TrialsTable
        ├── lib/chemistry.ts      client-side mirror of the pH/colour model, for live rendering
        └── api/client.ts         typed fetch wrapper
```

## 6. Adding a second experiment

1. Add a row via `prisma/seed.ts` with a new `slug` and a `config` JSON describing its reagents
   and target values.
2. Add a service in `server/src/services/` implementing that reaction's math.
3. Add a case in `attempts.controller.ts`'s scoring call to route to the right service by
   `experiment.slug`.
4. Duplicate `client/src/pages/Lab.tsx` (or generalise it) to read `experiment.config` and drive
   the right visuals.

This keeps the "extensible experiment engine" requirement from the brief without a rewrite.
