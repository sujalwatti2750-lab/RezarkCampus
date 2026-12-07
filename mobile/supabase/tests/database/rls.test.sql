-- pgTAP authorization tests using synthetic local-only identities and rows.
begin;
select plan(42);

insert into auth.users (
  id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data
)
values
  ('20000000-0000-4000-8000-000000000001', 'authenticated', 'authenticated', 'student-a@example.test', 'not-a-real-password', now(), '{"provider":"email","providers":["email"]}', '{"full_name":"Synthetic Student A","role":"founder","platform_role":"founder"}'),
  ('20000000-0000-4000-8000-000000000002', 'authenticated', 'authenticated', 'student-a2@example.test', 'not-a-real-password', now(), '{"provider":"email","providers":["email"]}', '{"full_name":"Synthetic Student A2"}'),
  ('20000000-0000-4000-8000-000000000003', 'authenticated', 'authenticated', 'student-b@example.test', 'not-a-real-password', now(), '{"provider":"email","providers":["email"]}', '{"full_name":"Synthetic Student B"}'),
  ('20000000-0000-4000-8000-000000000004', 'authenticated', 'authenticated', 'professional-a@example.test', 'not-a-real-password', now(), '{"provider":"email","providers":["email"]}', '{"full_name":"Synthetic Professional A"}'),
  ('20000000-0000-4000-8000-000000000005', 'authenticated', 'authenticated', 'operator-a@example.test', 'not-a-real-password', now(), '{"provider":"email","providers":["email"]}', '{"full_name":"Synthetic Operator A"}'),
  ('20000000-0000-4000-8000-000000000006', 'authenticated', 'authenticated', 'platform-admin@example.test', 'not-a-real-password', now(), '{"provider":"email","providers":["email"]}', '{"full_name":"Synthetic Platform Administrator"}'),
  ('20000000-0000-4000-8000-000000000007', 'authenticated', 'authenticated', 'campus-operator-a@example.test', 'not-a-real-password', now(), '{"provider":"email","providers":["email"]}', '{"full_name":"Synthetic Campus Operator A"}'),
  ('20000000-0000-4000-8000-000000000008', 'authenticated', 'authenticated', 'campus-student-a@example.test', 'not-a-real-password', now(), '{"provider":"email","providers":["email"]}', '{"full_name":"Synthetic Campus Student A"}'),
  ('20000000-0000-4000-8000-000000000009', 'authenticated', 'authenticated', 'university-operator-a@example.test', 'not-a-real-password', now(), '{"provider":"email","providers":["email"]}', '{"full_name":"Synthetic University-wide Operator A"}'),
  ('20000000-0000-4000-8000-000000000010', 'authenticated', 'authenticated', 'unaffiliated-user@example.test', 'not-a-real-password', now(), '{"provider":"email","providers":["email"]}', '{"full_name":"Synthetic Unaffiliated User"}');

update public.profiles set platform_role = 'platform_admin'
where id = '20000000-0000-4000-8000-000000000006';

insert into public.universities (id, name, slug)
values
  ('30000000-0000-4000-8000-000000000001', 'Synthetic University A', 'synthetic-university-a'),
  ('30000000-0000-4000-8000-000000000002', 'Synthetic University B', 'synthetic-university-b');

insert into public.campuses (id, university_id, name, slug)
values
  ('31000000-0000-4000-8000-000000000001', '30000000-0000-4000-8000-000000000001', 'Synthetic Campus A1', 'synthetic-campus-a1'),
  ('31000000-0000-4000-8000-000000000002', '30000000-0000-4000-8000-000000000001', 'Synthetic Campus A2', 'synthetic-campus-a2');

insert into public.university_memberships (
  id, university_id, user_id, role, status, is_default
)
values
  ('40000000-0000-4000-8000-000000000001', '30000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000001', 'student', 'active', true),
  ('40000000-0000-4000-8000-000000000002', '30000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000002', 'student', 'active', true),
  ('40000000-0000-4000-8000-000000000003', '30000000-0000-4000-8000-000000000002', '20000000-0000-4000-8000-000000000003', 'student', 'active', true),
  ('40000000-0000-4000-8000-000000000004', '30000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000004', 'professional', 'active', false),
  ('40000000-0000-4000-8000-000000000005', '30000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000005', 'university_operator', 'active', false),
  ('40000000-0000-4000-8000-000000000006', '30000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000007', 'university_operator', 'active', false),
  ('40000000-0000-4000-8000-000000000007', '30000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000008', 'student', 'active', true),
  ('40000000-0000-4000-8000-000000000008', '30000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000009', 'university_operator', 'active', false),
  ('40000000-0000-4000-8000-000000000009', '30000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000005', 'staff', 'active', false);

update public.university_memberships
set campus_id = '31000000-0000-4000-8000-000000000001'
where id in (
  '40000000-0000-4000-8000-000000000006',
  '40000000-0000-4000-8000-000000000007'
);

insert into public.platform_university_access (
  id, platform_user_id, university_id, access_level
)
values (
  '90000000-0000-4000-8000-000000000001',
  '20000000-0000-4000-8000-000000000006',
  '30000000-0000-4000-8000-000000000001',
  'manage'
);

insert into public.service_categories (id, university_id, name, slug)
values (
  '51000000-0000-4000-8000-000000000001',
  '30000000-0000-4000-8000-000000000001',
  'Synthetic Facilities',
  'synthetic-facilities'
);

insert into public.services (id, university_id, campus_id, name, category, description)
values
  ('50000000-0000-4000-8000-000000000001', '30000000-0000-4000-8000-000000000001', null, 'Synthetic Service A', 'Facilities', 'Synthetic service A.'),
  ('50000000-0000-4000-8000-000000000002', '30000000-0000-4000-8000-000000000002', null, 'Synthetic Service B', 'Facilities', 'Synthetic service B.'),
  ('50000000-0000-4000-8000-000000000003', '30000000-0000-4000-8000-000000000001', '31000000-0000-4000-8000-000000000001', 'Synthetic Campus A1 Service', 'Facilities', 'Campus A1 service.'),
  ('50000000-0000-4000-8000-000000000004', '30000000-0000-4000-8000-000000000001', '31000000-0000-4000-8000-000000000002', 'Synthetic Campus A2 Service', 'Facilities', 'Campus A2 service.'),
  ('50000000-0000-4000-8000-000000000005', '30000000-0000-4000-8000-000000000001', null, 'Synthetic University-wide Service', 'Facilities', 'University-wide service.');

select set_config('request.jwt.claim.sub', '20000000-0000-4000-8000-000000000001', true);
insert into public.service_requests (
  id, university_id, student_id, service_id, title, description, building, status
)
values
  ('60000000-0000-4000-8000-000000000001', '30000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000001', '50000000-0000-4000-8000-000000000001', 'Own request', 'Synthetic request owned by student A.', 'North Hall', 'submitted'),
  ('60000000-0000-4000-8000-000000000003', '30000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000001', '50000000-0000-4000-8000-000000000001', 'Assigned request', 'Synthetic request assigned to professional A.', 'East Hall', 'assigned');
select set_config('request.jwt.claim.sub', '20000000-0000-4000-8000-000000000002', true);
insert into public.service_requests (
  id, university_id, student_id, service_id, title, description, building, status
)
values (
  '60000000-0000-4000-8000-000000000002', '30000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000002', '50000000-0000-4000-8000-000000000001', 'Other student request', 'Synthetic request owned by student A2.', 'South Hall', 'submitted'
);
select set_config('request.jwt.claim.sub', '20000000-0000-4000-8000-000000000003', true);
insert into public.service_requests (
  id, university_id, student_id, service_id, title, description, building, status
)
values (
  '60000000-0000-4000-8000-000000000004', '30000000-0000-4000-8000-000000000002', '20000000-0000-4000-8000-000000000003', '50000000-0000-4000-8000-000000000002', 'Other university request', 'Synthetic cross-university request.', 'West Hall', 'submitted'
);
select set_config('request.jwt.claim.sub', '', true);

insert into public.request_assignments (
  id, university_id, request_id, professional_membership_id
)
values (
  '70000000-0000-4000-8000-000000000001',
  '30000000-0000-4000-8000-000000000001',
  '60000000-0000-4000-8000-000000000003',
  '40000000-0000-4000-8000-000000000004'
);

insert into public.request_attachments (
  university_id, request_id, uploaded_by, attachment_type,
  storage_path, mime_type, file_size_bytes
)
values (
  '30000000-0000-4000-8000-000000000001',
  '60000000-0000-4000-8000-000000000001',
  '20000000-0000-4000-8000-000000000001',
  'issue',
  '30000000-0000-4000-8000-000000000001/60000000-0000-4000-8000-000000000001/20000000-0000-4000-8000-000000000001/issue-test.jpg',
  'image/jpeg', 1024
);
insert into storage.objects (bucket_id, name, metadata)
values (
  'request-evidence',
  '30000000-0000-4000-8000-000000000001/60000000-0000-4000-8000-000000000001/20000000-0000-4000-8000-000000000001/issue-test.jpg',
  '{"mimetype":"image/jpeg","size":1024}'::jsonb
);

select set_config('request.jwt.claim.sub', '20000000-0000-4000-8000-000000000001', true);
insert into public.food_reviews (
  id, university_id, user_id, food_name, hostel_name, meal_type,
  photo_path, rating, review_text, status
)
values (
  '80000000-0000-4000-8000-000000000001',
  '30000000-0000-4000-8000-000000000001',
  '20000000-0000-4000-8000-000000000001',
  'Synthetic meal A', 'Synthetic Hostel A', 'lunch',
  '30000000-0000-4000-8000-000000000001/20000000-0000-4000-8000-000000000001/80000000-0000-4000-8000-000000000001.jpg',
  4, 'Synthetic local review A.', 'published'
);
insert into public.food_review_private (review_id, user_id, room_number)
values (
  '80000000-0000-4000-8000-000000000001',
  '20000000-0000-4000-8000-000000000001',
  'Synthetic room 101'
);
select set_config('request.jwt.claim.sub', '', true);

select is((select role from public.profiles where id = '20000000-0000-4000-8000-000000000001'), 'student', 'registration ignores client-supplied role metadata');
select is((select platform_role from public.profiles where id = '20000000-0000-4000-8000-000000000001'), 'user', 'registration ignores client-supplied platform role metadata');

select ok(
  not has_table_privilege('anon', 'public.service_requests', 'select'),
  'unauthenticated role has no request table grant'
);

set local role authenticated;
select set_config('request.jwt.claim.sub', '20000000-0000-4000-8000-000000000001', true);
select is((select count(*) from public.service_requests), 2::bigint, 'student sees only their own requests');
select is((select count(*) from public.service_requests where id = '60000000-0000-4000-8000-000000000002'), 0::bigint, 'student cannot see another student request in same university');
select is((select count(*) from public.service_requests where id = '60000000-0000-4000-8000-000000000004'), 0::bigint, 'student cannot see another university request');
select is((select count(*) from public.universities), 1::bigint, 'student sees only their member university');
select throws_ok(
  $$insert into public.university_memberships (university_id, user_id, role, status) values ('30000000-0000-4000-8000-000000000002', '20000000-0000-4000-8000-000000000001', 'admin', 'active')$$,
  '42501', null, 'student cannot insert or grant membership'
);
select throws_ok(
  $$update public.profiles set role = 'admin' where id = auth.uid()$$,
  '42501', null, 'student cannot update trusted profile role'
);
select is((select count(*) from public.food_review_private), 1::bigint, 'food room details are visible to owner');
select is((select count(*) from storage.objects where bucket_id = 'request-evidence'), 1::bigint, 'request owner can read their private evidence object');
select set_config('request.jwt.claim.sub', '20000000-0000-4000-8000-000000000002', true);
select is((select count(*) from public.food_review_private), 0::bigint, 'food room details are hidden from another same-university student');
select is((select count(*) from storage.objects where bucket_id = 'request-evidence'), 0::bigint, 'another student cannot read private request evidence');
reset role;

set local role authenticated;
select set_config('request.jwt.claim.sub', '20000000-0000-4000-8000-000000000004', true);
select is((select count(*) from public.service_requests), 1::bigint, 'professional sees only the assigned request');
select is((select count(*) from public.service_requests where id = '60000000-0000-4000-8000-000000000001'), 0::bigint, 'professional cannot see an unassigned request');
reset role;

set local role authenticated;
select set_config('request.jwt.claim.sub', '20000000-0000-4000-8000-000000000005', true);
select is((select count(*) from public.service_requests), 3::bigint, 'university operator sees requests in authorized university');
select is((select count(*) from public.service_requests where id = '60000000-0000-4000-8000-000000000004'), 0::bigint, 'university operator cannot see another university request');
select is((with changed as (
  update public.services set description = 'Updated by authorized synthetic operator'
  where id = '50000000-0000-4000-8000-000000000001' returning id
) select count(*) from changed), 1::bigint, 'operator can update service in authorized university');
select is((with changed as (
  update public.services set description = 'Unauthorized synthetic update'
  where id = '50000000-0000-4000-8000-000000000002' returning id
) select count(*) from changed), 0::bigint, 'operator cannot update another university service');
reset role;

set local role authenticated;
select set_config('request.jwt.claim.sub', '20000000-0000-4000-8000-000000000006', true);
select is((select count(*) from public.universities), 1::bigint, 'platform administrator sees only the explicitly authorized university');
select is((select count(*) from public.universities where id = '30000000-0000-4000-8000-000000000002'), 0::bigint, 'platform administrator cannot see an ungranted university');
select is((select count(*) from public.service_requests), 3::bigint, 'platform administrator can access authorized university requests');
reset role;

set local role authenticated;
select set_config('request.jwt.claim.sub', '20000000-0000-4000-8000-000000000007', true);
select throws_ok(
  $$select public.manage_university_membership(
    '30000000-0000-4000-8000-000000000001',
    '20000000-0000-4000-8000-000000000010',
    'student', 'active', null
  )$$,
  '42501', null,
  'campus operator cannot manage a university-wide membership'
);
select throws_ok(
  $$select public.manage_university_membership(
    '30000000-0000-4000-8000-000000000001',
    '20000000-0000-4000-8000-000000000005',
    'staff', 'revoked', '31000000-0000-4000-8000-000000000001'
  )$$,
  '42501', null,
  'campus operator cannot move or modify an existing university-wide membership'
);
select is((with changed as (
  update public.service_categories
  set description = 'Unauthorized campus-wide category change'
  where id = '51000000-0000-4000-8000-000000000001'
  returning id
) select count(*) from changed), 0::bigint,
  'campus operator cannot manage a university-wide category');
select throws_ok(
  $$select public.manage_university_membership(
    '30000000-0000-4000-8000-000000000001',
    '20000000-0000-4000-8000-000000000010',
    'university_operator', 'active', '31000000-0000-4000-8000-000000000001'
  )$$,
  '42501', null,
  'campus operator cannot create another university operator'
);
select throws_ok(
  $$select public.manage_university_membership(
    '30000000-0000-4000-8000-000000000001',
    '20000000-0000-4000-8000-000000000008',
    'university_operator', 'active', '31000000-0000-4000-8000-000000000001'
  )$$,
  '42501', null,
  'campus operator cannot promote a campus student to university operator'
);
reset role;

set local role authenticated;
select set_config('request.jwt.claim.sub', '20000000-0000-4000-8000-000000000009', true);
select lives_ok(
  $$select public.manage_university_membership(
    '30000000-0000-4000-8000-000000000001',
    '20000000-0000-4000-8000-000000000010',
    'staff', 'active', null
  )$$,
  'university-wide operator can manage a university-wide membership'
);
select is((with changed as (
  update public.service_categories
  set description = 'Updated by university-wide operator'
  where id = '51000000-0000-4000-8000-000000000001'
  returning id
) select count(*) from changed), 1::bigint,
  'university-wide operator can manage a university-wide category');
reset role;

set local role authenticated;
select set_config('request.jwt.claim.sub', '20000000-0000-4000-8000-000000000008', true);
select is((select count(*) from public.universities
  where id = '30000000-0000-4000-8000-000000000001'), 1::bigint,
  'campus student retains intended university-wide university read access');
select is((select count(*) from public.service_categories
  where id = '51000000-0000-4000-8000-000000000001'), 1::bigint,
  'campus student retains intended active category read access');
select is((select count(*) from public.services
  where id = '50000000-0000-4000-8000-000000000005'), 1::bigint,
  'campus student retains intended university-wide service read access');
select throws_ok(
  $$insert into public.service_requests (
    university_id, campus_id, student_id, service_id, title, description, building, status
  ) values (
    '30000000-0000-4000-8000-000000000001',
    '31000000-0000-4000-8000-000000000002',
    '20000000-0000-4000-8000-000000000008',
    '50000000-0000-4000-8000-000000000004',
    'Spoofed campus request', 'Campus spoof must be rejected.', 'A2 Hall', 'submitted'
  )$$,
  '42501', null,
  'campus student cannot submit a request for another campus'
);
select throws_ok(
  $$insert into public.service_requests (
    university_id, campus_id, student_id, service_id, title, description, building, status
  ) values (
    '30000000-0000-4000-8000-000000000001',
    '31000000-0000-4000-8000-000000000001',
    '20000000-0000-4000-8000-000000000008',
    '50000000-0000-4000-8000-000000000004',
    'Mismatched service request', 'Campus service mismatch must be rejected.', 'A1 Hall', 'submitted'
  )$$,
  '42501', null,
  'campus student cannot combine a request campus with another campus service'
);
select is((with created as (
  insert into public.service_requests (
    university_id, student_id, service_id, title, description, building, status
  ) values (
    '30000000-0000-4000-8000-000000000001',
    '20000000-0000-4000-8000-000000000008',
    '50000000-0000-4000-8000-000000000003',
    'Same campus request', 'Campus is derived from the active membership.', 'A1 Hall', 'submitted'
  ) returning campus_id
) select campus_id::text from created),
  '31000000-0000-4000-8000-000000000001',
  'campus student creates a valid same-campus request without sending campus_id'
);
select is((with created as (
  insert into public.service_requests (
    university_id, student_id, service_id, title, description, building, status
  ) values (
    '30000000-0000-4000-8000-000000000001',
    '20000000-0000-4000-8000-000000000008',
    '50000000-0000-4000-8000-000000000005',
    'University-wide service request', 'Tenant-wide service remains available.', 'A1 Hall', 'submitted'
  ) returning campus_id
) select campus_id::text from created),
  '31000000-0000-4000-8000-000000000001',
  'campus student can request a university-wide service at their campus'
);
reset role;

update public.campuses
set status = 'inactive'
where id = '31000000-0000-4000-8000-000000000001';
set local role authenticated;
select set_config('request.jwt.claim.sub', '20000000-0000-4000-8000-000000000008', true);
select throws_ok(
  $$insert into public.service_requests (
    university_id, student_id, service_id, title, description, building, status
  ) values (
    '30000000-0000-4000-8000-000000000001',
    '20000000-0000-4000-8000-000000000008',
    '50000000-0000-4000-8000-000000000003',
    'Inactive campus request', 'Inactive campus must be rejected.', 'A1 Hall', 'submitted'
  )$$,
  '42501', null,
  'request creation rejects an inactive campus'
);
reset role;
update public.campuses
set status = 'active'
where id = '31000000-0000-4000-8000-000000000001';

update public.services
set is_active = false
where id = '50000000-0000-4000-8000-000000000003';
set local role authenticated;
select set_config('request.jwt.claim.sub', '20000000-0000-4000-8000-000000000008', true);
select throws_ok(
  $$insert into public.service_requests (
    university_id, student_id, service_id, title, description, building, status
  ) values (
    '30000000-0000-4000-8000-000000000001',
    '20000000-0000-4000-8000-000000000008',
    '50000000-0000-4000-8000-000000000003',
    'Inactive service request', 'Inactive service must be rejected.', 'A1 Hall', 'submitted'
  )$$,
  '42501', null,
  'request creation rejects an inactive service'
);
reset role;
update public.services
set is_active = true
where id = '50000000-0000-4000-8000-000000000003';

update public.university_memberships
set status = 'suspended', is_default = false
where id = '40000000-0000-4000-8000-000000000007';
set local role authenticated;
select set_config('request.jwt.claim.sub', '20000000-0000-4000-8000-000000000008', true);
select throws_ok(
  $$insert into public.service_requests (
    university_id, student_id, service_id, title, description, building, status
  ) values (
    '30000000-0000-4000-8000-000000000001',
    '20000000-0000-4000-8000-000000000008',
    '50000000-0000-4000-8000-000000000003',
    'Inactive membership request', 'Inactive membership must be rejected.', 'A1 Hall', 'submitted'
  )$$,
  '42501', null,
  'request creation rejects an inactive student membership'
);
reset role;
update public.university_memberships
set status = 'active', is_default = true
where id = '40000000-0000-4000-8000-000000000007';

update public.universities
set status = 'suspended'
where id = '30000000-0000-4000-8000-000000000001';
set local role authenticated;
select set_config('request.jwt.claim.sub', '20000000-0000-4000-8000-000000000008', true);
select throws_ok(
  $$insert into public.service_requests (
    university_id, student_id, service_id, title, description, building, status
  ) values (
    '30000000-0000-4000-8000-000000000001',
    '20000000-0000-4000-8000-000000000008',
    '50000000-0000-4000-8000-000000000003',
    'Inactive university request', 'Inactive university must be rejected.', 'A1 Hall', 'submitted'
  )$$,
  '42501', null,
  'request creation rejects an inactive university'
);
reset role;
update public.universities
set status = 'active'
where id = '30000000-0000-4000-8000-000000000001';

set local role authenticated;
select set_config('request.jwt.claim.sub', '20000000-0000-4000-8000-000000000001', true);
select ok((with created as (
  insert into public.service_requests (
    university_id, student_id, service_id, title, description, building, status
  ) values (
    '30000000-0000-4000-8000-000000000001',
    '20000000-0000-4000-8000-000000000001',
    '50000000-0000-4000-8000-000000000005',
    'Global service request', 'University-wide member uses a global service.', 'Main Hall', 'submitted'
  ) returning campus_id
) select campus_id is null from created),
  'university-wide member retains university-wide service request behavior'
);
select is((with created as (
  insert into public.service_requests (
    university_id, student_id, service_id, title, description, building, status
  ) values (
    '30000000-0000-4000-8000-000000000001',
    '20000000-0000-4000-8000-000000000001',
    '50000000-0000-4000-8000-000000000004',
    'Derived campus request', 'Service campus is derived for the legacy client.', 'A2 Hall', 'submitted'
  ) returning campus_id
) select campus_id::text from created),
  '31000000-0000-4000-8000-000000000002',
  'university-wide member can use the existing client contract with a campus service'
);
reset role;

select * from finish();
rollback;
