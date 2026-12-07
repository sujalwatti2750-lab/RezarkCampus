-- Synthetic local-development catalogue data only. No auth users or real records.
-- Supabase loads this file after migrations when a developer runs db reset locally.

insert into public.universities (id, name, slug, status)
values (
  '10000000-0000-4000-8000-000000000001',
  'Rezark Demo University',
  'rezark-demo-university',
  'active'
)
on conflict do nothing;

insert into public.campuses (id, university_id, name, slug, address, status)
values (
  '10000000-0000-4000-8000-000000000002',
  '10000000-0000-4000-8000-000000000001',
  'Main Campus',
  'main-campus',
  'Synthetic local address',
  'active'
)
on conflict do nothing;

insert into public.service_categories (
  id, university_id, name, slug, description, is_active
)
values (
  '10000000-0000-4000-8000-000000000003',
  '10000000-0000-4000-8000-000000000001',
  'Facilities',
  'facilities',
  'Synthetic local-development service category.',
  true
)
on conflict do nothing;

insert into public.services (
  id, university_id, campus_id, service_category_id,
  name, category, description, is_active
)
values (
  '10000000-0000-4000-8000-000000000004',
  '10000000-0000-4000-8000-000000000001',
  '10000000-0000-4000-8000-000000000002',
  '10000000-0000-4000-8000-000000000003',
  'General maintenance',
  'Facilities',
  'Synthetic service used for local development.',
  true
)
on conflict do nothing;
