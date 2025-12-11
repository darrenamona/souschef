# Debugging Lesson Completion Issues

## Quick Diagnostic Checklist

### 1. Check if Migration Was Applied

Open Supabase Dashboard → SQL Editor and run:

```sql
-- Check if completed_at column exists
SELECT column_name, data_type
FROM information_schema.columns
WHERE table_name = 'user_progress'
AND column_name = 'completed_at';

-- Check if lesson_ratings table exists
SELECT table_name
FROM information_schema.tables
WHERE table_name = 'lesson_ratings';

-- Check if RPC functions exist
SELECT routine_name
FROM information_schema.routines
WHERE routine_name IN (
  'complete_lesson',
  'rate_lesson',
  'get_user_completed_lessons'
);
```

**Expected Results:**
- `completed_at` column should exist
- `lesson_ratings` table should exist
- All 3 functions should be listed

---

### 2. Check What Lessons Exist in Database

```sql
SELECT id, title, description, created_at
FROM lessons
ORDER BY created_at DESC;
```

**Common Issue:** Lesson titles in the database don't match the frontend lesson titles.

**Frontend expects these titles:**
- Contains "pasta" (for Boiling Pasta / Bolognese Pasta)
- Contains "egg" (for Scrambled Eggs)
- Contains "rice" (for Cooking Rice)
- Contains "bread" or "toast" (for Toasting Bread)

---

### 3. Check Browser Console for Errors

Open browser DevTools (F12) → Console tab

**Look for:**
- "Lesson not found in database: [lesson name]"
- "Error finding lesson: [error details]"
- "Error completing lesson: [error details]"

---

### 4. Test Completion Manually

```sql
-- Insert a test lesson if needed
INSERT INTO lessons (title, description)
VALUES ('Boiling Pasta', 'Learn to boil pasta perfectly')
ON CONFLICT DO NOTHING
RETURNING id;

-- Manually test the complete_lesson function
-- Replace YOUR-USER-ID and LESSON-UUID with actual values
SELECT complete_lesson('LESSON-UUID-HERE'::uuid);

-- Check if it created a record
SELECT * FROM user_progress WHERE user_id = auth.uid();
```

---

### 5. Check Authentication

The completion won't save if the user isn't authenticated.

**In browser console, run:**
```javascript
const { data: { session } } = await window.supabase.auth.getSession();
console.log('User ID:', session?.user?.id);
```

If `session?.user?.id` is `null`, user is not authenticated.

---

## Common Issues & Fixes

### Issue 1: Lesson Title Mismatch

**Problem:** Frontend lesson title doesn't match database title

**Symptom:** Console shows "Lesson not found in database: [title]"

**Fix:**
```sql
-- Check what the frontend is searching for
-- Then add/update the lesson:
UPDATE lessons
SET title = 'Boiling Pasta'
WHERE title ILIKE '%boil%';

-- Or insert if missing:
INSERT INTO lessons (title, description)
VALUES
  ('Boiling Pasta', 'Master perfectly al dente pasta'),
  ('Scrambled Eggs', 'Creamy, fluffy eggs every time'),
  ('Cooking Rice', 'Perfect, fluffy rice on the stove'),
  ('Toasting Bread', 'Golden, crispy toast'),
  ('Bolognese Pasta', 'Rich Italian meat sauce')
ON CONFLICT DO NOTHING;
```

---

### Issue 2: RPC Function Not Found

**Problem:** Migration didn't apply

**Symptom:** Console shows "function complete_lesson does not exist"

**Fix:**
```bash
# From project root
npx supabase db push
```

---

### Issue 3: RLS Policy Blocking Insert

**Problem:** Row Level Security blocking completion save

**Symptom:** Error: "new row violates row-level security policy"

**Fix:** Check user_progress RLS policies:
```sql
-- Should see a policy allowing insert for own user_id
SELECT schemaname, tablename, policyname, permissive, roles, cmd, qual
FROM pg_policies
WHERE tablename = 'user_progress';
```

---

### Issue 4: Rating Value Out of Range

**Problem:** Rating is being sent as 1-10 instead of 1-5

**Symptom:** Console shows "rating must be between 1 and 5"

**Current code issue:**
```typescript
p_rating: Math.round(currentRating * 2) // ❌ Wrong: converts 5 stars to 10
```

**Should be:**
```typescript
p_rating: Math.round(currentRating) // ✅ Correct: keeps 1-5 range
```

---

## Step-by-Step Testing

### Test 1: Check Network Request

1. Open lesson and complete it
2. Click "Collect" button
3. Open DevTools → Network tab
4. Look for request to `/rest/v1/rpc/complete_lesson`
5. Check response - should be `{"success":true}`

### Test 2: Verify Database Write

After clicking "Collect":
```sql
SELECT
  up.user_id,
  up.lesson_id,
  up.completed,
  up.completed_at,
  up.xp,
  l.title as lesson_title
FROM user_progress up
JOIN lessons l ON l.id = up.lesson_id
WHERE up.user_id = auth.uid()
ORDER BY up.completed_at DESC NULLS LAST;
```

Should show the completed lesson with a `completed_at` timestamp.

### Test 3: Check Profile Query

```sql
-- This is what the Profile screen calls
SELECT * FROM get_user_completed_lessons();
```

Should return the completed lesson.

---

## Quick Fix for Most Common Issue

The most likely issue is **lesson title mismatch**. Run this to seed the expected lessons:

```sql
-- Clear any test data first (optional)
-- DELETE FROM user_progress WHERE user_id = auth.uid();

-- Ensure lessons exist with correct titles
INSERT INTO lessons (title, description)
VALUES
  ('Boiling Pasta', 'Learn how to boil water!'),
  ('Scrambled Eggs', 'Creamy, fluffy eggs every time'),
  ('Cooking Rice', 'Perfect, fluffy rice on the stove'),
  ('Toasting Bread', 'Golden, crispy toast consistently'),
  ('Bolognese Pasta', 'Rich, hearty Italian meat sauce')
ON CONFLICT DO NOTHING;

-- Check what was inserted
SELECT id, title FROM lessons;
```

Then try completing a lesson again.
