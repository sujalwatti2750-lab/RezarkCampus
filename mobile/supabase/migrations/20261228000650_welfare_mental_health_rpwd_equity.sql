-- Migration 9: Confidential Mental Health Compliance Hub, Accessibility/RPwD Fast-Track, and Modular Equity Grievance Lane.

create table if not exists public.counselor_roster (
  id uuid primary key default gen_random_uuid(),
  university_id uuid not null references public.universities(id) on delete cascade,
  campus_id uuid references public.campuses(id) on delete set null,
  user_id uuid not null references auth.users(id) on delete cascade,
  counselor_role text not null default 'counselor',
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  constraint counselor_role_valid check (
    counselor_role in ('counselor', 'clinical_lead', 'peer_coordinator')
  ),
  constraint counselor_roster_unique unique (university_id, user_id)
);

create or replace function rezark_private.is_campus_counselor(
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
    from public.counselor_roster c
    where c.university_id = target_university_id
      and c.user_id = auth.uid()
      and c.is_active = true
      and (
        target_campus_id is null
        or c.campus_id is null
        or c.campus_id = target_campus_id
      )
  );
$function$;

create table if not exists public.mentor_assignments (
  id uuid primary key default gen_random_uuid(),
  university_id uuid not null references public.universities(id) on delete cascade,
  campus_id uuid references public.campuses(id) on delete set null,
  mentor_user_id uuid not null references auth.users(id) on delete cascade,
  student_user_id uuid not null references auth.users(id) on delete cascade,
  mentor_type text not null default 'faculty_mentor',
  status text not null default 'active',
  created_at timestamptz not null default now(),
  constraint mentor_type_valid check (mentor_type in ('faculty_mentor', 'peer_supporter')),
  constraint mentor_status_valid check (status in ('active', 'inactive')),
  constraint mentor_pair_unique unique (university_id, mentor_user_id, student_user_id)
);

create table if not exists public.counseling_bookings (
  id uuid primary key default gen_random_uuid(),
  university_id uuid not null references public.universities(id) on delete cascade,
  campus_id uuid references public.campuses(id) on delete set null,
  student_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  counselor_id uuid references auth.users(id) on delete set null,
  preferred_slot_at timestamptz not null,
  session_mode text not null default 'in_person',
  is_urgent_distress boolean not null default false,
  helpline_reference text not null default '14416',
  status text not null default 'requested',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint counseling_mode_valid check (session_mode in ('in_person', 'tele_session', 'mentor_checkin')),
  constraint counseling_status_valid check (status in ('requested', 'confirmed', 'completed', 'cancelled'))
);

create index if not exists idx_counseling_bookings_scope
  on public.counseling_bookings (university_id, status, preferred_slot_at desc);

-- Strictly separated clinical notes: invisible to general admins/wardens
create table if not exists public.counseling_notes_private (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null unique references public.counseling_bookings(id) on delete cascade,
  university_id uuid not null references public.universities(id) on delete cascade,
  campus_id uuid references public.campuses(id) on delete set null,
  counselor_id uuid not null default auth.uid() references auth.users(id) on delete restrict,
  clinical_summary text not null,
  risk_level text not null default 'routine',
  destroy_after_date date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint counseling_risk_valid check (risk_level in ('routine', 'elevated', 'urgent'))
);

create table if not exists public.gatekeeper_trainings (
  id uuid primary key default gen_random_uuid(),
  university_id uuid not null references public.universities(id) on delete cascade,
  campus_id uuid references public.campuses(id) on delete set null,
  staff_user_id uuid not null references auth.users(id) on delete cascade,
  staff_category text not null default 'faculty',
  training_title text not null,
  completed_on date not null,
  valid_until date,
  recorded_by uuid not null default auth.uid() references auth.users(id) on delete restrict,
  created_at timestamptz not null default now(),
  constraint gatekeeper_category_valid check (
    staff_category in ('faculty', 'non_teaching', 'warden', 'peer_supporter')
  )
);

create table if not exists public.accessibility_requests (
  id uuid primary key default gen_random_uuid(),
  university_id uuid not null references public.universities(id) on delete cascade,
  campus_id uuid references public.campuses(id) on delete set null,
  requester_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  category text not null,
  building text not null,
  room text,
  title text not null,
  description text not null,
  photo_storage_paths text[] not null default '{}'::text[],
  priority text not null default 'normal',
  status text not null default 'submitted',
  linked_service_request_id uuid references public.service_requests(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint rpwd_category_valid check (
    category in (
      'physical_ramp_lift',
      'accessible_washroom',
      'tactile_signage',
      'digital_access',
      'exam_scribe_extra_time',
      'other'
    )
  ),
  constraint rpwd_priority_valid check (priority in ('normal', 'urgent')),
  constraint rpwd_status_valid check (status in ('submitted', 'assigned', 'in_progress', 'resolved', 'closed'))
);

create table if not exists public.equity_committee_members (
  id uuid primary key default gen_random_uuid(),
  university_id uuid not null references public.universities(id) on delete cascade,
  campus_id uuid references public.campuses(id) on delete set null,
  user_id uuid not null references auth.users(id) on delete cascade,
  committee_role text not null default 'member',
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  constraint equity_role_valid check (committee_role in ('chair', 'member', 'ombudsperson_liaison')),
  constraint equity_committee_unique unique (university_id, user_id)
);

create or replace function rezark_private.is_equity_committee_member(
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
    from public.equity_committee_members e
    where e.university_id = target_university_id
      and e.user_id = auth.uid()
      and e.is_active = true
      and (
        target_campus_id is null
        or e.campus_id is null
        or e.campus_id = target_campus_id
      )
  );
$function$;

create table if not exists public.equity_cases (
  id uuid primary key default gen_random_uuid(),
  university_id uuid not null references public.universities(id) on delete cascade,
  campus_id uuid references public.campuses(id) on delete set null,
  reporter_id uuid not null default auth.uid() references auth.users(id) on delete restrict,
  grievance_category text not null,
  summary text not null,
  status text not null default 'filed',
  ombudsperson_referred_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint equity_status_valid check (
    status in ('filed', 'committee_review', 'hearing', 'ombudsperson_handoff', 'resolved', 'closed')
  ),
  constraint equity_summary_len check (length(btrim(summary)) between 10 and 4000)
);

create table if not exists public.equity_minutes_private (
  id uuid primary key default gen_random_uuid(),
  case_id uuid not null references public.equity_cases(id) on delete cascade,
  university_id uuid not null references public.universities(id) on delete cascade,
  campus_id uuid references public.campuses(id) on delete set null,
  meeting_date date not null default current_date,
  minutes_summary text not null,
  recorded_by uuid not null default auth.uid() references auth.users(id) on delete restrict,
  created_at timestamptz not null default now()
);

alter table public.counselor_roster enable row level security;
alter table public.mentor_assignments enable row level security;
alter table public.counseling_bookings enable row level security;
alter table public.counseling_notes_private enable row level security;
alter table public.gatekeeper_trainings enable row level security;
alter table public.accessibility_requests enable row level security;
alter table public.equity_committee_members enable row level security;
alter table public.equity_cases enable row level security;
alter table public.equity_minutes_private enable row level security;

revoke all on public.counselor_roster from anon, public;
revoke all on public.mentor_assignments from anon, public;
revoke all on public.counseling_bookings from anon, public;
revoke all on public.counseling_notes_private from anon, public;
revoke all on public.gatekeeper_trainings from anon, public;
revoke all on public.accessibility_requests from anon, public;
revoke all on public.equity_committee_members from anon, public;
revoke all on public.equity_cases from anon, public;
revoke all on public.equity_minutes_private from anon, public;

grant select, insert, update, delete on public.counselor_roster to authenticated;
grant select, insert, update, delete on public.mentor_assignments to authenticated;
grant select, insert, update on public.counseling_bookings to authenticated;
grant select, insert, update on public.counseling_notes_private to authenticated;
grant select, insert, update on public.gatekeeper_trainings to authenticated;
grant select, insert, update on public.accessibility_requests to authenticated;
grant select, insert, update, delete on public.equity_committee_members to authenticated;
grant select, insert, update on public.equity_cases to authenticated;
grant select, insert, update on public.equity_minutes_private to authenticated;

-- Counselor roster policies
create policy counselor_roster_select on public.counselor_roster for select to authenticated
  using (
    user_id = auth.uid()
    or rezark_private.is_campus_counselor(university_id, campus_id)
    or rezark_private.has_university_role(university_id, campus_id, array['admin', 'university_operator']::text[])
  );

create policy counselor_roster_manage on public.counselor_roster for all to authenticated
  using (rezark_private.has_university_role(university_id, campus_id, array['admin', 'university_operator']::text[]))
  with check (rezark_private.has_university_role(university_id, campus_id, array['admin', 'university_operator']::text[]));

-- Mentor assignment policies (supports teacher role as faculty mentor)
create policy mentor_assignments_select on public.mentor_assignments for select to authenticated
  using (
    student_user_id = auth.uid()
    or mentor_user_id = auth.uid()
    or rezark_private.is_campus_counselor(university_id, campus_id)
    or rezark_private.has_university_role(university_id, campus_id, array['admin', 'university_operator']::text[])
  );

create policy mentor_assignments_manage on public.mentor_assignments for all to authenticated
  using (
    rezark_private.is_campus_counselor(university_id, campus_id)
    or rezark_private.has_university_role(university_id, campus_id, array['admin', 'university_operator']::text[])
  )
  with check (
    rezark_private.is_campus_counselor(university_id, campus_id)
    or rezark_private.has_university_role(university_id, campus_id, array['admin', 'university_operator']::text[])
  );

-- Counseling bookings: strictly student + campus counselors (never general admin)
create policy counseling_bookings_select on public.counseling_bookings for select to authenticated
  using (
    student_id = auth.uid()
    or counselor_id = auth.uid()
    or rezark_private.is_campus_counselor(university_id, campus_id)
  );

create policy counseling_bookings_insert on public.counseling_bookings for insert to authenticated
  with check (student_id = auth.uid());

create policy counseling_bookings_update on public.counseling_bookings for update to authenticated
  using (
    student_id = auth.uid()
    or counselor_id = auth.uid()
    or rezark_private.is_campus_counselor(university_id, campus_id)
  )
  with check (
    student_id = auth.uid()
    or counselor_id = auth.uid()
    or rezark_private.is_campus_counselor(university_id, campus_id)
  );

-- Clinical notes: strictly assigned counselor only
create policy counseling_notes_strict on public.counseling_notes_private for all to authenticated
  using (
    counselor_id = auth.uid()
    and rezark_private.is_campus_counselor(university_id, campus_id)
  )
  with check (
    counselor_id = auth.uid()
    and rezark_private.is_campus_counselor(university_id, campus_id)
  );

-- Gatekeeper training logs
create policy gatekeeper_trainings_select on public.gatekeeper_trainings for select to authenticated
  using (
    staff_user_id = auth.uid()
    or rezark_private.is_campus_counselor(university_id, campus_id)
    or rezark_private.has_university_role(university_id, campus_id, array['admin', 'university_operator']::text[])
  );

create policy gatekeeper_trainings_manage on public.gatekeeper_trainings for all to authenticated
  using (
    rezark_private.is_campus_counselor(university_id, campus_id)
    or rezark_private.has_university_role(university_id, campus_id, array['admin', 'university_operator']::text[])
  )
  with check (
    rezark_private.is_campus_counselor(university_id, campus_id)
    or rezark_private.has_university_role(university_id, campus_id, array['admin', 'university_operator']::text[])
  );

-- RPwD Accessibility fast-track
create policy rpwd_select on public.accessibility_requests for select to authenticated
  using (
    requester_id = auth.uid()
    or rezark_private.is_equity_committee_member(university_id, campus_id)
    or rezark_private.has_university_role(university_id, campus_id, array['admin', 'university_operator', 'staff']::text[])
  );

create policy rpwd_insert on public.accessibility_requests for insert to authenticated
  with check (requester_id = auth.uid());

create policy rpwd_update on public.accessibility_requests for update to authenticated
  using (
    requester_id = auth.uid()
    or rezark_private.is_equity_committee_member(university_id, campus_id)
    or rezark_private.has_university_role(university_id, campus_id, array['admin', 'university_operator', 'staff']::text[])
  )
  with check (
    requester_id = auth.uid()
    or rezark_private.is_equity_committee_member(university_id, campus_id)
    or rezark_private.has_university_role(university_id, campus_id, array['admin', 'university_operator', 'staff']::text[])
  );

-- Equity committee & isolated grievance cases
create policy equity_committee_select on public.equity_committee_members for select to authenticated
  using (
    user_id = auth.uid()
    or rezark_private.is_equity_committee_member(university_id, campus_id)
    or rezark_private.has_university_role(university_id, campus_id, array['admin', 'university_operator']::text[])
  );

create policy equity_committee_manage on public.equity_committee_members for all to authenticated
  using (rezark_private.has_university_role(university_id, campus_id, array['admin', 'university_operator']::text[]))
  with check (rezark_private.has_university_role(university_id, campus_id, array['admin', 'university_operator']::text[]));

create policy equity_cases_select_isolated on public.equity_cases for select to authenticated
  using (
    reporter_id = auth.uid()
    or rezark_private.is_equity_committee_member(university_id, campus_id)
  );

create policy equity_cases_insert on public.equity_cases for insert to authenticated
  with check (reporter_id = auth.uid());

create policy equity_cases_update_committee on public.equity_cases for update to authenticated
  using (rezark_private.is_equity_committee_member(university_id, campus_id))
  with check (rezark_private.is_equity_committee_member(university_id, campus_id));

create policy equity_minutes_committee_only on public.equity_minutes_private for all to authenticated
  using (rezark_private.is_equity_committee_member(university_id, campus_id))
  with check (rezark_private.is_equity_committee_member(university_id, campus_id));

-- Anonymised compliance rollup RPC for admins/operators (zero clinical PII)
create or replace function public.get_welfare_compliance_summary(p_university_id uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $function$
declare
  bookings_total bigint;
  active_mentors bigint;
  trained_staff bigint;
  open_rpwd bigint;
  open_equity bigint;
begin
  if auth.uid() is null then
    raise exception 'Authentication required.' using errcode = '42501';
  end if;

  if not (
    rezark_private.has_university_role(p_university_id, null, array['admin', 'university_operator']::text[])
    or rezark_private.is_campus_counselor(p_university_id, null)
    or rezark_private.is_equity_committee_member(p_university_id, null)
  ) then
    raise exception 'Insufficient permissions.' using errcode = '42501';
  end if;

  select count(*) into bookings_total from public.counseling_bookings where university_id = p_university_id;
  select count(distinct mentor_user_id) into active_mentors from public.mentor_assignments where university_id = p_university_id and status = 'active';
  select count(distinct staff_user_id) into trained_staff from public.gatekeeper_trainings where university_id = p_university_id and (valid_until is null or valid_until >= current_date);
  select count(*) into open_rpwd from public.accessibility_requests where university_id = p_university_id and status in ('submitted', 'assigned', 'in_progress');
  select count(*) into open_equity from public.equity_cases where university_id = p_university_id and status in ('filed', 'committee_review', 'hearing', 'ombudsperson_handoff');

  return jsonb_build_object(
    'counseling_bookings_total', bookings_total,
    'active_mentors', active_mentors,
    'trained_gatekeepers', trained_staff,
    'open_accessibility_barriers', open_rpwd,
    'open_equity_cases', open_equity
  );
end;
$function$;

revoke all on function public.get_welfare_compliance_summary(uuid) from public, anon;
grant execute on function public.get_welfare_compliance_summary(uuid) to authenticated;