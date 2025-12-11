# SousChef 🍳

**The Duolingo of cooking — learn core kitchen skills with bite-size lessons, streaks, and progress tracking.**

---

## 📋 Official Project Submission Information

### Project Name and Description

**SousChef: A Gamified Cooking Education Application**

SousChef is a cross-platform web and mobile application (via Expo Go web) designed to teach college students how to cook through a gamified, recipe-based learning experience. Inspired by Duolingo's microlearning approach, SousChef guides users through progressively more challenging recipes that works to organically introduce cooking techniques within the context of preparing real world dishes. Instead of teaching culinary skills in isolation and off a static website, each recipe acts as a hands-on lesson where users gain familiarity with new techniques while cooking meals they can actually eat. The lessons allow users to get a step-by-step guide of each step to complete in the process.

The platform addresses a critical gap in college student life: many students struggle with cooking when living independently, citing time pressure, tight budgets, limited kitchen access, and low confidence in basic cooking skills. These barriers often lead to dependence on restaurant food and processed meals, negatively affecting nutrition, well-being, and academic performance.

SousChef combines structured, step-by-step recipe instruction with gamification elements including rewards, badges, animated progress tracking, and milestone celebrations. The application also features an AI-powered assistant (restricted to elevated users) that provides ingredient substitutions and searches for relevant cooking tutorial videos. Additional social features enable users to connect with friends, share photos of their culinary creations, and message one another, fostering a supportive learning community.

Built with React Native and Expo for cross-platform compatibility, a secure Node.js/Express backend API, and a Supabase PostgreSQL database with Row Level Security, SousChef delivers a secure, scalable, and engaging platform that makes cooking education approachable and sustainable for students.


### 🌐 Application Builds and Links

- **Live Website:** [https://souschefhub.com](https://souschefhub.com)
- **Backend API:** Hosted on Render at api.souschefhub.com

**Note:** Mobile builds of the web app are available through Expo. The web version is fully accessible at the hosted website above. 

A standalone Android APK is not currently distributed; mobile access is provided via Expo Go.

---

### 📥 Installation Instructions

#### Prerequisites
- **Node.js** version 18 or higher (LTS recommended)
- **npm** (comes with Node.js)
- **Expo CLI** (optional, for mobile development)
- A modern web browser (Chrome, Firefox, Safari, Edge)

#### Installation Steps

1. **Clone the repository:**
   ```bash
   git clone https://github.com/uva-cs4971-f25/capstone-orange-8.git
   cd capstone-orange-8
   ```

2. **Navigate to the app directory:**
   ```bash
   cd apps/app
   ```

3. **Install all dependencies:**
   ```bash
   npm install
   ```

   This will automatically install all necessary dependencies for both the frontend and backend services. Ensure you have npm installed before running this command.

4. **Start the application:**

  The overall easiest way to start the applicaton is to travel to apps/app and run the following command:

   ```bash
   npm start
   ```

   This single command will:
   - Install any remaining dependencies (if not already installed)
   - Start the backend API server on `http://localhost:5001`
   - Start the Expo development server on `http://localhost:8081`
   - This works via npm concurrently

5. **Access the application:**

   Once the Expo development server starts, you have several options:
   - Press `w` to open the app in your **web browser**
   - Scan the QR code with the **Expo Go** app on your mobile device to open the web app on your phone

6. **Alternative: Manual server start**

   If you prefer to run the backend and frontend separately:
   ```bash
   # Terminal 1 - Backend API
   cd services/api
   npm run dev

   # Terminal 2 - Frontend
   cd apps/app
   npm run frontend
   ```

7. **Additional ways to start the frontend (not recommended):**

   You can also start the frontend using Expo CLI directly, but **you must start the backend separately**:
   ```bash
   # Terminal 1 - Backend API
   cd services/api
   npm run dev

   # Terminal 2 - Frontend with Expo CLI
   cd apps/app
   npx expo start --web
   ```

   Or if you have Expo CLI installed globally:
   ```bash
   expo start --web
   ```

   **Note:** These methods only start the frontend. The backend API must be running separately for full functionality. These will also give you access to the QR code to be able to run the project.

### 📖 Usage Instructions

#### Getting Started

1. **Create an account:**
   - Visit [souschefhub.com](https://souschefhub.com)
   - Sign up using email/password or Google OAuth
   - Complete the onboarding flow

2. **Navigate the app:**
   - Use the bottom navigation bar to access:
     - **Dashboard:** View available lessons, progress, and earned badges
     - **Lessons:** Browse and start cooking lessons
     - **Profile:** Manage your account and view achievements
     - **Friends:** Connect with other users
     - **Messages:** Chat with friends
     - **Gallery** See dishes users have prepared

#### Using Lessons

1. **Select a lesson** from the dashboard or lessons screen
2. **Follow step-by-step instructions** that include:
   - Ingredient lists
   - Action descriptions
   - Timing guidance
   - Tips and tricks
   - Optional images and videos
3. **Mark steps as complete** as you cook
4. **Complete the end-of-lesson quiz** to test your knowledge
5. **Earn XP and badges** upon successful completion (XP is saved to user account, badge is displayed on user profile)

#### AI Assistant (Elevated Users Only)

- Open the **AI assistant modal** from within any lesson
- Ask for **ingredient substitutions**: "What can I use instead of heavy cream?"
- Request **cooking tutorial videos** for specific techniques
- The assistant understands the current recipe context

#### Social Features

- **Search for users** by username or email
- **Send friend requests** to connect with other learners
- **Share photos** of your completed dishes in the Gallery
- **Send messages** to friends for tips and encouragement

#### Progress Tracking

- Track **completed lessons** and upcoming challenges
- Unlock **badges** for milestones and achievements
- Monitor **progress within lessons** with visual indicators

---

### 📚 Sources Used

#### External APIs and Services

- **OpenAI API** - [https://platform.openai.com/docs/overview](https://platform.openai.com/docs/overview)
  - Used for AI-powered ingredient substitution suggestions
- **YouTube Data API v3** - [https://developers.google.com/youtube/v3/docs](https://developers.google.com/youtube/v3/docs)
  - Used for searching cooking tutorial videos
- **Google OAuth 2.0** - [https://developers.google.com/identity/protocols/oauth2](https://developers.google.com/identity/protocols/oauth2)
  - Used for Google sign-in authentication
- **Google reCAPTCHA** - [https://developers.google.com/recaptcha/intro](https://developers.google.com/recaptcha/intro)
  - Used for bot protection on signup and login flows
- **Supabase** - [https://supabase.com/docs](https://supabase.com/docs)
  - PostgreSQL database, authentication, and Row Level Security
- **Cloudflare** - [https://developers.cloudflare.com/](https://developers.cloudflare.com/)
  - DNS management, SSL/TLS, and frontend hosting (Cloudflare Pages)
- **Render** - [https://render.com/docs](https://render.com/docs)
  - Backend API hosting

#### Development Frameworks and Libraries

- **Three.js** - [https://threejs.org/docs/](https://threejs.org/docs/)
  - Used for 3D graphics and animations in the app
- **React Native & Expo** - Cross-platform mobile and web development framework
- **Node.js & Express** - Backend API framework
- **TypeScript** - Type-safe development across frontend and backend

#### Generative AI Usage

The development team (capstone-orange-8) used **Generative AI tools** throughout the project to:
- Answer questions about documentation and API usage
- Assist with debugging and troubleshooting technical issues
- Generate boilerplate code structures and configurations
- Provide explanations of complex technical concepts
- Suggest best practices for security, performance, and architecture

Generative AI was used as a learning and development aid, with all code reviewed, tested, and validated by team members before integration.

### 🎥 Project Demo Video

[![SousChef Demo](https://img.youtube.com/vi/I2t_fhmWW8g/maxresdefault.jpg)](https://youtu.be/I2t_fhmWW8g)

*Click the image above to watch our project demonstration on YouTube*

This is the end of the requirements the final project submission asked for. Below is additional content regarding the project.

---

## 🎯 Project Goal

SousChef is a gamified cooking education platform inspired by Duolingo. Learn fundamental kitchen skills through bite-size interactive lessons, track your progress with streaks and XP, and build your cooking expertise one step at a time.

### Key Features (MVP)
- ✅ Account system with email/password and Google OAuth
- ✅ Interactive cooking lessons with step-by-step instructions
- ✅ Progress tracking with step-based completion
- ✅ AI-powered ingredient substitution assistant
- ✅ YouTube video search for cooking tutorials
- ✅ Badges and achievements
- ✅ Cross-platform support (Web, iOS, Android) via web app

### Stretch Goals
- AI-powered cooking lesson creation and feedback (vision/NLP)
- Social features (friends, sharing recipes)
- Advanced analytics and progress tracking

## 🏗️ Project Structure

```
capstone-orange-8/
├── apps/
│   └── app/                   # Expo React Native frontend
│       ├── src/
│       │   ├── components/    # Reusable components
│       │   ├── screens/       # Screen components
│       │   ├── contexts/      # React contexts (Auth)
│       │   ├── data/         # Lesson data
│       │   ├── lib/          # Utilities (Supabase client)
│       │   └── utils/        # API utilities
│       ├── assets/            # Images, icons
│       └── package.json
│
├── services/
│   └── api/                  # Node.js/Express backend
│       ├── src/
│       │   └── index.ts      # API endpoints
│       ├── .env              # API keys (not committed)
│       └── package.json
│
└── infra/
    └── sql/                   # Database schema + seed data
        ├── schema.sql
        └── seed_lessons.sql
```

## ⚙️ Tech Stack

**Frontend:**
- React Native + Expo
- React Navigation
- Supabase JS Client
- TypeScript

**Backend:**
- Node.js + Express
- TypeScript
- OpenAI API (for ingredient substitutions)
- YouTube Data API v3 (for video search)
- Google OAuth 2.0
- Google reCAPTCHA v2
- Google reCAPTCHA v3
- Cloudflare Turnstiles

**Database:**
- Supabase (PostgreSQL)
- Row Level Security (RLS) enabled
- Real-time subscriptions

## 🗄️ Database Schema

The project uses Supabase (PostgreSQL) with Row Level Security (RLS) enabled across all tables.

### Core Tables

**Lessons Table:**
```sql
create table if not exists lessons (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text,
  created_at timestamp with time zone default now()
);
```

**User Progress Table:**
```sql
create table if not exists user_progress (
  user_id uuid not null references auth.users(id) on delete cascade,
  lesson_id uuid not null references lessons(id) on delete cascade,
  completed boolean not null default false,
  completed_at timestamp with time zone,
  xp int not null default 0,
  updated_at timestamp with time zone default now(),
  primary key (user_id, lesson_id)
);

-- Index for efficient completion queries
create index if not exists idx_user_progress_completed_at
on user_progress(user_id, completed_at)
where completed = true;
```

**Profiles Table:**
```sql
create table if not exists profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text unique,
  full_name text,
  avatar_url text,
  is_elevated boolean not null default false,
  created_at timestamp with time zone default now()
);

-- Case-insensitive unique username
create unique index profiles_username_lower_key
on public.profiles (lower(username))
where username is not null;

-- Username validation constraints
alter table public.profiles
  add constraint profiles_username_trimmed check (username is null or username = btrim(username));
alter table public.profiles
  add constraint profiles_username_length check (username is null or length(username) between 3 and 30);
alter table public.profiles
  add constraint profiles_username_chars check (username is null or username ~ '^[A-Za-z0-9_]+$');
```

**Lesson Ratings Table:**
```sql
create table if not exists lesson_ratings (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  lesson_id uuid not null references lessons(id) on delete cascade,
  rating smallint not null check (rating between 1 and 5),
  rated_at timestamp with time zone not null default now(),
  created_at timestamp with time zone not null default now(),
  updated_at timestamp with time zone not null default now(),
  unique(user_id, lesson_id)
);

create index if not exists idx_lesson_ratings_user on lesson_ratings(user_id);
create index if not exists idx_lesson_ratings_lesson on lesson_ratings(lesson_id);
create index if not exists idx_lesson_ratings_lesson_avg on lesson_ratings(lesson_id, rating);
```

### Social Features Tables

**Friends Table:**
```sql
create table if not exists friends (
  user_id uuid not null references auth.users(id) on delete cascade,
  friend_id uuid not null references auth.users(id) on delete cascade,
  status text not null default 'pending', -- pending | accepted | blocked
  created_at timestamp with time zone default now(),
  primary key (user_id, friend_id)
);
```

**Messages Table:**
```sql
create table if not exists messages (
  id uuid primary key default gen_random_uuid(),
  sender_id uuid not null references auth.users(id) on delete cascade,
  recipient_id uuid not null references auth.users(id) on delete cascade,
  content text not null,
  created_at timestamp with time zone default now()
);
```

**Pending Email Changes Table:**
```sql
create table if not exists pending_email_changes (
  user_id uuid primary key references auth.users(id) on delete cascade,
  pending_email text not null,
  created_at timestamp with time zone default now()
);
```

**Presentation Feedback Table:**
```sql
create table if not exists presentation_feedback (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  progress_text text check (char_length(progress_text) <= 500),
  clarity_text text check (char_length(clarity_text) <= 500),
  question_text text check (char_length(question_text) <= 500),
  strengths_text text check (char_length(strengths_text) <= 500),
  challenges_text text check (char_length(challenges_text) <= 500),
  q_progress_on_track smallint not null check (q_progress_on_track between 1 and 5),
  q_explained_clearly smallint not null check (q_explained_clearly between 1 and 5),
  q_understanding_challenges smallint not null check (q_understanding_challenges between 1 and 5),
  q_will_meet_goals smallint not null check (q_will_meet_goals between 1 and 5),
  q_earn_50_xp smallint not null check (q_earn_50_xp between 1 and 5),
  created_at timestamptz not null default now()
);
```

### Row Level Security Policies

All tables have RLS enabled. Key policies include:

**Lessons & Progress:**
```sql
-- Public can read lessons
create policy "Public can read lessons" on lessons for select using (true);

-- Users can only access their own progress
create policy "Users can view their own progress" on user_progress for select using (auth.uid() = user_id);
create policy "Users can insert their own progress" on user_progress for insert with check (auth.uid() = user_id);
create policy "Users can update their own progress" on user_progress for update using (auth.uid() = user_id);
```

**Profiles:**
```sql
-- Public can read all profiles
create policy "Public can read profiles" on profiles for select using (true);

-- Users can manage their own profile
create policy "Users can upsert own profile" on profiles for insert with check (auth.uid() = id);
create policy "Users can update own profile" on profiles for update using (auth.uid() = id) with check (auth.uid() = id);
```

**Lesson Ratings:**
```sql
-- Users can view their own ratings
create policy "Users can view own ratings" on lesson_ratings for select using (auth.uid() = user_id);

-- Users can only rate completed lessons
create policy "Users can insert own ratings" on lesson_ratings for insert
with check (
  auth.uid() = user_id
  and exists (
    select 1 from user_progress up
    where up.user_id = auth.uid() and up.lesson_id = lesson_ratings.lesson_id and up.completed = true
  )
);
```

**Social Features:**
```sql
-- Users can view friendships they're involved in
create policy "Users can view their friendships" on friends for select
using (auth.uid() = user_id or auth.uid() = friend_id);

-- Users can only read messages they sent or received
create policy "Users can read own conversations" on messages for select
using (auth.uid() = sender_id or auth.uid() = recipient_id);
```

### Key Functions

**Complete Lesson:**
```sql
-- Marks a lesson as completed and awards XP
select complete_lesson('<lesson-uuid>');
-- Returns: {"success": true, "already_completed": false}
```

**Rate Lesson:**
```sql
-- Rate a completed lesson (1-5 stars)
select rate_lesson('<lesson-uuid>', 5);
-- Returns: {"success": true} or {"success": false, "error": "lesson_not_completed"}
```

**Get Lesson Average Rating:**
```sql
-- Get average rating and count for a lesson
select get_lesson_avg_rating('<lesson-uuid>');
-- Returns: {"average": 4.5, "count": 10}
```

**Admin Update Elevated Status:**
```sql
-- Backend-only function to grant/revoke elevated status
select admin_update_elevated_status('<user-uuid>', true);
```

### Seeding Data

The database comes pre-seeded with cooking lessons. To add or update lessons:

**Current Lessons in Production:**
```sql
INSERT INTO lessons (title, description)
VALUES
  ('Scrambled Eggs', 'Creamy, fluffy eggs every time'),
  ('Boiling Pasta', 'Master perfectly al dente pasta'),
  ('Bolognese Pasta', 'Rich, hearty Italian meat sauce'),
  ('Cooking Rice', 'Perfect, fluffy rice on the stove'),
  ('Toasting Bread', 'Golden, crispy toast consistently')
ON CONFLICT DO NOTHING;
```

**To reset and re-seed (use with caution):**
```sql
truncate table lessons restart identity cascade;

insert into lessons (title, description)
values
  ('Scrambled Eggs', 'Creamy, fluffy eggs every time'),
  ('Boiling Pasta', 'Master perfectly al dente pasta'),
  ('Bolognese Pasta', 'Rich, hearty Italian meat sauce'),
  ('Cooking Rice', 'Perfect, fluffy rice on the stove'),
  ('Toasting Bread', 'Golden, crispy toast consistently');
```

**Verify lessons:**
```sql
SELECT id, title, description FROM lessons ORDER BY created_at DESC;
```

## 🎯 Key Features

### Authentication
- Email/password sign up and sign in
- Google OAuth integration
- Persistent sessions across devices
- Profile management

### Cooking Lessons
- Interactive step-by-step instructions
- Progress tracking (step-based)
- Recipe context for AI assistance
- Badges and achievements

### AI Assistant (SousChef)
- **Ingredient Substitution:** Get suggestions for ingredient alternatives
- **Video Search:** Find YouTube cooking tutorials for specific techniques
- **Smart Context:** Understands current recipe step and overall recipe

### Data Management
- Row Level Security (RLS) enabled
- User-specific progress tracking
- Lessons stored in Supabase
- Real-time data synchronization

## 🔧 Development Workflow

### Start Development Servers
```bash
cd apps/app
npm start
```

This runs both backend and frontend concurrently.

### Manual Server Start
```bash
# Terminal 1 - Backend
cd services/api
npm run dev

# Terminal 2 - Frontend
cd apps/app
npm run frontend
```

## 📝 API Endpoints

**Backend API (`http://localhost:5001` / `https://api.souschefhub.com`)**

### Public Endpoints

- `GET /health` - Health check endpoint
  - Returns: `{ ok: true }`

### Authentication Endpoints

- `POST /auth/guard-status` - Check login guard status for an identifier
  - Body: `{ identifier: string }`
  - Returns: `{ requireCaptchaV2: boolean, cooldownRemainingSec: number }`

- `POST /auth/record-login-failure` - Record a failed login attempt
  - Body: `{ identifier: string }`
  - Returns: Guard status with failure count

- `POST /auth/record-login-success` - Clear login guard after successful login
  - Body: `{ identifier: string }`
  - Returns: `{ ok: true }`

### Verification Endpoints

- `POST /verify/recaptcha-v3` - Verify Google reCAPTCHA v3 token
  - Body: `{ token: string, action?: string }`
  - Returns: `{ success: boolean, score: number, action: string }`
  - Minimum score threshold: 0.5

- `POST /verify/recaptcha-v2` - Verify Google reCAPTCHA v2 token
  - Body: `{ token: string }`
  - Returns: `{ success: boolean }`

### AI Endpoints (Elevated Users Only)

- `POST /api/chatgpt/substitute` - Get AI-powered ingredient substitution suggestions
  - Requires: Bearer token (elevated users only)
  - Body: `{ ingredient: string, currentStep: object, recipeContext: object }`
  - Returns: `{ success: boolean, substitute: string }`
  - Uses: OpenAI GPT-3.5-turbo

- `POST /api/youtube/search` - Search for cooking tutorial videos
  - Requires: Bearer token (elevated users only)
  - Body: `{ query: string, maxResults?: number }`
  - Returns: `{ success: boolean, videos: array, query: string, totalResults: number }`
  - Filters: Short duration, high definition videos

- `POST /api/chatgpt/generate-recipe` - Generate a random AI recipe
  - Requires: Bearer token (elevated users only)
  - Body: none
  - Returns: `{ success: boolean, recipe: LessonContent }`
  - Uses: OpenAI GPT-4o-mini for beginner-friendly recipes

### Admin Endpoints (Admins Only)

- `POST /api/admin/search-user` - Search users by email, username, or name
  - Requires: Bearer token (admin only)
  - Body: `{ searchTerm: string }`
  - Returns: `{ success: boolean, users: array }`

- `POST /api/admin/update-elevated` - Update user's elevated status
  - Requires: Bearer token (admin only)
  - Body: `{ userId: string, isElevated: boolean }`
  - Returns: `{ success: boolean, userId: string, is_elevated: boolean }`

### Internal Endpoints (Service Role Only)

- `POST /auth/profiles/ensure` - Ensure a profile exists for a user
  - Requires: `X-Internal-Auth` header with secret
  - Body: `{ email: string, username?: string, full_name?: string, avatar_url?: string }`
  - Returns: `{ ok: boolean }`

### Development Endpoints (Dev Only)

- `POST /seed` - Seed database with sample lessons
  - Development only
  - Returns: Inserted lesson data

- `POST /dev/createUser` - Create a confirmed user with metadata
  - Development only
  - Body: `{ email: string, password: string, username?: string, full_name?: string, interest_level?: string }`
  - Returns: Created user data

- `GET /auth/email-by-username` - Get email by username
  - Development only
  - Query: `?u=username`
  - Returns: `{ email: string }`

- `POST /dev/ensureAdmin` - Create/update admin demo user
  - Development only
  - Body: `{ email?: string, password?: string }`
  - Returns: User data

### Rate Limits

- **Base Limiter:** 300 requests per 15 minutes (all endpoints)
- **Auth Limiter:** 50 requests per 10 minutes (auth/verification endpoints)
- **Strict Limiter:** 20 requests per 5 minutes (admin endpoints)

### CORS Policy

Allowed origins:
- `https://souschefhub.com`
- `https://www.souschefhub.com`
- `https://app.souschefhub.com`
- `https://api.souschefhub.com`
- `http://localhost:8081`
- `http://localhost:19006`
- `http://localhost:3000`

## 🛡️ Security

- Row Level Security (RLS) enabled on all tables
- Environment variables stored in `.env` (gitignored)
- Service role key only in backend, never in frontend
- Anon key safe for frontend due to RLS policies

---
---

## Important Information Regarding Cross-Functionality: 

We added new React Native animation components to enhance visual interactivity and polish across the app. Using both react-native-reanimated and react-native-animatable, the interface now supports smooth transitions, dynamic effects, and responsive feedback on user actions. react-native-reanimated enables high-performance, native-driven keyframe animations and gesture-based motion for screens like the user profile and onboarding flows. react-native-animatable provides simple, declarative animations such as fade-ins, bounces, and slides that improve the feel of smaller UI elements like buttons and modals. Together, these tools replace static transitions with fluid, cross-platform animations that make the experience feel more natural, cohesive, and engaging.


# 🧭 Supabase Schema Migration Guide

This document explains how to safely **create, apply, and share database schema updates** using the Supabase CLI.  
It provides a consistent workflow for all developers on the project to make incremental database changes without overwriting or breaking existing data.

---

## ⚙️ Prerequisites

- **Node.js ≥ 18**
- Access to the Supabase project in the Supabase Dashboard
- Run all commands from the **project root** (not inside subfolders)

---

## 🪜 Step-by-Step Workflow

### **1️⃣ Open the project root**

```bash
cd path/to/your/project
```

---

### **2️⃣ Check Supabase CLI**

No global install required — we’ll use `npx`:

```bash
npx supabase --version
```

If you see a version number (e.g., `supabase 1.195.x`), you’re ready.

---

### **3️⃣ Log into Supabase**

```bash
npx supabase login
```

A browser window will open.  
Log in using the same account that owns your Supabase project.

---

### **4️⃣ Link your local project**

Find your **Project Reference ID** from your Supabase Dashboard URL:  
```
https://app.supabase.com/project/<project-ref>
```

Then run:

```bash
npx supabase link --project-ref <project-ref>
```

This links your local CLI to your hosted database.

---

### **5️⃣ Initialize Supabase locally (first time only)**

If your repo doesn’t already contain a `supabase/` folder, initialize one:

```bash
npx supabase init
```

This creates the structure:

```
supabase/
  config.toml
  migrations/
```

---

### **6️⃣ Create a new migration**

Each schema update should have its own migration file.

```bash
npx supabase migration new <descriptive_name>
```

Example:

```bash
npx supabase migration new add_user_profiles_table
```

A new timestamped file will appear inside:

```
supabase/migrations/
  20251110_add_user_profiles_table.sql
```

---

### **7️⃣ Add your SQL changes**

Open the new `.sql` file and add only the **new** statements for this migration.  
Do **not** paste your entire schema — include just the relevant DDL or policy changes you want to introduce.

Example actions might include:
- Creating or altering a table  
- Adding a new column  
- Creating a function or trigger  
- Adding Row Level Security (RLS) policies  

Keep each migration **small, isolated, and additive**.

---

### **8️⃣ Apply the migration to your hosted database**

Once your SQL changes are saved:

```bash
npx supabase db push
```

This command applies all pending migrations to your linked Supabase project.

You should see output confirming the migration was applied successfully.

---

### **9️⃣ Verify your update**

In your [Supabase Dashboard](https://app.supabase.com):

- Check the **Tables** or **Functions** section to confirm the changes took effect.  
- Optionally run queries in the **SQL Editor** to validate that the new structures behave as expected.

---

### **🔟 Commit and share**

Once verified, commit the migration so everyone on the team stays in sync:

```bash
git add supabase/migrations
git commit -m "Add <brief description of schema change>"
git push
```

Your teammates can then run:

```bash
npx supabase db push
```

to apply the same changes on their local or staging databases.

---

## 🧰 Rollback (Manual Option)

If a migration needs to be reversed, you can manually remove or alter affected objects in the **SQL Editor**.  
For example:
```sql
drop table if exists <table_name>;
drop function if exists <function_name>;
```

Supabase migrations are additive and versioned, so you can also create a new migration file that removes or modifies the previous objects.

---

## 🧩 Best Practices

| Practice | Why it Matters |
|-----------|----------------|
| Run all CLI commands from the repo root | Keeps project paths consistent |
| One migration per logical change | Easier to debug and rollback |
| Never modify past migrations | Maintain reliable version history |
| Keep a separate `schema.sql` snapshot | Useful for bootstrapping new environments |
| Commit all migrations to Git | Ensures teammates stay in sync |
| Avoid including secrets or data | Migrations should define structure, not contents |

---

### ✅ Quick Command Recap

```bash
npx supabase login
npx supabase link --project-ref <project-ref>
npx supabase migration new <name>
# edit new SQL file with your schema updates
npx supabase db push
git add supabase/migrations
git commit -m "Describe schema change"
git push
```

