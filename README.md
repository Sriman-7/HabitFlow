<p align="center"><img src="public/icon-192.png" width="86" alt="HabitFlow logo"></p>
<h1 align="center">HabitFlow</h1>
<p align="center"><strong>Build consistency, one day at a time.</strong></p>
<p align="center">A daily habit tracker, weekly planner, and personal progress dashboard for the web and Windows desktop.</p>
<p align="center">
  <img alt="React" src="https://img.shields.io/badge/React-19-087EA4?style=flat-square">
  <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-7-3178C6?style=flat-square">
  <img alt="Node.js" src="https://img.shields.io/badge/Node.js-24-339933?style=flat-square">
  <img alt="Electron" src="https://img.shields.io/badge/Electron-desktop-47848F?style=flat-square">
  <img alt="Supabase" src="https://img.shields.io/badge/Supabase-optional_cloud-3ECF8E?style=flat-square">
</p>

![HabitFlow desktop dashboard (fictional demo account)](docs/screenshots/dashboard-desktop.png)

## What is HabitFlow?

HabitFlow brings scattered routines and tasks into one personal workspace. Instead of counting only completed to-do items, it helps you define meaningful habits, measure partial progress, plan your week, and see how small actions accumulate. The dashboard combines habit tracking with water, sleep, reading, focus sessions, mood, energy, priorities and reflection.

The application supports a local-first mode with a loopback Node.js server and SQLite, plus an optional Supabase-backed cloud mode for account-based synchronization. It is built with React and TypeScript and includes an Electron Windows desktop wrapper.

## Features

| Area | What HabitFlow does |
| --- | --- |
| Daily dashboard | View today's scheduled habits, top three priorities, tasks, brain dump and daily progress. |
| Habit goals | Set custom units, quantities, start dates, repeat intervals and selected weekdays; log partial progress or complete a goal. |
| Weekly planning | Organize tasks across the week and track commitments visually. |
| Progress and analytics | Explore completion rates, history, streaks, yearly progress, challenges and earned milestones. |
| Focus and wellbeing | Use the focus timer, water tracker, sleep log, reading goal, mood and energy check-ins. |
| Journaling | Capture daily reflections and personal notes. |
| Personalization | Responsive layout, themes, profile artwork and customizable habit templates. |
| Accounts and storage | Demo data, local accounts, optional cloud login and synchronization across devices. |
| Reminders and reports | Local browser reminders, optional cloud Web Push, CSV reporting and browser print-to-PDF. |

### Designed for different screen sizes

<p align="center"><img src="docs/screenshots/dashboard-mobile.png" alt="HabitFlow mobile viewport using fictional demo data" width="280"></p>
<p align="center"><em>Actual application screenshots from its demo account; no personal habit data is included.</em></p>

## Getting started

### Requirements

- Node.js 24 with npm (the local backend uses `node:sqlite`).
- Chrome for the browser-based test suite.
- Windows x64 for the packaged desktop version.

### Run the local app

```bash
git clone https://github.com/Sriman-7/HabitFlow.git
cd HabitFlow
npm ci
npm run build
npm start
```

Open **http://127.0.0.1:4173** in a browser. The local server creates its SQLite database when needed. Use the demo account to explore the interface without an account or create a local username/password to start from an empty workspace. Local and cloud accounts are separate.

### Run the Windows desktop build

```bash
npm run desktop
```

The Electron package is produced in `release/HabitFlow-win32-x64/`. Open `HabitFlow.exe` on Windows. Closing the window hides it to the tray; use **Quit HabitFlow** from the tray to exit.

### Optional cloud setup

For a fresh project that you own, follow [Cloud setup](CLOUD.md). Never use another person's Supabase project or share a service-role key. A frontend publishable key is not a service-role credential.

## How it works

```mermaid
flowchart LR
  UI["React + TypeScript UI"] --> M["Habit scheduling + analytics"]
  UI --> L["Local Node.js API"]
  L --> DB[("SQLite")]
  UI -. optional cloud .-> C["Supabase Auth + API"]
  C --> P[("PostgreSQL with owner policies")]
  C --> W["Edge Functions + Web Push"]
  E["Electron Windows wrapper"] --> UI
```

- **Habit model:** date-aware rules determine which habits are due and calculate completion, streaks and milestones. Historical schedule changes preserve previous records.
- **Local API:** runs on loopback, stores account state and session records in SQLite and checks revisions before saving. Passwords are salted and hashed with scrypt.
- **Cloud sync:** stores account state in a revisioned JSON document. The merge module combines non-conflicting changes by habit ID and reports conflicts.
- **Reminders:** the optional cloud service uses per-device subscriptions, a service worker, scheduled dispatch and short-lived single-use dispatch tokens.
- **Privacy:** the application data is personal, so keep local database files, backups, environment files and production credentials out of Git. This repository contains source and fictional demo visuals, not account records.

## Project structure

```text
HabitFlow/
├── app.tsx                 # Main dashboard, analytics, account and settings
├── Planner.tsx             # Daily and weekly planning views
├── FocusMap.tsx            # Focus map
├── WaterCup.tsx            # Interactive hydration component
├── model.ts                # Habit data, date rules, history and milestones
├── moveTask.ts             # Planner task movement
├── merge.ts                # Conflict-aware cloud state merge
├── cloud.ts                # Cloud login, sync and push subscriptions
├── AccountForm.tsx         # Account interface
├── Recovery.tsx            # Cloud password recovery interface
├── Photo.tsx               # Profile photo handling
├── server.mjs              # Local HTTP API and SQLite storage
├── desktop.mjs             # Electron main process
├── package-desktop.mjs     # Windows packaging
├── public/                 # App icons, manifest and service worker
├── supabase/               # Database migrations and Edge Functions
├── docs/screenshots/       # Fictional demo screenshots
├── *-test.mjs              # Automated test scripts
└── test.mjs                # Browser and scheduling tests
```

## Tests

```bash
npm run check
npm run build
npm test
node auth-test.mjs
node cloud-test.mjs
node worker-test.mjs
```

The local browser tests use disposable SQLite databases. The cloud unit tests use local PGlite rather than a production database. The service worker test uses a simulated push. Desktop smoke tests require a packaged Windows build and a local `runtime/` directory. See the test source for preconditions. Production live-account test scripts are intentionally excluded.

## Limitations

- The local edition is for personal loopback use, not an internet-facing service. Local SQLite records are readable on disk; do not share the database and back it up with the server stopped.
- The optional cloud edition requires an internet connection and independently configured Supabase hosting. Local accounts do not automatically migrate to cloud accounts.
- Notification delivery depends on browser, operating system and user permissions. Physical-phone and fully terminated browser delivery are not established.
- Cloud configuration is supplied as a template, not production deployment credentials. This is a project repository, not an independent security audit.

## Maintainer

Built by **[Sriman-7](https://github.com/Sriman-7)**.

**Small steps. Visible progress. Sustainable consistency.**
