# 🚀 Final Setup Steps - Lesson Tracking

## Issue Found
The lesson title in your app includes an emoji: `🥚 Scrambled Eggs`
But your database doesn't have any lessons yet!

---

## ✅ Step 1: Add Lessons to Database

**Open Supabase Dashboard → SQL Editor**

Run this SQL:

```sql
-- Add the lessons (WITHOUT emojis in titles)
INSERT INTO lessons (title, description)
VALUES
  ('Scrambled Eggs', 'Creamy, fluffy eggs every time'),
  ('Bolognese Pasta', 'Rich, hearty Italian meat sauce'),
  ('Cooking Rice', 'Perfect, fluffy rice on the stove'),
  ('Toasting Bread', 'Golden, crispy toast consistently'),
  ('Boiling Pasta', 'Master perfectly al dente pasta')
ON CONFLICT DO NOTHING;

-- Verify they were added
SELECT id, title, description FROM lessons ORDER BY created_at DESC;
```

**Why this works:**
- The app searches for `Scrambled Eggs` inside the title `🥚 Scrambled Eggs`
- The database query uses `ILIKE '%Scrambled Eggs%'` which will match
- No emojis needed in database - they're UI-only

---

## ✅ Step 2: Apply the Migration

**From your project root:**

```bash
npx supabase db push
```

This creates:
- `lesson_ratings` table
- `completed_at` column in `user_progress`
- All RPC functions (`complete_lesson`, `rate_lesson`, etc.)

---

## ✅ Step 3: Test It!

1. **Complete a lesson** (e.g., Scrambled Eggs)
2. **Click "Collect"** on the badge modal
3. **Watch the console** - you should see:
   ```
   🎯 [COLLECT] Starting lesson completion for: 🥚 Scrambled Eggs
   🔍 [COLLECT] Searching for lesson with title: 🥚 Scrambled Eggs
   📊 [COLLECT] Lesson query result: { lessonData: { id: '...', title: 'Scrambled Eggs' }, ... }
   ✅ [COLLECT] Found lesson ID: ...
   💾 [COLLECT] Calling complete_lesson RPC...
   ✅ [COLLECT] Lesson marked as completed!
   🎉 [COLLECT] Completion successful!
   ```

4. **Go to Profile** - You should see the Scrambled Eggs badge with the **actual badge image** (not just emoji)!

5. **Go to Dashboard** - The Scrambled Eggs lesson should show "Replay Lesson" with a green button

---

## 🎨 Badge Images Now Working!

The Profile screen now displays **actual badge images** instead of emojis:
- ✅ `ScrambledEggsLessonPlan.png`
- ✅ `BolognesePastaLessonPlan.png`
- ✅ `PreparingRiceLessonPlan.png`
- ✅ `ToastingBreadLessonPlan.png`

---

## 🔍 Verify in Database

After completing a lesson, run this in SQL Editor:

```sql
-- Check completion was saved
SELECT
  up.user_id,
  up.lesson_id,
  up.completed,
  up.completed_at,
  up.xp,
  l.title
FROM user_progress up
JOIN lessons l ON l.id = up.lesson_id
WHERE up.user_id = auth.uid()
ORDER BY up.completed_at DESC;

-- Check rating was saved (if you rated it)
SELECT
  lr.lesson_id,
  lr.rating,
  lr.rated_at,
  l.title
FROM lesson_ratings lr
JOIN lessons l ON l.id = lr.lesson_id
WHERE lr.user_id = auth.uid();
```

---

## 🎯 What Changed

### LessonPlayer.tsx
- ✅ Added detailed console logging
- ✅ Fixed rating value (was 1-10, now 1-5)
- ✅ Persists completion to database via `complete_lesson()` RPC
- ✅ Persists rating to database via `rate_lesson()` RPC

### ProfileScreen.tsx
- ✅ Fetches completed lessons on load
- ✅ Displays actual badge images (PNG files)
- ✅ Shows "Meals Made" count from database
- ✅ Fallback to emoji if badge image not found

### DashboardScreen.tsx
- ✅ Fetches completed lessons on load
- ✅ Shows "Replay Lesson" (green button) for completed lessons
- ✅ Shows "Start Lesson" (red button) for new lessons

---

## 🐛 If It Still Doesn't Work

1. **Check console** for errors (F12 → Console)
2. **Verify lessons exist** in database:
   ```sql
   SELECT * FROM lessons;
   ```
3. **Verify migration applied**:
   ```sql
   SELECT routine_name FROM information_schema.routines
   WHERE routine_name LIKE '%lesson%';
   ```
   Should show: `complete_lesson`, `rate_lesson`, etc.

4. **Check if user is authenticated**:
   ```javascript
   const { data } = await window.supabase.auth.getSession();
   console.log('User:', data.session?.user);
   ```

---

## 🎉 That's It!

Once you run the SQL to add lessons and apply the migration, everything should work perfectly!

The logging will help you debug any issues. Just check the browser console after clicking "Collect".
