-- Correct campus scoping and validate request scope at the database boundary.
-- Existing tenant-wide reads are kept explicit in separate helpers/policies.

create or replace function rezark_private.has_university_role(
  p_university_id uuid,
  p_campus_id uuid,
  p_roles text[]
)
returns boolean
language sql
stable
security definer
set search_path = ''
as $function$
  select exists (
    select 1
    from public.university_memberships m
    join public.universities u on u.id = m.university_id
    where m.user_id = auth.uid()
      and m.university_id = p_university_id
      and m.status = 'active'
      and u.status = 'active'
      and m.role = any(p_roles)
      and (
        (p_campus_id is null and m.campus_id is null)
        or (
          p_campus_id is not null
          and (m.campus_id is null or m.campus_id = p_campus_id)
        )
      )
  );
$function$;

create or replace function rezark_private.has_active_membership(
  p_university_id uuid,
  p_campus_id uuid
)
returns boolean
language sql
stable
security definer
set search_path = ''
as $function$
  select exists (
    select 1
    from public.university_memberships m
    join public.universities u on u.id = m.university_id
    where m.user_id = auth.uid()
      and m.university_id = p_university_id
      and m.status = 'active'
      and u.status = 'active'
      and (
        (p_campus_id is null and m.campus_id is null)
        or (
          p_campus_id is not null
          and (m.campus_id is null or m.campus_id = p_campus_id)
        )
      )
  );
$function$;

-- Explicitly named tenant-wide read/participation checks. These ignore campus
-- only for features whose records are intentionally university-wide.
create function rezark_private.has_active_university_membership(
  p_university_id uuid
)
returns boolean
language sql
stable
security definer
set search_path = ''
as $function$
  select exists (
    select 1
    from public.university_memberships m
    join public.universities u on u.id = m.university_id
    where m.user_id = auth.uid()
      and m.university_id = p_university_id
      and m.status = 'active'
      and u.status = 'active'
  );
$function$;

create function rezark_private.has_active_university_role(
  p_university_id uuid,
  p_roles text[]
)
returns boolean
language sql
stable
security definer
set search_path = ''
as $function$
  select exists (
    select 1
    from public.university_memberships m
    join public.universities u on u.id = m.university_id
    where m.user_id = auth.uid()
      and m.university_id = p_university_id
      and m.status = 'active'
      and u.status = 'active'
      and m.role = any(p_roles)
  );
$function$;

revoke all on function rezark_private.has_active_university_membership(uuid)
  from public, anon;
revoke all on function rezark_private.has_active_university_role(uuid, text[])
  from public, anon;
grant execute on function rezark_private.has_active_university_membership(uuid)
  to authenticated;
grant execute on function rezark_private.has_active_university_role(uuid, text[])
  to authenticated;

-- Keep active tenant-wide catalogue and university reads available to any
-- active tenant member. Campus-scoped roles still cannot manage these rows.
drop policy rezark_universities_select on public.universities;
create policy rezark_universities_select on public.universities
for select to authenticated
using (
  rezark_private.has_platform_access(id, 'read')
  or rezark_private.has_active_university_membership(id)
);

drop policy rezark_categories_select on public.service_categories;
create policy rezark_categories_select on public.service_categories
for select to authenticated
using (
  rezark_private.has_platform_access(university_id, 'read')
  or (
    rezark_private.has_active_university_membership(university_id)
    and (
      is_active
      or rezark_private.has_university_role(
        university_id, null, array['admin', 'university_operator', 'staff']::text[]
      )
    )
  )
);

drop policy rezark_services_select on public.services;
create policy rezark_services_select on public.services
for select to authenticated
using (
  rezark_private.has_platform_access(university_id, 'read')
  or (
    (
      (campus_id is null
        and rezark_private.has_active_university_membership(university_id))
      or
      (campus_id is not null
        and rezark_private.has_active_membership(university_id, campus_id))
    )
    and (
      is_active
      or rezark_private.has_university_role(
        university_id, campus_id, array['admin', 'university_operator', 'staff']::text[]
      )
    )
  )
);

drop policy rezark_food_reviews_select on public.food_reviews;
create policy rezark_food_reviews_select on public.food_reviews
for select to authenticated
using (
  rezark_private.has_platform_access(food_reviews.university_id, 'read')
  or (
    rezark_private.has_active_university_membership(university_id)
    and (status = 'published' or user_id = auth.uid())
  )
);

drop policy rezark_food_reviews_student_insert on public.food_reviews;
create policy rezark_food_reviews_student_insert on public.food_reviews
for insert to authenticated
with check (
  user_id = auth.uid()
  and status = 'published'
  and rezark_private.has_active_university_role(
    university_id, array['student']::text[]
  )
);

drop policy rezark_food_reviews_owner_update on public.food_reviews;
create policy rezark_food_reviews_owner_update on public.food_reviews
for update to authenticated
using (
  user_id = auth.uid()
  and rezark_private.has_active_university_role(
    university_id, array['student']::text[]
  )
)
with check (
  user_id = auth.uid()
  and rezark_private.has_active_university_role(
    university_id, array['student']::text[]
  )
);

drop policy rezark_food_reviews_owner_delete on public.food_reviews;
create policy rezark_food_reviews_owner_delete on public.food_reviews
for delete to authenticated
using (
  user_id = auth.uid()
  and rezark_private.has_active_university_role(
    university_id, array['student']::text[]
  )
);

drop policy rezark_feedback_insert on public.user_feedback;
create policy rezark_feedback_insert on public.user_feedback
for insert to authenticated
with check (
  user_id = auth.uid()
  and rezark_private.has_active_university_membership(university_id)
  and (
    user_feedback.request_id is null
    or exists (
      select 1 from public.service_requests r
      where r.id = user_feedback.request_id
        and r.university_id = user_feedback.university_id
        and r.student_id = auth.uid()
    )
  )
);

create or replace function rezark_private.can_read_food_photo(p_path text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $function$
  select exists (
    select 1
    from public.food_reviews r
    where r.photo_path = p_path
      and (
        rezark_private.has_platform_access(r.university_id, 'read')
        or r.user_id = auth.uid()
        or (
          r.status = 'published'
          and rezark_private.has_active_university_membership(r.university_id)
        )
      )
  );
$function$;

create or replace function rezark_private.can_write_food_photo(p_path text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $function$
  select case
    when p_path !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/[^/]+$'
      then false
    when split_part(p_path, '/', 2)::uuid <> auth.uid()
      then false
    else rezark_private.has_active_university_role(
      split_part(p_path, '/', 1)::uuid, array['student']::text[]
    )
  end;
$function$;

-- Existing mobile requests omit campus_id. Derive it from the caller's
-- default active student membership, or from a campus-specific service for a
-- university-wide member. Never accept a client-supplied cross-campus value.
create function rezark_private.derive_service_request_campus()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
declare
  default_membership_campus_id uuid;
  service_campus_id uuid;
  resolved_campus_id uuid;
  campus_status text;
begin
  if auth.uid() is null then
    raise exception 'Authenticated student required.' using errcode = '42501';
  end if;

  if new.student_id is distinct from auth.uid() then
    raise exception 'Request student must match the authenticated user.' using errcode = '42501';
  end if;

  select m.campus_id
    into default_membership_campus_id
  from public.university_memberships m
  join public.universities u on u.id = m.university_id
  where m.user_id = auth.uid()
    and m.university_id = new.university_id
    and m.role = 'student'
    and m.status = 'active'
    and m.is_default
    and u.status = 'active'
  for share of m, u;

  if not found then
    raise exception 'Active default student membership in an active university required.'
      using errcode = '42501';
  end if;

  select s.campus_id
    into service_campus_id
  from public.services s
  join public.universities u on u.id = s.university_id
  where s.id = new.service_id
    and s.university_id = new.university_id
    and s.is_active
    and u.status = 'active'
  for share of s, u;

  if not found then
    raise exception 'Active service in the selected university required.'
      using errcode = '42501';
  end if;

  if default_membership_campus_id is not null then
    if new.campus_id is not null
       and new.campus_id is distinct from default_membership_campus_id then
      raise exception 'Request campus must match the active membership campus.'
        using errcode = '42501';
    end if;
    resolved_campus_id := default_membership_campus_id;
  else
    resolved_campus_id := coalesce(new.campus_id, service_campus_id);
  end if;

  if service_campus_id is not null
     and service_campus_id is distinct from resolved_campus_id then
    raise exception 'Campus-specific service must match the request campus.'
      using errcode = '42501';
  end if;

  if resolved_campus_id is not null then
    select c.status
      into campus_status
    from public.campuses c
    where c.id = resolved_campus_id
      and c.university_id = new.university_id
    for share;

    if not found or campus_status <> 'active' then
      raise exception 'Active campus in the selected university required.'
        using errcode = '42501';
    end if;
  end if;

  new.campus_id := resolved_campus_id;
  return new;
end;
$function$;

revoke all on function rezark_private.derive_service_request_campus()
  from public, anon, authenticated;

create trigger rezark_requests_derive_campus_before_insert
before insert on public.service_requests
for each row execute function rezark_private.derive_service_request_campus();

drop policy rezark_requests_student_insert on public.service_requests;
create policy rezark_requests_student_insert on public.service_requests
for insert to authenticated
with check (
  student_id = auth.uid()
  and status = 'submitted'
  and exists (
    select 1
    from public.university_memberships m
    join public.universities u on u.id = m.university_id
    where m.user_id = auth.uid()
      and m.university_id = service_requests.university_id
      and m.role = 'student'
      and m.status = 'active'
      and m.is_default
      and u.status = 'active'
      and (m.campus_id is null or m.campus_id = service_requests.campus_id)
      and (service_requests.campus_id is not null or m.campus_id is null)
  )
  and exists (
    select 1
    from public.services s
    where s.id = service_requests.service_id
      and s.university_id = service_requests.university_id
      and s.is_active
      and (s.campus_id is null or s.campus_id = service_requests.campus_id)
      and (
        s.campus_id is null
        or exists (
          select 1 from public.campuses sc
          where sc.id = s.campus_id
            and sc.university_id = s.university_id
            and sc.status = 'active'
        )
      )
  )
  and (
    service_requests.campus_id is null
    or exists (
      select 1 from public.campuses c
      where c.id = service_requests.campus_id
        and c.university_id = service_requests.university_id
        and c.status = 'active'
    )
  )
);

create or replace function public.manage_university_membership(
  p_university_id uuid,
  p_user_id uuid,
  p_role text,
  p_status text,
  p_campus_id uuid default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $function$
declare
  membership_id uuid;
  should_default boolean;
  is_founder boolean;
  is_platform_manager boolean;
  is_universitywide_manager boolean;
begin
  if auth.uid() is null then
    raise exception 'Authentication required.' using errcode = '42501';
  end if;

  is_founder := rezark_private.is_platform_founder();
  is_platform_manager := rezark_private.has_platform_access(p_university_id, 'manage');
  is_universitywide_manager := rezark_private.has_university_role(
    p_university_id, null, array['admin', 'university_operator']::text[]
  );

  if not is_platform_manager
     and not rezark_private.has_university_role(
       p_university_id, p_campus_id,
       array['admin', 'university_operator']::text[]
     ) then
    raise exception 'Authorized university operator required.' using errcode = '42501';
  end if;

  if p_role not in ('student', 'professional', 'university_operator', 'teacher', 'staff', 'admin') then
    raise exception 'Unsupported university role.' using errcode = '22023';
  end if;
  if p_role = 'admin' and not is_founder then
    raise exception 'Only a platform founder can assign administrator membership.' using errcode = '42501';
  end if;
  if p_role = 'university_operator'
     and not is_platform_manager
     and not is_universitywide_manager then
    raise exception 'Only a university-wide operator can assign university-operator membership.'
      using errcode = '42501';
  end if;
  if p_status not in ('pending', 'active', 'suspended', 'revoked') then
    raise exception 'Unsupported membership status.' using errcode = '22023';
  end if;
  if not exists (
    select 1 from public.universities u
    where u.id = p_university_id and u.status = 'active'
  ) then
    raise exception 'Active university not found.' using errcode = 'P0002';
  end if;
  if not exists (select 1 from public.profiles p where p.id = p_user_id) then
    raise exception 'User profile not found.' using errcode = 'P0002';
  end if;
  if p_campus_id is not null and not exists (
    select 1 from public.campuses c
    where c.id = p_campus_id
      and c.university_id = p_university_id
      and c.status = 'active'
  ) then
    raise exception 'Active campus in the selected university not found.'
      using errcode = 'P0002';
  end if;

  -- A scoped operator may not move an existing role membership into or out
  -- of a university-wide or different-campus scope.
  if not is_platform_manager
     and not is_universitywide_manager
     and exists (
       select 1 from public.university_memberships m
       where m.university_id = p_university_id
         and m.user_id = p_user_id
         and m.role = p_role
         and m.campus_id is distinct from p_campus_id
     ) then
    raise exception 'Campus-scoped operators may manage only memberships in their campus.'
      using errcode = '42501';
  end if;

  should_default := p_role = 'student'
    and p_status = 'active'
    and not exists (
      select 1 from public.university_memberships m
      where m.user_id = p_user_id and m.status = 'active' and m.is_default
    );

  insert into public.university_memberships (
    university_id, campus_id, user_id, role, status, is_default
  ) values (
    p_university_id, p_campus_id, p_user_id, p_role, p_status, should_default
  )
  on conflict (university_id, user_id, role)
  do update set
    campus_id = excluded.campus_id,
    status = excluded.status,
    is_default = case
      when excluded.status <> 'active' then false
      else university_memberships.is_default or excluded.is_default
    end,
    updated_at = now()
  returning id into membership_id;

  if p_status = 'active' and p_role = 'admin' then
    update public.profiles set role = 'admin' where id = p_user_id;
  elsif should_default then
    update public.profiles set role = p_role where id = p_user_id;
  elsif p_status <> 'active' and p_role = 'admin'
        and exists (select 1 from public.profiles p where p.id = p_user_id and p.role = 'admin')
        and not exists (
          select 1 from public.university_memberships m
          where m.user_id = p_user_id and m.role = 'admin' and m.status = 'active'
        ) then
    update public.profiles p
    set role = coalesce((
      select m.role from public.university_memberships m
      where m.user_id = p_user_id and m.status = 'active' and m.is_default
      limit 1
    ), 'student')
    where p.id = p_user_id;
  end if;

  return membership_id;
end;
$function$;
