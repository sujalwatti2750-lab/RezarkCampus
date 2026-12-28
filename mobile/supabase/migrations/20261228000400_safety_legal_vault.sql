-- Migration 7: Isolated Anti-Ragging & Online-Harassment Vault + AICTE / EVC & Fire-Safety Readiness Vault.

create table if not exists public.anti_ragging_committee_members (
  id uuid primary key default gen_random_uuid(),
  university_id uuid not null references public.universities(id) on delete cascade,
  campus_id uuid references public.campuses(id) on delete set null,
  user_id uuid not null references auth.users(id) on delete cascade,
  committee_role text not null default 'committee_member',
  department_scope text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  constraint anti_ragging_committee_role_valid check (
    committee_role in ('chair', 'squad_lead', 'committee_member', 'counselor_liaison')
  ),
  constraint anti_ragging_committee_unique unique (university_id, user_id)
);

create index if not exists idx_ar_committee_lookup
  on public.anti_ragging_committee_members (university_id, user_id, is_active);

create or replace function rezark_private.is_anti_ragging_committee_member(
  target_university_id uuid,
  target_campus_id uuid default null
)
returns boolean
language sql
stable
security definer
set search_path = ''
as $function$
  select exists (
    select 1
    from public.anti_ragging_committee_members m
    where m.university_id = target_university_id
      and m.user_id = auth.uid()
      and m.is_active = true
      and (
        target_campus_id is null
        or m.campus_id is null
        or m.campus_id = target_campus_id
      )
  );
$function$;

create table if not exists public.anti_ragging_cases (
  id uuid primary key default gen_random_uuid(),
  university_id uuid not null references public.universities(id) on delete cascade,
  campus_id uuid references public.campuses(id) on delete set null,
  reporter_id uuid not null default auth.uid() references auth.users(id) on delete restrict,
  channel text not null default 'in_app',
  incident_type text not null default 'harassment',
  is_penal_offence boolean not null default false,
  helpline_reference text not null default '1800-180-5522',
  accused_department text,
  location_summary text,
  summary text not null,
  evidence_storage_paths text[] not null default '{}'::text[],
  exif_stripped boolean not null default false,
  status text not null default 'filed',
  police_escalation_due_at timestamptz,
  police_reported_at timestamptz,
  committee_minutes_summary text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint ar_cases_channel_valid check (
    channel in ('in_app', 'online_harassment', 'whatsapp_screenshot', 'hostel_patrol')
  ),
  constraint ar_cases_status_valid check (
    status in ('filed', 'squad_review', 'hearing_scheduled', 'escalated_24h', 'resolved', 'closed')
  ),
  constraint ar_cases_summary_len check (length(btrim(summary)) between 10 and 4000)
);

create index if not exists idx_ar_cases_scope_status
  on public.anti_ragging_cases (university_id, status, created_at desc);

create table if not exists public.anti_ragging_undertakings (
  id uuid primary key default gen_random_uuid(),
  university_id uuid not null references public.universities(id) on delete cascade,
  campus_id uuid references public.campuses(id) on delete set null,
  user_id uuid not null references auth.users(id) on delete cascade,
  academic_year text not null,
  hostel_block text,
  external_reference_code text,
  student_signed_at timestamptz,
  parent_signed_at timestamptz,
  status text not null default 'pending',
  updated_at timestamptz not null default now(),
  constraint ar_undertakings_status_valid check (
    status in ('pending', 'student_signed', 'verified', 'expired')
  ),
  constraint ar_undertakings_unique unique (university_id, user_id, academic_year)
);

create table if not exists public.compliance_vault_items (
  id uuid primary key default gen_random_uuid(),
  university_id uuid not null references public.universities(id) on delete cascade,
  campus_id uuid references public.campuses(id) on delete set null,
  framework text not null,
  doc_type text not null,
  title text not null,
  reference_number text,
  storage_path text,
  issued_on date,
  expires_on date,
  status text not null default 'active',
  created_by uuid not null default auth.uid() references auth.users(id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint compliance_framework_valid check (
    framework in ('AICTE_EOA', 'EVC_INSPECTION', 'FIRE_SAFETY_NOC', 'UGC_SAFETY', 'ELECTRICAL_AUDIT')
  ),
  constraint compliance_status_valid check (
    status in ('active', 'expiring_soon', 'expired', 'under_renewal')
  )
);

create index if not exists idx_compliance_vault_expiry
  on public.compliance_vault_items (university_id, expires_on);

create table if not exists public.compliance_drill_logs (
  id uuid primary key default gen_random_uuid(),
  university_id uuid not null references public.universities(id) on delete cascade,
  campus_id uuid references public.campuses(id) on delete set null,
  vault_item_id uuid references public.compliance_vault_items(id) on delete set null,
  drill_type text not null default 'fire_evacuation',
  building text not null,
  conducted_at timestamptz not null default now(),
  participants_count integer,
  evidence_storage_path text,
  notes text,
  recorded_by uuid not null default auth.uid() references auth.users(id) on delete restrict,
  constraint drill_participants_non_neg check (participants_count is null or participants_count >= 0)
);

alter table public.anti_ragging_committee_members enable row level security;
alter table public.anti_ragging_cases enable row level security;
alter table public.anti_ragging_undertakings enable row level security;
alter table public.compliance_vault_items enable row level security;
alter table public.compliance_drill_logs enable row level security;

revoke all on public.anti_ragging_committee_members from anon, public;
revoke all on public.anti_ragging_cases from anon, public;
revoke all on public.anti_ragging_undertakings from anon, public;
revoke all on public.compliance_vault_items from anon, public;
revoke all on public.compliance_drill_logs from anon, public;

grant select, insert, update, delete on public.anti_ragging_committee_members to authenticated;
grant select, insert, update on public.anti_ragging_cases to authenticated;
grant select, insert, update on public.anti_ragging_undertakings to authenticated;
grant select, insert, update, delete on public.compliance_vault_items to authenticated;
grant select, insert, update on public.compliance_drill_logs to authenticated;

-- Committee roster: committee members can read; university admins/operators manage roster
create policy ar_committee_select
  on public.anti_ragging_committee_members
  for select
  to authenticated
  using (
    user_id = auth.uid()
    or rezark_private.is_anti_ragging_committee_member(university_id, campus_id)
    or rezark_private.has_university_role(university_id, campus_id, array['admin', 'university_operator']::text[])
  );

create policy ar_committee_manage
  on public.anti_ragging_committee_members
  for all
  to authenticated
  using (
    rezark_private.has_university_role(university_id, campus_id, array['admin', 'university_operator']::text[])
  )
  with check (
    rezark_private.has_university_role(university_id, campus_id, array['admin', 'university_operator']::text[])
  );

-- Anti-ragging cases: STRICTLY reporter OR anti-ragging committee (never general admin/staff)
create policy ar_cases_select_isolated
  on public.anti_ragging_cases
  for select
  to authenticated
  using (
    reporter_id = auth.uid()
    or rezark_private.is_anti_ragging_committee_member(university_id, campus_id)
  );

create policy ar_cases_insert_member
  on public.anti_ragging_cases
  for insert
  to authenticated
  with check (
    reporter_id = auth.uid()
    and rezark_private.has_university_role(
      university_id,
      campus_id,
      array['student', 'professional', 'teacher', 'staff', 'university_operator', 'admin']::text[]
    )
  );

create policy ar_cases_update_committee
  on public.anti_ragging_cases
  for update
  to authenticated
  using (
    rezark_private.is_anti_ragging_committee_member(university_id, campus_id)
  )
  with check (
    rezark_private.is_anti_ragging_committee_member(university_id, campus_id)
  );

-- Undertakings: own record or committee/operator read
create policy ar_undertakings_select
  on public.anti_ragging_undertakings
  for select
  to authenticated
  using (
    user_id = auth.uid()
    or rezark_private.is_anti_ragging_committee_member(university_id, campus_id)
    or rezark_private.has_university_role(university_id, campus_id, array['admin', 'university_operator']::text[])
  );

create policy ar_undertakings_upsert_own
  on public.anti_ragging_undertakings
  for insert
  to authenticated
  with check (user_id = auth.uid());

create policy ar_undertakings_update_scoped
  on public.anti_ragging_undertakings
  for update
  to authenticated
  using (
    user_id = auth.uid()
    or rezark_private.is_anti_ragging_committee_member(university_id, campus_id)
    or rezark_private.has_university_role(university_id, campus_id, array['admin', 'university_operator']::text[])
  )
  with check (
    user_id = auth.uid()
    or rezark_private.is_anti_ragging_committee_member(university_id, campus_id)
    or rezark_private.has_university_role(university_id, campus_id, array['admin', 'university_operator']::text[])
  );

-- Compliance vault & drill logs: scoped to university operators/admins/committee
create policy compliance_vault_select
  on public.compliance_vault_items
  for select
  to authenticated
  using (
    rezark_private.has_platform_access(university_id, 'read')
    or rezark_private.is_anti_ragging_committee_member(university_id, campus_id)
    or rezark_private.has_university_role(university_id, campus_id, array['admin', 'university_operator', 'staff']::text[])
  );

create policy compliance_vault_manage
  on public.compliance_vault_items
  for all
  to authenticated
  using (
    rezark_private.has_platform_access(university_id, 'manage')
    or rezark_private.has_university_role(university_id, campus_id, array['admin', 'university_operator']::text[])
  )
  with check (
    rezark_private.has_platform_access(university_id, 'manage')
    or rezark_private.has_university_role(university_id, campus_id, array['admin', 'university_operator']::text[])
  );

create policy compliance_drills_select
  on public.compliance_drill_logs
  for select
  to authenticated
  using (
    rezark_private.has_platform_access(university_id, 'read')
    or rezark_private.is_anti_ragging_committee_member(university_id, campus_id)
    or rezark_private.has_university_role(university_id, campus_id, array['admin', 'university_operator', 'staff']::text[])
  );

create policy compliance_drills_insert
  on public.compliance_drill_logs
  for insert
  to authenticated
  with check (
    recorded_by = auth.uid()
    and (
      rezark_private.has_platform_access(university_id, 'manage')
      or rezark_private.has_university_role(university_id, campus_id, array['admin', 'university_operator', 'staff']::text[])
    )
  );

create or replace function public.report_anti_ragging_case(
  p_university_id uuid,
  p_campus_id uuid default null,
  p_channel text default 'in_app',
  p_incident_type text default 'harassment',
  p_is_penal_offence boolean default false,
  p_accused_department text default null,
  p_location_summary text default null,
  p_summary text default '',
  p_evidence_storage_paths text[] default '{}'::text[],
  p_exif_stripped boolean default false
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $function$
declare
  current_uid uuid := auth.uid();
  case_id uuid;
  due_at timestamptz;
begin
  if current_uid is null then
    raise exception 'Authentication required.' using errcode = '42501';
  end if;

  if not rezark_private.has_university_role(
    p_university_id,
    p_campus_id,
    array['student', 'professional', 'teacher', 'staff', 'university_operator', 'admin']::text[]
  ) then
    raise exception 'Active university membership required.' using errcode = '42501';
  end if;

  if length(btrim(coalesce(p_summary, ''))) < 10 then
    raise exception 'Summary must be at least 10 characters.' using errcode = '22023';
  end if;

  due_at := case when coalesce(p_is_penal_offence, false) then now() + interval '24 hours' else null end;

  insert into public.anti_ragging_cases (
    university_id,
    campus_id,
    reporter_id,
    channel,
    incident_type,
    is_penal_offence,
    accused_department,
    location_summary,
    summary,
    evidence_storage_paths,
    exif_stripped,
    status,
    police_escalation_due_at
  ) values (
    p_university_id,
    p_campus_id,
    current_uid,
    coalesce(nullif(btrim(p_channel), ''), 'in_app'),
    coalesce(nullif(btrim(p_incident_type), ''), 'harassment'),
    coalesce(p_is_penal_offence, false),
    nullif(btrim(coalesce(p_accused_department, '')), ''),
    nullif(btrim(coalesce(p_location_summary, '')), ''),
    btrim(p_summary),
    coalesce(p_evidence_storage_paths, '{}'::text[]),
    coalesce(p_exif_stripped, false),
    case when coalesce(p_is_penal_offence, false) then 'escalated_24h' else 'filed' end,
    due_at
  )
  returning id into case_id;

  return case_id;
end;
$function$;

revoke all on function public.report_anti_ragging_case(uuid, uuid, text, text, boolean, text, text, text, text[], boolean) from public, anon;
grant execute on function public.report_anti_ragging_case(uuid, uuid, text, text, boolean, text, text, text, text[], boolean) to authenticated;