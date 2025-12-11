-- Setup Lessons in Database
-- Run this in Supabase Dashboard → SQL Editor

-- First, check what lessons currently exist
SELECT id, title FROM lessons;

-- Add the lessons that match your frontend
-- Note: Titles WITHOUT emojis to match the search pattern
INSERT INTO lessons (title, description)
VALUES
  ('Scrambled Eggs', 'Creamy, fluffy eggs every time'),
  ('Boiling Pasta', 'Master perfectly al dente pasta'),
  ('Bolognese Pasta', 'Rich, hearty Italian meat sauce'),
  ('Cooking Rice', 'Perfect, fluffy rice on the stove'),
  ('Toasting Bread', 'Golden, crispy toast consistently')
ON CONFLICT DO NOTHING;

-- Verify they were added
SELECT id, title, description FROM lessons ORDER BY created_at DESC;

-- Test: Simulate the search the app does
-- This should return a result now
SELECT id, title
FROM lessons
WHERE title ILIKE '%Scrambled Eggs%'
LIMIT 1;
