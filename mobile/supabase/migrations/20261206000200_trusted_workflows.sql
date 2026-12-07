-- Trusted role, membership, invitation, and request workflows.
-- Client-supplied role metadata is never used to grant authority.

create function public.is_platform_founder()
returns boolean
language sql
stable
security definer
set search_path = ''
as $function$
  select rezark_private.is_platform_founder();
$function$;

create function public.grant_platform_university_access(
  p_platform_user_id uuid,
  p_university_id uuid,
  p_access_level text
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $function$
declare
  access_grant_id uuid;
begin
  if auth.uid() is null or not rezark_private.is_platform_founder() then
    raise exception 'Platform founder authorization required.' using errcode = '42501';
  end if;
  if p_access_level not in ('read', 'manage') then
    raise exception 'Access level must be read or manage.' using errcode = '22023';
  end if;
  if not exists (
    select 1 from public.profiles p
    where p.id = p_platform_user_id and p.platform_role = 'platform_admin'
  ) then
    raise exception 'Target user must have a trusted platform administrator role.' using errcode = '42501';
  end if;
  if not exists (
    select 1 from public.universities u where u.id = p_university_id
  ) then
    raise exception 'University not found.' using errcode = 'P0002';
  end if;

  insert into public.platform_university_access (
    platform_user_id, university_id, access_level, granted_by, revoked_at
  ) values (
    p_platform_user_id, p_university_id, p_access_level, auth.uid(), null
  )
  on conflict (platform_user_id, university_id)
  do update set
    access_level = excluded.access_level,
    granted_by = excluded.granted_by,
    created_at = now(),
    revoked_at = null
  returning id into access_grant_id;

  return access_grant_id;
end;
$function$;

create function public.revoke_platform_university_access(
  p_platform_user_id uuid,
  p_university_id uuid
)
returns void
language plpgsql
security definer
set search_path = ''
as $function$
begin
  if auth.uid() is null or not rezark_private.is_platform_founder() then
    raise exception 'Platform founder authorization required.' using errcode = '42501';
  end if;

  update public.platform_university_access
  set revoked_at = coalesce(revoked_at, now())
  where platform_user_id = p_platform_user_id
    and university_id = p_university_id;
  if not found then
    raise exception 'Platform university access grant not found.' using errcode = 'P0002';
  end if;
end;
$function$;

create function public.create_university(p_name text, p_slug text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $function$
declare
  new_university_id uuid;
begin
  if auth.uid() is null or not rezark_private.is_platform_founder() then
    raise exception 'Platform founder authorization required.' using errcode = '42501';
  end if;

  insert into public.universities (name, slug)
  values (btrim(p_name), lower(btrim(p_slug)))
  returning id into new_university_id;

  return new_university_id;
end;
$function$;

create function public.set_university_status(p_university_id uuid, p_status text)
returns void
language plpgsql
security definer
set search_path = ''
as $function$
begin
  if auth.uid() is null or not rezark_private.is_platform_founder() then
    raise exception 'Platform founder authorization required.' using errcode = '42501';
  end if;
  if p_status not in ('active', 'suspended', 'inactive') then
    raise exception 'Unsupported university status.' using errcode = '22023';
  end if;

  update public.universities
  set status = p_status
  where id = p_university_id;

  if not found then
    raise exception 'University not found.' using errcode = 'P0002';
  end if;
end;
$function$;

create function public.get_university_members(p_university_id uuid)
returns table (
  membership_id uuid,
  user_id uuid,
  membership_role text,
  membership_status text,
  full_name text,
  profile_role text,
  joined_at timestamptz
)
language plpgsql
stable
security definer
set search_path = ''
as $function$
begin
  if auth.uid() is null
     or (
       not rezark_private.has_platform_access(p_university_id, 'read')
       and not rezark_private.has_university_role(
         p_university_id, null, array['admin', 'university_operator']::text[]
       )
     ) then
    raise exception 'Authorized access to this university required.' using errcode = '42501';
  end if;

  return query
  select m.id, m.user_id, m.role, m.status, p.full_name, p.role, m.created_at
  from public.university_memberships m
  left join public.profiles p on p.id = m.user_id
  where m.university_id = p_university_id
  order by m.created_at desc;
end;
$function$;

create function public.get_university_admin_overview(p_university_id uuid)
returns table (
  record_type text,
  record_id uuid,
  user_id uuid,
  email text,
  full_name text,
  record_status text,
  expires_at timestamptz,
  created_at timestamptz
)
language plpgsql
stable
security definer
set search_path = ''
as $function$
begin
  if auth.uid() is null or not rezark_private.has_platform_access(p_university_id, 'read') then
    raise exception 'Authorized platform access to this university required.' using errcode = '42501';
  end if;

  return query
  select 'membership'::text, m.id, m.user_id, u.email::text, p.full_name,
         m.status::text, null::timestamptz, m.created_at
  from public.university_memberships m
  left join auth.users u on u.id = m.user_id
  left join public.profiles p on p.id = m.user_id
  where m.university_id = p_university_id and m.role = 'admin'
  union all
  select 'invitation'::text, i.id, null::uuid, i.email, null::text,
         case
           when i.revoked_at is not null then 'revoked'
           when i.redeemed_at is not null then 'redeemed'
           when i.expires_at <= now() then 'expired'
           else 'pending'
         end,
         i.expires_at, i.created_at
  from public.admin_invitations i
  where i.university_id = p_university_id
  order by 8 desc;
end;
$function$;

create function public.create_admin_invitation(
  p_university_id uuid,
  p_email text,
  p_delivery_method text
)
returns table (invitation_token text)
language plpgsql
security definer
set search_path = ''
as $function$
declare
  generated_token text;
  normalized_email text;
begin
  if auth.uid() is null or not rezark_private.has_platform_access(p_university_id, 'manage') then
    raise exception 'University management access required.' using errcode = '42501';
  end if;
  normalized_email := lower(btrim(p_email));
  if normalized_email !~ '^[^[:space:]@]+@[^[:space:]@]+[.][^[:space:]@]+$'
     or length(normalized_email) > 320 then
    raise exception 'A valid email address is required.' using errcode = '22023';
  end if;
  if p_delivery_method not in ('code', 'email') then
    raise exception 'Unsupported invitation delivery method.' using errcode = '22023';
  end if;
  if not exists (
    select 1 from public.universities u
    where u.id = p_university_id and u.status = 'active'
  ) then
    raise exception 'Active university not found.' using errcode = 'P0002';
  end if;

  update public.admin_invitations
  set revoked_at = now()
  where university_id = p_university_id
    and email = normalized_email
    and redeemed_at is null
    and revoked_at is null
    and expires_at <= now();

  if exists (
    select 1
    from public.university_memberships m
    join auth.users u on u.id = m.user_id
    where m.university_id = p_university_id
      and m.role = 'admin'
      and m.status = 'active'
      and lower(u.email) = normalized_email
  ) then
    raise exception 'This email already has an active administrator membership.' using errcode = '23505';
  end if;

  generated_token := lower(encode(extensions.gen_random_bytes(32), 'hex'));
  insert into public.admin_invitations (
    university_id, email, token_hash, delivery_method, created_by
  ) values (
    p_university_id,
    normalized_email,
    extensions.digest(convert_to(generated_token, 'UTF8'), 'sha256'),
    p_delivery_method,
    auth.uid()
  );

  return query select generated_token;
end;
$function$;

create function public.revoke_admin_invitation(p_invitation_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $function$
begin
  if auth.uid() is null then
    raise exception 'Authentication required.' using errcode = '42501';
  end if;
  if not exists (
    select 1 from public.admin_invitations i
    where i.id = p_invitation_id
      and rezark_private.has_platform_access(i.university_id, 'manage')
  ) then
    raise exception 'University management access required.' using errcode = '42501';
  end if;

  update public.admin_invitations
  set revoked_at = now()
  where id = p_invitation_id
    and redeemed_at is null
    and revoked_at is null;

  if not found then
    raise exception 'Open invitation not found.' using errcode = 'P0002';
  end if;
end;
$function$;

create function public.redeem_admin_invitation(p_token text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $function$
declare
  current_user_id uuid := auth.uid();
  current_email text;
  invite public.admin_invitations%rowtype;
  membership_id uuid;
begin
  if current_user_id is null then
    raise exception 'Sign in before redeeming an invitation.' using errcode = '42501';
  end if;
  if p_token is null or p_token !~ '^[0-9a-fA-F]{64}$' then
    raise exception 'Invalid or expired invitation.' using errcode = '22023';
  end if;

  select lower(u.email) into current_email
  from auth.users u
  where u.id = current_user_id and u.email_confirmed_at is not null;
  if current_email is null then
    raise exception 'Confirm your email address before redeeming an invitation.' using errcode = '42501';
  end if;

  select i.* into invite
  from public.admin_invitations i
  join public.universities univ on univ.id = i.university_id
  where i.token_hash = extensions.digest(convert_to(lower(p_token), 'UTF8'), 'sha256')
    and i.email = current_email
    and i.expires_at > now()
    and i.redeemed_at is null
    and i.revoked_at is null
    and univ.status = 'active'
  for update;
  if not found then
    raise exception 'Invalid or expired invitation.' using errcode = 'P0002';
  end if;

  insert into public.university_memberships (
    university_id, user_id, role, status, is_default
  ) values (
    invite.university_id, current_user_id, 'admin', 'active', false
  )
  on conflict (university_id, user_id, role)
  do update set status = 'active', updated_at = now()
  returning id into membership_id;

  update public.profiles set role = 'admin' where id = current_user_id;
  update public.admin_invitations
  set redeemed_by = current_user_id, redeemed_at = now()
  where id = invite.id;

  return membership_id;
end;
$function$;

create function public.manage_university_membership(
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
begin
  if auth.uid() is null then
    raise exception 'Authentication required.' using errcode = '42501';
  end if;
  is_founder := rezark_private.is_platform_founder();
  if not rezark_private.has_platform_access(p_university_id, 'manage')
     and not rezark_private.has_university_role(
    p_university_id, p_campus_id, array['admin', 'university_operator']::text[]
  ) then
    raise exception 'Authorized university operator required.' using errcode = '42501';
  end if;
  if p_role not in ('student', 'professional', 'university_operator', 'teacher', 'staff', 'admin') then
    raise exception 'Unsupported university role.' using errcode = '22023';
  end if;
  if p_role = 'admin' and not is_founder then
    raise exception 'Only a platform founder can assign administrator membership.' using errcode = '42501';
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

create function public.set_default_university_membership(p_membership_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $function$
declare
  selected_membership public.university_memberships%rowtype;
begin
  if auth.uid() is null then
    raise exception 'Authentication required.' using errcode = '42501';
  end if;
  select m.* into selected_membership
  from public.university_memberships m
  join public.universities u on u.id = m.university_id
  where m.id = p_membership_id
    and m.user_id = auth.uid()
    and m.status = 'active'
    and u.status = 'active'
  for update;
  if not found then
    raise exception 'Active membership not found.' using errcode = 'P0002';
  end if;

  update public.university_memberships
  set is_default = false
  where user_id = auth.uid() and is_default;
  update public.university_memberships
  set is_default = true
  where id = selected_membership.id;
  update public.profiles set role = selected_membership.role where id = auth.uid();
end;
$function$;

create function public.assign_request_to_professional(
  p_request_id uuid,
  p_professional_membership_id uuid,
  p_note text default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $function$
declare
  request_row public.service_requests%rowtype;
  professional public.university_memberships%rowtype;
  assignment_id uuid;
begin
  if auth.uid() is null then
    raise exception 'Authentication required.' using errcode = '42501';
  end if;
  select r.* into request_row
  from public.service_requests r
  where r.id = p_request_id
  for update;
  if not found then
    raise exception 'Request not found.' using errcode = 'P0002';
  end if;
  if not rezark_private.has_platform_access(request_row.university_id, 'manage')
     and not rezark_private.has_university_role(
    request_row.university_id, request_row.campus_id,
    array['admin', 'university_operator', 'staff']::text[]
  ) then
    raise exception 'Authorized university operator required.' using errcode = '42501';
  end if;
  if request_row.status not in ('approved', 'assigned') then
    raise exception 'Only approved or assigned requests can be assigned.' using errcode = '22023';
  end if;

  select m.* into professional
  from public.university_memberships m
  join public.universities u on u.id = m.university_id
  where m.id = p_professional_membership_id
    and m.university_id = request_row.university_id
    and m.role = 'professional'
    and m.status = 'active'
    and u.status = 'active'
    and (request_row.campus_id is null or m.campus_id is null or m.campus_id = request_row.campus_id)
  for update;
  if not found then
    raise exception 'Active professional membership for this request scope not found.' using errcode = 'P0002';
  end if;

  update public.request_assignments
  set assignment_status = 'ended', ended_at = now(), end_reason = 'reassigned'
  where request_id = request_row.id and assignment_status = 'active';

  insert into public.request_assignments (
    university_id, request_id, professional_membership_id, assigned_by
  ) values (
    request_row.university_id, request_row.id, professional.id, auth.uid()
  ) returning id into assignment_id;

  perform set_config('rezark.status_note', coalesce(nullif(left(btrim(coalesce(p_note, '')), 1000), ''), ''), true);
  update public.service_requests set status = 'assigned' where id = request_row.id;
  perform set_config('rezark.status_note', '', true);

  insert into public.notifications (
    university_id, user_id, notification_type, title, body, payload
  ) values (
    request_row.university_id,
    professional.user_id,
    'request_assigned',
    'New service request assigned',
    'A campus service request has been assigned to you.',
    jsonb_build_object('request_id', request_row.id)
  );

  return assignment_id;
end;
$function$;

create function public.transition_service_request(
  p_request_id uuid,
  p_new_status text,
  p_note text default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $function$
declare
  request_row public.service_requests%rowtype;
  manager_access boolean;
  professional_access boolean;
  student_access boolean;
  transition_allowed boolean := false;
begin
  if auth.uid() is null then
    raise exception 'Authentication required.' using errcode = '42501';
  end if;
  select r.* into request_row
  from public.service_requests r
  where r.id = p_request_id
  for update;
  if not found then
    raise exception 'Request not found.' using errcode = 'P0002';
  end if;

  manager_access := rezark_private.has_platform_access(request_row.university_id, 'manage')
    or rezark_private.has_university_role(
    request_row.university_id, request_row.campus_id,
    array['admin', 'university_operator', 'staff']::text[]
  );
  professional_access := rezark_private.is_assigned_professional(request_row.id);
  student_access := request_row.student_id = auth.uid()
    and rezark_private.has_university_role(
      request_row.university_id, request_row.campus_id, array['student']::text[]
    );

  if manager_access then
    transition_allowed := case request_row.status
      when 'submitted' then p_new_status in ('under_review', 'approved', 'rejected', 'cancelled')
      when 'under_review' then p_new_status in ('approved', 'rejected', 'cancelled')
      when 'approved' then p_new_status in ('assigned', 'rejected', 'cancelled')
      when 'assigned' then p_new_status in ('approved', 'in_progress', 'cancelled')
      when 'in_progress' then p_new_status in ('awaiting_confirmation', 'cancelled')
      when 'awaiting_confirmation' then p_new_status in ('completed', 'disputed')
      when 'disputed' then p_new_status in ('in_progress', 'completed')
      else false
    end;
  elsif professional_access then
    transition_allowed :=
      (request_row.status = 'assigned' and p_new_status = 'in_progress')
      or (request_row.status = 'in_progress' and p_new_status = 'awaiting_confirmation');
  elsif student_access then
    transition_allowed := request_row.status = 'awaiting_confirmation'
      and p_new_status in ('completed', 'disputed');
  end if;

  if not transition_allowed then
    raise exception 'This actor is not allowed to make that request status transition.' using errcode = '42501';
  end if;

  perform set_config('rezark.status_note', coalesce(nullif(left(btrim(coalesce(p_note, '')), 1000), ''), ''), true);
  update public.service_requests set status = p_new_status where id = request_row.id;
  perform set_config('rezark.status_note', '', true);

  insert into public.notifications (
    university_id, user_id, notification_type, title, body, payload
  ) values (
    request_row.university_id,
    request_row.student_id,
    'request_status_changed',
    'Service request updated',
    'Your campus service request status has changed.',
    jsonb_build_object('request_id', request_row.id, 'status', p_new_status)
  );
end;
$function$;

revoke all on function public.is_platform_founder() from public, anon;
revoke all on function public.grant_platform_university_access(uuid, uuid, text) from public, anon;
revoke all on function public.revoke_platform_university_access(uuid, uuid) from public, anon;
revoke all on function public.create_university(text, text) from public, anon;
revoke all on function public.set_university_status(uuid, text) from public, anon;
revoke all on function public.get_university_members(uuid) from public, anon;
revoke all on function public.get_university_admin_overview(uuid) from public, anon;
revoke all on function public.create_admin_invitation(uuid, text, text) from public, anon;
revoke all on function public.revoke_admin_invitation(uuid) from public, anon;
revoke all on function public.redeem_admin_invitation(text) from public, anon;
revoke all on function public.manage_university_membership(uuid, uuid, text, text, uuid) from public, anon;
revoke all on function public.set_default_university_membership(uuid) from public, anon;
revoke all on function public.assign_request_to_professional(uuid, uuid, text) from public, anon;
revoke all on function public.transition_service_request(uuid, text, text) from public, anon;

grant execute on function public.is_platform_founder() to authenticated;
grant execute on function public.grant_platform_university_access(uuid, uuid, text) to authenticated;
grant execute on function public.revoke_platform_university_access(uuid, uuid) to authenticated;
grant execute on function public.create_university(text, text) to authenticated;
grant execute on function public.set_university_status(uuid, text) to authenticated;
grant execute on function public.get_university_members(uuid) to authenticated;
grant execute on function public.get_university_admin_overview(uuid) to authenticated;
grant execute on function public.create_admin_invitation(uuid, text, text) to authenticated;
grant execute on function public.revoke_admin_invitation(uuid) to authenticated;
grant execute on function public.redeem_admin_invitation(text) to authenticated;
grant execute on function public.manage_university_membership(uuid, uuid, text, text, uuid) to authenticated;
grant execute on function public.set_default_university_membership(uuid) to authenticated;
grant execute on function public.assign_request_to_professional(uuid, uuid, text) to authenticated;
grant execute on function public.transition_service_request(uuid, text, text) to authenticated;
