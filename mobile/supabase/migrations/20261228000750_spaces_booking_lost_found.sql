-- Migration 10: Conflict-checked Shared-Space / Lab Booking and Verified Lost & Found Vault.

create table if not exists public.campus_spaces (
  id uuid primary key default gen_random_uuid(),
  university_id uuid not null references public.universities(id) on delete cascade,
  campus_id uuid references public.campuses(id) on delete set null,
  space_code text not null,
  name text not null,
  space_type text not null default 'seminar_hall',
  building text not null,
  capacity integer,
  requires_hod_approval boolean not null default true,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  constraint space_type_valid check (
    space_type in ('seminar_hall', 'auditorium', 'laboratory', 'sports_facility', 'meeting_room')
  ),
  constraint space_code_unique unique (university_id, space_code)
);

create table if not exists public.space_bookings (
  id uuid primary key default gen_random_uuid(),
  university_id uuid not null references public.universities(id) on delete cascade,
  campus_id uuid references public.campuses(id) on delete set null,
  space_id uuid not null references public.campus_spaces(id) on delete cascade,
  requester_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  title text not null,
  purpose text,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  status text not null default 'pending',
  reviewed_by uuid references auth.users(id) on delete set null,
  post_event_condition_ok boolean,
  post_event_notes text,
  post_event_photo_paths text[] not null default '{}'::text[],
  linked_repair_request_id uuid references public.service_requests(id) on delete set null,
  created_at timestamptz not null default now(),
  constraint space_booking_window_valid check (ends_at > starts_at),
  constraint space_booking_status_valid check (
    status in ('pending', 'approved', 'rejected', 'checked_in', 'signed_off', 'cancelled')
  )
);

create index if not exists idx_space_bookings_conflict
  on public.space_bookings (space_id, status, starts_at, ends_at);

create table if not exists public.lost_found_items (
  id uuid primary key default gen_random_uuid(),
  university_id uuid not null references public.universities(id) on delete cascade,
  campus_id uuid references public.campuses(id) on delete set null,
  reported_by uuid not null default auth.uid() references auth.users(id) on delete cascade,
  report_kind text not null default 'found',
  category text not null default 'other',
  title text not null,
  public_description text not null,
  private_identifier_hint text,
  building text not null,
  event_date date not null default current_date,
  photo_storage_path text,
  status text not null default 'open',
  pickup_code text,
  claimed_by uuid references auth.users(id) on delete set null,
  handed_over_at timestamptz,
  created_at timestamptz not null default now(),
  constraint lf_kind_valid check (report_kind in ('lost', 'found')),
  constraint lf_category_valid check (category in ('id_card', 'wallet', 'keys', 'electronics', 'books', 'other')),
  constraint lf_status_valid check (status in ('open', 'claim_pending', 'handed_over', 'closed'))
);

create table if not exists public.lost_found_claims (
  id uuid primary key default gen_random_uuid(),
  item_id uuid not null references public.lost_found_items(id) on delete cascade,
  university_id uuid not null references public.universities(id) on delete cascade,
  claimant_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  proof_note text not null,
  status text not null default 'pending',
  verified_by uuid references auth.users(id) on delete set null,
  verified_at timestamptz,
  created_at timestamptz not null default now(),
  constraint lf_claim_status_valid check (status in ('pending', 'verified', 'rejected'))
);

alter table public.campus_spaces enable row level security;
alter table public.space_bookings enable row level security;
alter table public.lost_found_items enable row level security;
alter table public.lost_found_claims enable row level security;

revoke all on public.campus_spaces from anon, public;
revoke all on public.space_bookings from anon, public;
revoke all on public.lost_found_items from anon, public;
revoke all on public.lost_found_claims from anon, public;

grant select, insert, update, delete on public.campus_spaces to authenticated;
grant select, insert, update on public.space_bookings to authenticated;
grant select, insert, update on public.lost_found_items to authenticated;
grant select, insert, update on public.lost_found_claims to authenticated;

create policy campus_spaces_select on public.campus_spaces for select to authenticated
  using (
    rezark_private.has_university_role(
      university_id, campus_id,
      array['student', 'professional', 'teacher', 'staff', 'university_operator', 'admin']::text[]
    )
  );

create policy campus_spaces_manage on public.campus_spaces for all to authenticated
  using (rezark_private.has_university_role(university_id, campus_id, array['admin', 'university_operator', 'staff']::text[]))
  with check (rezark_private.has_university_role(university_id, campus_id, array['admin', 'university_operator', 'staff']::text[]));

create policy space_bookings_select on public.space_bookings for select to authenticated
  using (
    requester_id = auth.uid()
    or rezark_private.has_university_role(university_id, campus_id, array['admin', 'university_operator', 'staff', 'teacher']::text[])
  );

create policy space_bookings_insert on public.space_bookings for insert to authenticated
  with check (requester_id = auth.uid());

create policy space_bookings_update on public.space_bookings for update to authenticated
  using (
    requester_id = auth.uid()
    or rezark_private.has_university_role(university_id, campus_id, array['admin', 'university_operator', 'staff', 'teacher']::text[])
  )
  with check (
    requester_id = auth.uid()
    or rezark_private.has_university_role(university_id, campus_id, array['admin', 'university_operator', 'staff', 'teacher']::text[])
  );

create policy lf_items_select_scoped on public.lost_found_items for select to authenticated
  using (
    reported_by = auth.uid()
    or claimed_by = auth.uid()
    or rezark_private.has_university_role(university_id, campus_id, array['admin', 'university_operator', 'staff']::text[])
  );

create policy lf_items_insert on public.lost_found_items for insert to authenticated
  with check (reported_by = auth.uid());

create policy lf_items_update on public.lost_found_items for update to authenticated
  using (
    reported_by = auth.uid()
    or rezark_private.has_university_role(university_id, campus_id, array['admin', 'university_operator', 'staff']::text[])
  )
  with check (
    reported_by = auth.uid()
    or rezark_private.has_university_role(university_id, campus_id, array['admin', 'university_operator', 'staff']::text[])
  );

create policy lf_claims_select on public.lost_found_claims for select to authenticated
  using (
    claimant_id = auth.uid()
    or rezark_private.has_university_role(university_id, null, array['admin', 'university_operator', 'staff']::text[])
  );

create policy lf_claims_insert on public.lost_found_claims for insert to authenticated
  with check (claimant_id = auth.uid());

create policy lf_claims_update on public.lost_found_claims for update to authenticated
  using (rezark_private.has_university_role(university_id, null, array['admin', 'university_operator', 'staff']::text[]))
  with check (rezark_private.has_university_role(university_id, null, array['admin', 'university_operator', 'staff']::text[]));

-- Atomic conflict-checked booking RPC
create or replace function public.book_campus_space(
  p_university_id uuid,
  p_campus_id uuid default null,
  p_space_id uuid default null,
  p_title text default '',
  p_purpose text default null,
  p_starts_at timestamptz default null,
  p_ends_at timestamptz default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $function$
declare
  current_uid uuid := auth.uid();
  booking_id uuid;
  has_conflict boolean;
begin
  if current_uid is null then
    raise exception 'Authentication required.' using errcode = '42501';
  end if;

  if not rezark_private.has_university_role(
    p_university_id,
    p_campus_id,
    array['student', 'teacher', 'staff', 'university_operator', 'admin']::text[]
  ) then
    raise exception 'Active campus membership required.' using errcode = '42501';
  end if;

  if p_space_id is null or p_starts_at is null or p_ends_at is null or p_ends_at <= p_starts_at then
    raise exception 'Provide a valid space and booking time window.' using errcode = '22023';
  end if;

  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtext(p_space_id::text));

  select exists (
    select 1
    from public.space_bookings sb
    where sb.space_id = p_space_id
      and sb.status in ('pending', 'approved', 'checked_in')
      and sb.starts_at < p_ends_at
      and sb.ends_at > p_starts_at
  ) into has_conflict;

  if has_conflict then
    raise exception 'This space already has an overlapping booking during that slot.' using errcode = '23P01';
  end if;

  insert into public.space_bookings (
    university_id,
    campus_id,
    space_id,
    requester_id,
    title,
    purpose,
    starts_at,
    ends_at,
    status
  ) values (
    p_university_id,
    p_campus_id,
    p_space_id,
    current_uid,
    btrim(p_title),
    nullif(btrim(coalesce(p_purpose, '')), ''),
    p_starts_at,
    p_ends_at,
    'pending'
  ) returning id into booking_id;

  return booking_id;
end;
$function$;

revoke all on function public.book_campus_space(uuid, uuid, uuid, text, text, timestamptz, timestamptz) from public, anon;
grant execute on function public.book_campus_space(uuid, uuid, uuid, text, text, timestamptz, timestamptz) to authenticated;

-- Masked Lost & Found feed RPC (hides private_identifier_hint and pickup_code)
create or replace function public.get_campus_lost_found_feed(
  p_campus_id uuid default null,
  p_kind text default null
)
returns table (
  item_id uuid,
  university_id uuid,
  report_kind text,
  category text,
  title text,
  public_description text,
  building text,
  event_date date,
  status text,
  created_at timestamptz
)
language plpgsql
stable
security definer
set search_path = ''
as $function$
declare
  current_uid uuid := auth.uid();
  target_university_id uuid;
begin
  if current_uid is null then
    raise exception 'Authentication required.' using errcode = '42501';
  end if;

  select m.university_id
    into target_university_id
  from public.university_memberships m
  where m.user_id = current_uid
    and m.status = 'active'
  order by m.is_default desc, m.created_at asc
  limit 1;

  if target_university_id is null then
    return;
  end if;

  return query
  select
    lf.id as item_id,
    lf.university_id,
    lf.report_kind,
    lf.category,
    lf.title,
    lf.public_description,
    lf.building,
    lf.event_date,
    lf.status,
    lf.created_at
  from public.lost_found_items lf
  where lf.university_id = target_university_id
    and lf.status in ('open', 'claim_pending')
    and (p_campus_id is null or lf.campus_id = p_campus_id or lf.campus_id is null)
    and (p_kind is null or lf.report_kind = p_kind)
  order by lf.created_at desc
  limit 60;
end;
$function$;

revoke all on function public.get_campus_lost_found_feed(uuid, text) from public, anon;
grant execute on function public.get_campus_lost_found_feed(uuid, text) to authenticated;