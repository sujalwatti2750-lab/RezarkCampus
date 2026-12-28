-- Migration 10: close cross-university upvoting and self-appointment to the committee.

create or replace function rezark_private.request_in_university(
  p_request_id uuid,
  p_university_id uuid
)
returns boolean
language sql
stable
security definer
set search_path = ''
as $function$
  select exists (
    select 1 from public.service_requests r
    where r.id = p_request_id and r.university_id = p_university_id
  );
$function$;

revoke all on function rezark_private.request_in_university(uuid, uuid) from public, anon;
grant execute on function rezark_private.request_in_university(uuid, uuid) to authenticated;

drop policy request_upvotes_insert_member on public.request_upvotes;
create policy request_upvotes_insert_member
  on public.request_upvotes for insert to authenticated
  with check (
    user_id = auth.uid()
    and rezark_private.has_university_role(university_id, null::uuid,
      array['student', 'professional', 'admin', 'university_operator', 'staff', 'teacher']::text[])
    and rezark_private.request_in_university(request_id, university_id)
  );

drop policy ar_committee_manage on public.anti_ragging_committee_members;
create policy ar_committee_manage
  on public.anti_ragging_committee_members for all to authenticated
  using (
    user_id <> auth.uid()
    and rezark_private.has_university_role(university_id, campus_id, array['admin', 'university_operator']::text[])
  )
  with check (
    user_id <> auth.uid()
    and rezark_private.has_university_role(university_id, campus_id, array['admin', 'university_operator']::text[])
  );
