-- Migration 4: Governance (DPDP consent), QR campus assets, planned downtime announcements,
-- request upvotes, and offline idempotency support.

-- 1. QR-scannable campus assets / locations
create table if not exists public.campus_assets (
  id uuid primary key default gen_random_uuid(),
  university_id uuid not null references public.universities(id) on delete cascade,
  campus_id uuid references public.campuses(id) on delete set null,
  default_service_id uuid references public.services(id) on delete set null,
  qr_code text not null,
  asset_name text not null,
  building text not null,
  room text,
  category text,
  is_active boolean not null default true,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint campus_assets_qr_code_not_blank check (length(btrim(qr_code)) >= 3),
  constraint campus_assets_name_not_blank check (length(btrim(asset_name)) >= 2),
  constraint campus_assets_building_not_blank check (length(btrim(building)) >= 1),
  constraint campus_assets_university_qr_unique unique (university_id, qr_code)
);

create index if not exists idx_campus_assets_university_active
  on public.campus_assets (university_id, is_active);

-- 2. Add offline idempotency key and optional QR asset link to service_requests
alter table public.service_requests
  add column if not exists client_request_id uuid,
  add column if not exists asset_id uuid references public.campus_assets(id) on delete set null;

create unique index if not exists idx_service_requests_client_idempotency
  on public.service_requests (university_id, student_id, client_request_id)
  where client_request_id is not null;

-- 3. Planned downtime & campus operational announcements
create table if not exists public.campus_announcements (
  id uuid primary key default gen_random_uuid(),
  university_id uuid not null references public.universities(id) on delete cascade,
  campus_id uuid references public.campuses(id) on delete set null,
  title text not null,
  body text not null,
  severity text not null default 'info',
  affected_area text,
  starts_at timestamptz not null default now(),
  ends_at timestamptz,
  is_active boolean not null default true,
  created_by uuid not null default auth.uid() references auth.users(id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint campus_announcements_title_not_blank check (length(btrim(title)) between 3 and 160),
  constraint campus_announcements_body_not_blank check (length(btrim(body)) between 5 and 2000),
  constraint campus_announcements_severity_valid check (severity in ('info', 'warning', 'outage'))
);

create index if not exists idx_campus_announcements_active
  on public.campus_announcements (university_id, is_active, starts_at desc);

-- 4. DPDP Act explicit consent ledger
create table if not exists public.consent_records (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  university_id uuid references public.universities(id) on delete set null,
  policy_version text not null,
  purpose text not null,
  granted boolean not null,
  granted_at timestamptz not null default now(),
  revoked_at timestamptz,
  metadata jsonb not null default '{}'::jsonb,
  constraint consent_records_policy_not_blank check (length(btrim(policy_version)) >= 2),
  constraint consent_records_purpose_not_blank check (length(btrim(purpose)) >= 2)
);

create index if not exists idx_consent_records_user_policy
  on public.consent_records (user_id, policy_version, granted_at desc);

-- 5. Shared-issue upvotes (deflect duplicate tickets)
create table if not exists public.request_upvotes (
  id uuid primary key default gen_random_uuid(),
  university_id uuid not null references public.universities(id) on delete cascade,
  request_id uuid not null references public.service_requests(id) on delete cascade,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  constraint request_upvotes_unique_user unique (request_id, user_id)
);

create index if not exists idx_request_upvotes_request
  on public.request_upvotes (request_id);

-- 6. Enable RLS on all new tables
alter table public.campus_assets enable row level security;
alter table public.campus_announcements enable row level security;
alter table public.consent_records enable row level security;
alter table public.request_upvotes enable row level security;

-- Table grants (RLS enforces row-level authorization)
revoke all on public.campus_assets from anon, public;
revoke all on public.campus_announcements from anon, public;
revoke all on public.consent_records from anon, public;
revoke all on public.request_upvotes from anon, public;

grant select, insert, update, delete on public.campus_assets to authenticated;
grant select, insert, update, delete on public.campus_announcements to authenticated;
grant select, insert, update on public.consent_records to authenticated;
grant select, insert, delete on public.request_upvotes to authenticated;

-- 7. RLS policies: campus_assets
create policy campus_assets_select_member
  on public.campus_assets
  for select
  to authenticated
  using (
    rezark_private.has_platform_access(university_id, 'read')
    or rezark_private.has_university_role(
      university_id,
      campus_id,
      array['student', 'professional', 'admin', 'university_operator', 'staff', 'teacher']::text[]
    )
  );

create policy campus_assets_manage_operator
  on public.campus_assets
  for all
  to authenticated
  using (
    rezark_private.has_platform_access(university_id, 'manage')
    or rezark_private.has_university_role(
      university_id,
      campus_id,
      array['admin', 'university_operator', 'staff']::text[]
    )
  )
  with check (
    rezark_private.has_platform_access(university_id, 'manage')
    or rezark_private.has_university_role(
      university_id,
      campus_id,
      array['admin', 'university_operator', 'staff']::text[]
    )
  );

-- 8. RLS policies: campus_announcements
create policy campus_announcements_select_member
  on public.campus_announcements
  for select
  to authenticated
  using (
    rezark_private.has_platform_access(university_id, 'read')
    or rezark_private.has_university_role(
      university_id,
      campus_id,
      array['admin', 'university_operator', 'staff']::text[]
    )
    or (
      is_active = true
      and (ends_at is null or ends_at > now())
      and rezark_private.has_university_role(
        university_id,
        campus_id,
        array['student', 'professional', 'teacher']::text[]
      )
    )
  );

create policy campus_announcements_manage_operator
  on public.campus_announcements
  for all
  to authenticated
  using (
    rezark_private.has_platform_access(university_id, 'manage')
    or rezark_private.has_university_role(
      university_id,
      campus_id,
      array['admin', 'university_operator', 'staff']::text[]
    )
  )
  with check (
    rezark_private.has_platform_access(university_id, 'manage')
    or rezark_private.has_university_role(
      university_id,
      campus_id,
      array['admin', 'university_operator', 'staff']::text[]
    )
  );

-- 9. RLS policies: consent_records
create policy consent_records_select_own_or_admin
  on public.consent_records
  for select
  to authenticated
  using (
    user_id = auth.uid()
    or (
      university_id is not null
      and (
        rezark_private.has_platform_access(university_id, 'read')
        or rezark_private.has_university_role(
          university_id,
          null,
          array['admin', 'university_operator']::text[]
        )
      )
    )
  );

create policy consent_records_insert_own
  on public.consent_records
  for insert
  to authenticated
  with check (user_id = auth.uid());

create policy consent_records_update_own
  on public.consent_records
  for update
  to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

-- 10. RLS policies: request_upvotes
create policy request_upvotes_select_scoped
  on public.request_upvotes
  for select
  to authenticated
  using (
    user_id = auth.uid()
    or rezark_private.has_platform_access(university_id, 'read')
    or rezark_private.has_university_role(
      university_id,
      null,
      array['admin', 'university_operator', 'staff']::text[]
    )
  );

create policy request_upvotes_insert_member
  on public.request_upvotes
  for insert
  to authenticated
  with check (
    user_id = auth.uid()
    and rezark_private.has_university_role(
      university_id,
      null,
      array['student', 'professional', 'admin', 'university_operator', 'staff', 'teacher']::text[]
    )
  );

create policy request_upvotes_delete_own
  on public.request_upvotes
  for delete
  to authenticated
  using (user_id = auth.uid());

-- 11. Trusted RPC for recording explicit DPDP consent
create or replace function public.record_user_consent(
  p_policy_version text,
  p_purpose text,
  p_granted boolean,
  p_university_id uuid default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $function$
declare
  current_uid uuid := auth.uid();
  resolved_university_id uuid := p_university_id;
  record_id uuid;
begin
  if current_uid is null then
    raise exception 'Authentication required.' using errcode = '42501';
  end if;

  if length(btrim(coalesce(p_policy_version, ''))) < 2 then
    raise exception 'Policy version is required.' using errcode = '22023';
  end if;

  if length(btrim(coalesce(p_purpose, ''))) < 2 then
    raise exception 'Consent purpose is required.' using errcode = '22023';
  end if;

  if resolved_university_id is null then
    select m.university_id into resolved_university_id
    from public.university_memberships m
    where m.user_id = current_uid and m.status = 'active'
    order by m.is_default desc, m.created_at asc
    limit 1;
  end if;

  insert into public.consent_records (
    user_id,
    university_id,
    policy_version,
    purpose,
    granted,
    granted_at,
    revoked_at
  ) values (
    current_uid,
    resolved_university_id,
    btrim(p_policy_version),
    btrim(p_purpose),
    p_granted,
    now(),
    case when p_granted then null else now() end
  )
  returning id into record_id;

  return record_id;
end;
$function$;

revoke all on function public.record_user_consent(text, text, boolean, uuid) from public, anon;
grant execute on function public.record_user_consent(text, text, boolean, uuid) to authenticated;