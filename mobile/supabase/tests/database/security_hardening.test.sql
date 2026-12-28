-- Regression tests for migration 10. Synthetic local-only rows.
begin;
select plan(4);
insert into auth.users(id,email,raw_user_meta_data) values
 ('a1000000-0000-4000-8000-000000000001','stu-a@example.test','{"full_name":"Synthetic Student A"}'),
 ('a1000000-0000-4000-8000-000000000002','adm-a@example.test','{"full_name":"Synthetic Admin A"}'),
 ('a1000000-0000-4000-8000-000000000003','stu-b@example.test','{"full_name":"Synthetic Student B"}');
insert into public.universities(id,name,slug) values
 ('b1000000-0000-4000-8000-000000000001','Synthetic Hardening A','synthetic-hardening-a'),
 ('b1000000-0000-4000-8000-000000000002','Synthetic Hardening B','synthetic-hardening-b');
insert into public.university_memberships(university_id,user_id,role,status,is_default) values
 ('b1000000-0000-4000-8000-000000000001','a1000000-0000-4000-8000-000000000001','student','active',true),
 ('b1000000-0000-4000-8000-000000000001','a1000000-0000-4000-8000-000000000002','admin','active',true),
 ('b1000000-0000-4000-8000-000000000002','a1000000-0000-4000-8000-000000000003','student','active',true);
insert into public.services(id,university_id,name,category) values
 ('c1000000-0000-4000-8000-000000000001','b1000000-0000-4000-8000-000000000001','Plumbing','Maintenance'),
 ('c1000000-0000-4000-8000-000000000002','b1000000-0000-4000-8000-000000000002','Plumbing','Maintenance');
select set_config('request.jwt.claim.sub','a1000000-0000-4000-8000-000000000001',true);
insert into public.service_requests(id,university_id,student_id,service_id,title,description,building,status) values
 ('d1000000-0000-4000-8000-000000000001','b1000000-0000-4000-8000-000000000001','a1000000-0000-4000-8000-000000000001','c1000000-0000-4000-8000-000000000001','Own request','Synthetic description','Hall A','submitted');
select set_config('request.jwt.claim.sub','a1000000-0000-4000-8000-000000000003',true);
insert into public.service_requests(id,university_id,student_id,service_id,title,description,building,status) values
 ('d1000000-0000-4000-8000-000000000002','b1000000-0000-4000-8000-000000000002','a1000000-0000-4000-8000-000000000003','c1000000-0000-4000-8000-000000000002','Other request','Synthetic description','Hall B','submitted');

set local role authenticated;
select set_config('request.jwt.claim.sub','a1000000-0000-4000-8000-000000000001',true);
select lives_ok($q$ insert into public.request_upvotes(university_id,request_id) values('b1000000-0000-4000-8000-000000000001','d1000000-0000-4000-8000-000000000001') $q$, 'student can upvote a request at own university');
select throws_ok($q$ insert into public.request_upvotes(university_id,request_id) values('b1000000-0000-4000-8000-000000000001','d1000000-0000-4000-8000-000000000002') $q$, '42501', null, 'student cannot upvote another university request');
select set_config('request.jwt.claim.sub','a1000000-0000-4000-8000-000000000002',true);
select throws_ok($q$ insert into public.anti_ragging_committee_members(university_id,user_id) values('b1000000-0000-4000-8000-000000000001','a1000000-0000-4000-8000-000000000002') $q$, '42501', null, 'admin cannot add themselves to the committee');
select lives_ok($q$ insert into public.anti_ragging_committee_members(university_id,user_id) values('b1000000-0000-4000-8000-000000000001','a1000000-0000-4000-8000-000000000001') $q$, 'admin can appoint another person');
select * from finish();
rollback;
