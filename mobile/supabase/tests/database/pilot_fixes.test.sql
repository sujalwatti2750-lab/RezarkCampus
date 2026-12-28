-- Regression tests for migration 9. Synthetic local-only rows.
begin;
select plan(11);
insert into auth.users(id,email,raw_user_meta_data) values
 ('a0000000-0000-4000-8000-000000000001','stu@example.test','{"full_name":"Synthetic Student"}'),
 ('a0000000-0000-4000-8000-000000000002','adm@example.test','{"full_name":"Synthetic Admin"}'),
 ('a0000000-0000-4000-8000-000000000003','out@example.test','{"full_name":"Synthetic Outsider"}');
insert into public.universities(id,name,slug) values('b0000000-0000-4000-8000-000000000001','Synthetic Fix University','synthetic-fix-university');
insert into public.university_memberships(university_id,user_id,role,status,is_default) values
 ('b0000000-0000-4000-8000-000000000001','a0000000-0000-4000-8000-000000000001','student','active',true),('b0000000-0000-4000-8000-000000000001','a0000000-0000-4000-8000-000000000002','admin','active',true);
insert into public.services(id,university_id,name,category) values('c0000000-0000-4000-8000-000000000001','b0000000-0000-4000-8000-000000000001','Plumbing','Maintenance');

set local role authenticated;
select set_config('request.jwt.claim.sub', 'a0000000-0000-4000-8000-000000000001', true);

select lives_ok($q$ insert into public.service_requests(university_id,student_id,service_id,title,description,building,status)
  values('b0000000-0000-4000-8000-000000000001','a0000000-0000-4000-8000-000000000001','c0000000-0000-4000-8000-000000000001','Broken tap','Tap in the washroom leaks','Hostel A','submitted') returning id $q$, 'student can submit a request and read it back');
select throws_ok($q$ insert into public.hostel_outpasses(university_id,student_id,hostel_block,room,reason,depart_at,expected_return_at,status) values('b0000000-0000-4000-8000-000000000001','a0000000-0000-4000-8000-000000000001','A','1','test',now(),now()+interval '1 day','approved') $q$, '42501', null, 'student cannot create an approved outpass');
select lives_ok($q$ insert into public.hostel_outpasses(university_id,student_id,hostel_block,room,reason,depart_at,expected_return_at,status) values('b0000000-0000-4000-8000-000000000001','a0000000-0000-4000-8000-000000000001','A','1','test',now(),now()+interval '1 day','pending') $q$, 'student can file a pending outpass');
with c as (update public.hostel_outpasses set status='approved' returning 1)
select is((select count(*) from c), 0::bigint, 'student cannot approve own outpass');
select throws_ok($q$ insert into public.anti_ragging_undertakings(university_id,user_id,academic_year,status) values('b0000000-0000-4000-8000-000000000001','a0000000-0000-4000-8000-000000000001','2026-27','verified') $q$, '42501', null, 'student cannot create a verified undertaking');
select lives_ok($q$ insert into public.anti_ragging_undertakings(university_id,user_id,academic_year,status) values('b0000000-0000-4000-8000-000000000001','a0000000-0000-4000-8000-000000000001','2026-27','student_signed') $q$, 'student can sign an undertaking');
select throws_ok($q$ update public.anti_ragging_undertakings set status='verified' $q$, '42501', null, 'student cannot verify own undertaking');
select lives_ok($q$ select public.record_user_consent('v1','core',true) $q$, 'consent is recorded through the RPC');
select throws_ok($q$ update public.consent_records set granted=false $q$, '42501', null, 'consent history cannot be edited');
select set_config('request.jwt.claim.sub', 'a0000000-0000-4000-8000-000000000003', true);

select throws_ok($q$ insert into public.hostel_outpasses(university_id,student_id,hostel_block,room,reason,depart_at,expected_return_at,status) values('b0000000-0000-4000-8000-000000000001','a0000000-0000-4000-8000-000000000003','A','1','test',now(),now()+interval '1 day','pending') $q$, '42501', null, 'non-member cannot file an outpass');
select set_config('request.jwt.claim.sub', 'a0000000-0000-4000-8000-000000000002', true);

with c as (update public.hostel_outpasses set status='approved' returning 1)
select is((select count(*) from c), 1::bigint, 'admin can approve a student outpass');

select * from finish();
rollback;
