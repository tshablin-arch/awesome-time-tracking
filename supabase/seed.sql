-- Sample data for local testing. Run AFTER schema.sql and AFTER you have
-- created at least one user via Supabase Auth (Dashboard > Authentication).
-- Then promote that user to admin and add a couple of jobs + cost codes.

-- 1. Promote a user to admin (replace the email):
-- update public.profiles set role = 'admin'
-- where id = (select id from auth.users where email = 'foreman@example.com');

-- 2. Sample jobs.
insert into public.jobs (name, address) values
  ('Maple St. Renovation', '128 Maple St'),
  ('Downtown Office Build', '900 Market Ave');

-- 3. Global cost codes (available on every job).
insert into public.cost_codes (code, description, job_id) values
  ('01-100', 'General Labor', null),
  ('02-200', 'Site Prep / Demo', null),
  ('03-300', 'Concrete / Foundation', null),
  ('06-100', 'Framing / Carpentry', null),
  ('99-000', 'Travel / Drive Time', null);
