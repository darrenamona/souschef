-- Reset + seed lessons for SousChef
truncate table lessons restart identity cascade;

insert into lessons (title, description)
values
  ('Boiling Basics', 'Learn how to boil water!'),
  ('Knife Skills', 'Learn to chop safely and efficiently'),
  ('Baking 101', 'Basics of baking bread and cookies'),
  ('Sautéing Made Simple', 'How to sauté vegetables to perfection'),
  ('Seasoning Secrets', 'Balance flavors like a pro');
