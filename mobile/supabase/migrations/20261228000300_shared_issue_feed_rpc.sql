-- Migration 6: Aggregated shared-issue feed RPC for authenticated campus members.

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
    sr.room,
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
    sr.room,
    sr.priority,
    sr.status,
    sr.created_at
  order by upvote_count desc, sr.created_at desc
  limit safe_limit;
end;
$function$;

revoke all on function public.get_campus_shared_issues(uuid, integer) from public, anon;
grant execute on function public.get_campus_shared_issues(uuid, integer) to authenticated;