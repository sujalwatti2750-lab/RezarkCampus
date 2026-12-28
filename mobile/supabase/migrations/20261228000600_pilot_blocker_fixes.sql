-- Migration 9: fix student request submission and close access gaps before the pilot.

-- 1. INSERT ... RETURNING on service_requests failed: the select policy looked the row
--    up through a STABLE function, which cannot see a row inserted by the same statement.
alter policy rezark_requests_select on public.service_requests
  using (
    (student_id = auth.uid()
      and rezark_private.has_university_role(university_id, campus_id, array['student']::text[]))
    or rezark_private.can_access_request(id)
  );

-- 2. Outpasses: members file only pending passes; only other, authorised people decide.
drop policy outpasses_insert_own on public.hostel_outpasses;
create policy outpasses_insert_own
  on public.hostel_outpasses for insert to authenticated
  with check (
    student_id = auth.uid()
    and status = 'pending'
    and reviewed_by is null
    and reviewed_at is null
    and actual_return_at is null
    and rezark_private.has_university_role(university_id, campus_id, array['student']::text[])
  );

drop policy outpasses_update_scoped on public.hostel_outpasses;
create policy outpasses_update_scoped
  on public.hostel_outpasses for update to authenticated
  using (
    student_id <> auth.uid()
    and rezark_private.has_university_role(university_id, campus_id, array['admin', 'university_operator', 'staff', 'teacher']::text[])
  )
  with check (
    student_id <> auth.uid()
    and rezark_private.has_university_role(university_id, campus_id, array['admin', 'university_operator', 'staff', 'teacher']::text[])
  );

drop policy room_changes_insert_own on public.room_change_requests;
create policy room_changes_insert_own
  on public.room_change_requests for insert to authenticated
  with check (
    student_id = auth.uid()
    and status = 'pending'
    and reviewed_by is null
    and rezark_private.has_university_role(university_id, campus_id, array['student']::text[])
  );

-- 3. Undertakings: students can sign, never verify.
drop policy ar_undertakings_upsert_own on public.anti_ragging_undertakings;
create policy ar_undertakings_upsert_own
  on public.anti_ragging_undertakings for insert to authenticated
  with check (
    user_id = auth.uid()
    and status in ('pending', 'student_signed')
    and parent_signed_at is null
    and rezark_private.has_university_role(university_id, campus_id, array['student']::text[])
  );

drop policy ar_undertakings_update_scoped on public.anti_ragging_undertakings;
create policy ar_undertakings_update_own
  on public.anti_ragging_undertakings for update to authenticated
  using (user_id = auth.uid() and status in ('pending', 'student_signed'))
  with check (
    user_id = auth.uid()
    and status in ('pending', 'student_signed')
    and parent_signed_at is null
    and rezark_private.has_university_role(university_id, campus_id, array['student']::text[])
  );
create policy ar_undertakings_update_verifier
  on public.anti_ragging_undertakings for update to authenticated
  using (
    user_id <> auth.uid()
    and (rezark_private.is_anti_ragging_committee_member(university_id, campus_id)
      or rezark_private.has_university_role(university_id, campus_id, array['admin', 'university_operator']::text[]))
  )
  with check (
    user_id <> auth.uid()
    and (rezark_private.is_anti_ragging_committee_member(university_id, campus_id)
      or rezark_private.has_university_role(university_id, campus_id, array['admin', 'university_operator']::text[]))
  );

-- 4. Consent ledger and anti-ragging cases are written only through their trusted RPCs.
drop policy consent_records_insert_own on public.consent_records;
drop policy consent_records_update_own on public.consent_records;
revoke insert, update, delete on public.consent_records from authenticated;

drop policy ar_cases_insert_member on public.anti_ragging_cases;
revoke insert on public.anti_ragging_cases from authenticated;

-- 5. Shared-issue feed no longer exposes room numbers.
create or replace function public.get_campus_shared_issues(
  p_campus_id uuid default null,
  p_limit integer default 40
)
returns table (
  request_id uuid,
  university_id uuid,
  campus_id uuid,
  service_name text,
  title text,
  building text,
  room text,
  priority text,
  status text,
  created_at timestamptz,
  upvote_count bigint,
  viewer_has_upvoted boolean
)
language plpgsql
stable
security definer
set search_path = ''
as $function$
declare
  current_uid uuid := auth.uid();
  target_university_id uuid;
  safe_limit integer := greatest(1, least(coalesce(p_limit, 40), 100));
begin
  if current_uid is null then
    raise exception 'Authentication required.' using errcode = '42501';
  end if;

  select m.university_id
    into target_university_id
  from public.university_memberships m
  where m.user_id = current_uid
    and m.status = 'active'
    and (p_campus_id is null or m.campus_id = p_campus_id or m.campus_id is null)
  order by m.is_default desc, m.created_at asc
  limit 1;

  if target_university_id is null then
    return;
  end if;

  return query
  select
    sr.id as request_id,
    sr.university_id,
    sr.campus_id,
    coalesce(s.name, 'Campus service') as service_name,
    sr.title,
    sr.building,
    null::text as room,
    sr.priority,
    sr.status,
    sr.created_at,
    count(ru.id)::bigint as upvote_count,
    bool_or(ru.user_id = current_uid) as viewer_has_upvoted
  from public.service_requests sr
  left join public.services s
    on s.id = sr.service_id
  left join public.request_upvotes ru
    on ru.request_id = sr.id
  where sr.university_id = target_university_id
    and (p_campus_id is null or sr.campus_id = p_campus_id or sr.campus_id is null)
    and sr.status in (
      'submitted',
      'under_review',
      'approved',
      'assigned',
      'in_progress',
      'awaiting_confirmation',
      'disputed'
    )
  group by
    sr.id,
    sr.university_id,
    sr.campus_id,
    s.name,
    sr.title,
    sr.building,
    sr.priority,
    sr.status,
    sr.created_at
  order by upvote_count desc, sr.created_at desc
  limit safe_limit;
end;
$function$;

revoke all on function public.get_campus_shared_issues(uuid, integer) from public, anon;
grant execute on function public.get_campus_shared_issues(uuid, integer) to authenticated;
