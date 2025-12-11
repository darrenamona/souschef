## 🚀 Quick Start

These are some additional extraneous instructons for the project

### Prerequisites
- Node.js LTS (v20+)
- npm
- Expo CLI
- Supabase account (free tier OK)

### Installation

1. **Clone the repository:**
```bash
git clone https://github.com/your-username/capstone-orange-8.git
cd capstone-orange-8
```

2. **Start everything with one command:**
```bash
cd apps/app
npm start
```

This will:
- Install all dependencies (frontend + backend)
- Start the backend API on `http://localhost:5001`
- Start the Expo frontend on `http://localhost:8081`

3. **Open the app:**
Like mentioned in the above section, users can also open the application via expo
- Press `w` for web browser
- Press `i` for iOS simulator
- Press `a` for Android emulator
- Or scan the QR code with Expo Go on your phone


## 📌 Next Steps

- Expand Supabase schema (e.g., `modules`, `streaks`).
- Add `/lessons` GET endpoint in the API for frontend consumption.
- Connect FastAPI service to analyze images (stretch goal).
- Add testing:
  - **Jest** for Node
  - **Pytest** for FastAPI
  - **Playwright** for E2E (web)
  - **Detox** for E2E (mobile, optional)

  ---
```bash
📦 SousChef Project Context (Capstone — Fall 2025)
🎯 Project Goal

SousChef = “Duolingo for cooking.”

Bite-size lessons, streaks, gamification, progress tracking.

MVP = account system, lessons, streaks, dashboard, web + mobile support.

Stretch = AI (vision/feedback), social features.

🗂️ Repo Structure
capstone-orange-8/
├── apps/
│   └── app/                # Expo React Native frontend (web + mobile)
│       ├── App.tsx
│       ├── assets/
│       └── src/
│           ├── screens/    # Dashboard, Lessons, etc.
│           ├── components/
│           ├── lib/        # supabase.ts (client)
│           └── navigation/
├── services/
│   ├── api/                # Node.js Express backend
│   │   ├── src/index.ts
│   │   └── .env (ignored)
│   └── ai/                 # Python FastAPI microservice
│       ├── app/main.py
│       └── .env (ignored)
├── infra/
│   └── sql/                # schema.sql + seed_lessons.sql
├── .gitignore
└── README.md

⚙️ Tech Stack

Frontend: Expo (React Native + Web via react-native-web), Supabase client, PostHog analytics (later).

Backend API: Node.js + Express (TypeScript, Nodemon for dev).

AI Service: Python + FastAPI (future: Torch, Transformers, OpenCV for CV/NLP).

Database/Auth: Supabase (Postgres, RLS enabled, Auth).

Infra: Supabase for DB, Cloudflare for DNS/Pages, Render for backend hosting.

Testing: Playwright (local version on-device with preconfigurations)

🔑 Environment Variables

apps/app/.env

EXPO_PUBLIC_SUPABASE_URL=https://your-project-id.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=your-anon-key


services/api/.env

PORT=5001
SUPABASE_URL=https://your-project-id.supabase.co
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key


services/ai/.env

PORT=8000


All .env files are gitignored.

🗄️ Database Schema (already applied)

lessons table (id, title, description, created_at)

user_progress table (user_id, lesson_id, completed, xp, updated_at)

RLS enabled with policies:

Lessons readable by all.

Users can only view/insert/update their own progress.

Seeded lessons already exist (Boiling Basics, Knife Skills, etc.).

🌐 Deployment Plan

Domain: Buy via Cloudflare Registrar (e.g. souschefhub.com).

Frontend: Cloudflare Pages (build: npx expo export:web, output: apps/app/web-build).

Backend API: Render free tier (Node/Express).

Domain: api.souschefhub.com.

AI Service: Render free tier later (Python/FastAPI).

Domain: ai.souschefhub.com.

DNS (Cloudflare):

@ → Cloudflare Pages frontend.

api → Render API service.

ai → Render AI service.

Free SSL/TLS handled by Cloudflare.

🛠️ Development Workflow

Local

Run API → cd services/api && npm run dev.

Run AI → cd services/ai && uvicorn app.main:app --reload --port 8000.

Run frontend → cd apps/app && npx expo start --web.

Cloudflare Pages

Auto-deploys frontend from GitHub on push.

Render

Deploys API/AI services from GitHub.

Free tier may sleep after 15min idle (2–10s cold start latency).

🛡️ Security

Supabase anon key is safe in frontend because RLS is enabled.

Service role key is backend only.

.env files are gitignored.

Can enable Supabase spending caps if credit card is added.

✅ Current Status

Local dev works for API + AI + frontend.

Supabase schema & seed applied, lessons exist.

README.md documents setup for teammates.

Next step = deploy frontend to Cloudflare Pages, backend to Render, wire up domain.
```

  ---

  ## Shorter AI Assistance Chat Query

```bash

I’m working on my SousChef capstone project (think “Duolingo for cooking”).
The repo has:

apps/app → Expo React Native frontend (with web via react-native-web)

services/api → Node.js + Express backend (TypeScript)

services/ai → Python FastAPI microservice (future AI/CV work)

infra/sql → schema + seed scripts for Supabase

Stack: Expo + Supabase (Auth/Postgres/RLS) + Node API + FastAPI (later) + Cloudflare Pages (frontend) + Render (backend).
The Supabase schema (lessons + user_progress) and policies are already applied, and lessons are seeded.

My plan:

Frontend on Cloudflare Pages (expo export:web → apps/app/web-build)

Backend API on Render free tier (api.souschefhub.com)

AI service later on Render (ai.souschefhub.com)

Domain managed with Cloudflare DNS + SSL

Please help me continue building and deploying this project with this setup.


```


- [ ] Deploy frontend to Cloudflare Pages
- [ ] Deploy backend API to Render
- [ ] Set up custom domain
- [ ] Add E2E tests with Playwright
- [ ] Implement streak tracking
- [ ] Add social features

- [ ] Deploy frontend to Cloudflare Pages
- [ ] Deploy backend API to Render
- [ ] Set up custom domain
- [ ] Add E2E tests with Playwright
- [ ] Implement streak tracking
- [ ] Add social features

## AI Context Based Chat Query