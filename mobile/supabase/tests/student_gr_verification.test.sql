begin;
select plan(10);

-- Fixed deterministic UUIDs for isolated test fixtures
-- Universities
insert into public.universities (id, name) values
  ('11111111-1111-1111-1111-111111111111', 'Test University A'),
  ('22222222-2222-2222-2222-222222222222', 'Test University B')
on conflict (id) do nothing;

-- Auth users (required by profiles FK -> auth.users)
insert into auth.users (id, email, aud, role) values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'student-a@test.rezark.local', 'authenticated', 'authenticated'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'student-b@test.rezark.local', 'authenticated', 'authenticated'),
  ('cccccccc-cccc-cccc-cccc-cccccccccccc', 'student-c@test.rezark.local', 'authenticated', 'authenticated')
on conflict (id) do nothing;

-- Profiles (1:1 with auth.users)
insert into public.profiles (id, full_name, role, platform_role) values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Student A', 'student', 'user'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'Student B', 'student', 'user'),
  ('cccccccc-cccc-cccc-cccc-cccccccccccc', 'Student C', 'student', 'user')
on conflict (id) do nothing;

-- Student Registry seed rows
-- Same GR number 'GR-2026-001' exists at BOTH University A and University B
insert into public.student_registry (
  university_id, gr_number, student_name, enrollment_status
) values
  ('11111111-1111-1111-1111-111111111111', 'gr-2026-001', 'Student A', 'active'),
  ('22222222-2222-2222-2222-222222222222', 'GR-2026-001', 'Student C', 'active'),
  ('11111111-1111-1111-1111-111111111111', 'GR-2026-002', 'Inactive Student', 'graduated'),
  ('11111111-1111-1111-1111-111111111111', 'GR-2026-003', 'Suspended Student', 'suspended');

-- 1. Normalization uniqueness constraint within the same university
select throws_ok(
  $$
    insert into public.student_registry (university_id, gr_number, student_name)
    values ('11111111-1111-1111-1111-111111111111', '  gr-2026-001  ', 'Duplicate Name')
  $$,
  '23505',
  null,
  'Duplicate normalized GR number in the same university is rejected'
);

-- 2. Student A claims GR-2026-001 at University A (case/whitespace insensitive)
set local role authenticated;
set local request.jwt.claims = '{"sub":"aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa","role":"authenticated"}';

select is(
  (public.claim_student_gr('11111111-1111-1111-1111-111111111111', '  GR-2026-001  ')->>'status'),
  'verified',
  'Student A successfully verifies GR-2026-001 at University A'
);

-- 3. Membership created and activated for Student A
select ok(
  exists (
    select 1 from public.university_memberships
    where university_id = '11111111-1111-1111-1111-111111111111'
      and user_id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'
      and role = 'student'
      and status = 'active'
  ),
  'Active student membership is created for Student A at University A'
);

-- 4. Student A cannot read the full student_registry directly (RLS isolation)
select is(
  (select count(*)::int from public.student_registry),
  0,
  'Ordinary students cannot query student_registry directly via RLS'
);

-- 5. Student A trying to claim another GR at the same university returns already_verified
select is(
  (public.claim_student_gr('11111111-1111-1111-1111-111111111111', 'GR-2026-999')->>'status'),
  'already_verified',
  'Student A cannot claim a second GR number at the same university'
);

-- 6. Student B trying to claim Student A''s GR at University A is blocked
set local request.jwt.claims = '{"sub":"bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb","role":"authenticated"}';

select is(
  (public.claim_student_gr('11111111-1111-1111-1111-111111111111', 'GR-2026-001')->>'status'),
  'already_claimed',
  'Student B cannot claim a GR number already linked to Student A'
);

-- 7. Student B trying to claim a graduated record is rejected as ineligible
select is(
  (public.claim_student_gr('11111111-1111-1111-1111-111111111111', 'GR-2026-002')->>'status'),
  'ineligible',
  'Graduated enrollment status cannot be auto-verified'
);

-- 8. Student B trying to claim a suspended record is rejected as ineligible
select is(
  (public.claim_student_gr('11111111-1111-1111-1111-111111111111', 'GR-2026-003')->>'status'),
  'ineligible',
  'Suspended enrollment status cannot be auto-verified'
);

-- 9. Student B submitting an unknown GR number queues for manual admin review
select is(
  (public.claim_student_gr('11111111-1111-1111-1111-111111111111', 'GR-UNKNOWN-404')->>'status'),
  'pending_manual_review',
  'Unknown GR number is queued for manual university admin review'
);

-- 10. Cross-university GR reuse: Student C CAN claim GR-2026-001 at University B
set local request.jwt.claims = '{"sub":"cccccccc-cccc-cccc-cccc-cccccccccccc","role":"authenticated"}';

select is(
  (public.claim_student_gr('22222222-2222-2222-2222-222222222222', 'GR-2026-001')->>'status'),
  'verified',
  'Same GR number can be independently verified at a different university'
);

select * from finish();
rollback;