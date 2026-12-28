begin;
select plan(10);

-- Fixed deterministic UUIDs for isolated test fixtures
insert into public.universities (id, name, slug) values
  ('11111111-1111-1111-1111-111111111111', 'Test University A', 'test-univ-a')
on conflict (id) do nothing;

insert into auth.users (id, email, aud, role) values
  ('dddddddd-dddd-dddd-dddd-dddddddddddd', 'pro-a@test.rezark.local', 'authenticated', 'authenticated'),
  ('eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee', 'pro-b@test.rezark.local', 'authenticated', 'authenticated'),
  ('ffffffff-ffff-ffff-ffff-ffffffffffff', 'admin-a@test.rezark.local', 'authenticated', 'authenticated')
on conflict (id) do nothing;

insert into public.profiles (id, full_name, role, platform_role) values
  ('dddddddd-dddd-dddd-dddd-dddddddddddd', 'Pro A', 'professional', 'user'),
  ('eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee', 'Pro B', 'professional', 'user'),
  ('ffffffff-ffff-ffff-ffff-ffffffffffff', 'Admin A', 'admin', 'user')
on conflict (id) do nothing;

insert into public.university_memberships (university_id, user_id, role, status) values
  ('11111111-1111-1111-1111-111111111111', 'ffffffff-ffff-ffff-ffff-ffffffffffff', 'admin', 'active')
on conflict (university_id, user_id, role) do nothing;

-- Switch to Professional A
set local role authenticated;
set local request.jwt.claims = '{"sub":"dddddddd-dddd-dddd-dddd-dddddddddddd","role":"authenticated"}';

-- 1. Cannot insert a professional profile directly as 'verified'
select throws_ok(
  $$
    insert into public.professional_profiles (
      user_id, profession, category, verification_status
    ) values (
      'dddddddd-dddd-dddd-dddd-dddddddddddd', 'Electrician', 'electrician', 'verified'
    )
  $$,
  '42501',
  null,
  'Professional cannot self-insert profile with verification_status = verified'
);

-- 2. Can insert own professional profile as 'pending'
select lives_ok(
  $$
    insert into public.professional_profiles (
      id, user_id, profession, category, experience_years, verification_status
    ) values (
      '99999999-9999-9999-9999-999999999991',
      'dddddddd-dddd-dddd-dddd-dddddddddddd',
      'Electrician',
      'electrician',
      5,
      'pending'
    )
  $$,
  'Professional can create own profile in pending status'
);

-- 3. Cannot self-update profile verification_status to 'verified'
select throws_ok(
  $$
    update public.professional_profiles
    set verification_status = 'verified'
    where user_id = 'dddddddd-dddd-dddd-dddd-dddddddddddd'
  $$,
  '42501',
  null,
  'Professional cannot self-approve profile via UPDATE'
);

-- 4. Cannot submit a credential already marked 'verified'
select throws_ok(
  $$
    insert into public.professional_credentials (
      professional_id, credential_type, registration_number, verification_status
    ) values (
      '99999999-9999-9999-9999-999999999991', 'licence', 'EL-2026-01', 'verified'
    )
  $$,
  '42501',
  null,
  'Professional cannot self-insert verified credential'
);

-- 5. Can submit a pending credential without a registration number (optional)
select lives_ok(
  $$
    insert into public.professional_credentials (
      professional_id, credential_type, issuing_authority, verification_status
    ) values (
      '99999999-9999-9999-9999-999999999991', 'experience_letter', 'Local Contractor', 'pending'
    )
  $$,
  'Professional can submit pending credential without licence/registration number'
);

-- 6. Cannot submit a verification application directly as 'verified'
select throws_ok(
  $$
    insert into public.professional_verifications (
      professional_id, user_id, university_id, status
    ) values (
      '99999999-9999-9999-9999-999999999991',
      'dddddddd-dddd-dddd-dddd-dddddddddddd',
      '11111111-1111-1111-1111-111111111111',
      'verified'
    )
  $$,
  '42501',
  null,
  'Professional cannot self-insert verification application as verified'
);

-- 7. Can submit a pending verification application
select lives_ok(
  $$
    insert into public.professional_verifications (
      id, professional_id, user_id, university_id, status
    ) values (
      '88888888-8888-8888-8888-888888888881',
      '99999999-9999-9999-9999-999999999991',
      'dddddddd-dddd-dddd-dddd-dddddddddddd',
      '11111111-1111-1111-1111-111111111111',
      'pending'
    )
  $$,
  'Professional can submit pending verification application'
);

-- 8. Switch to Professional B: cannot see Pro A's profile (RLS isolation)
set local request.jwt.claims = '{"sub":"eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee","role":"authenticated"}';

select is(
  (select count(*)::int from public.professional_profiles where user_id = 'dddddddd-dddd-dddd-dddd-dddddddddddd'),
  0,
  'Another professional cannot view Pro A profile via RLS'
);

-- 9. Switch to University Admin A: CAN verify Pro A's application
set local request.jwt.claims = '{"sub":"ffffffff-ffff-ffff-ffff-ffffffffffff","role":"authenticated"}';

select lives_ok(
  $$
    update public.professional_verifications
    set status = 'verified',
        reviewed_by = 'ffffffff-ffff-ffff-ffff-ffffffffffff',
        reviewed_at = now()
    where id = '88888888-8888-8888-8888-888888888881'
  $$,
  'Authorized university admin can approve a scoped professional verification'
);

-- 10. Confirm status updated to verified
select is(
  (select status from public.professional_verifications where id = '88888888-8888-8888-8888-888888888881'),
  'verified',
  'Professional verification status is now verified'
);

select * from finish();
rollback;