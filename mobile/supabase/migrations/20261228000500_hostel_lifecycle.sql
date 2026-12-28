-- Migration 8: Hostel resident lifecycle (outpasses, room changes, condition handovers, night roll exceptions).
-- Strictly operational (no fees, fines, deposits, or billing columns).

create table if not exists public.hostel_outpasses (
  id uuid primary key default gen_random_uuid(),
  university_id uuid not null references public.universities(id) on delete cascade,
  campus_id uuid references public.campuses(id) on delete set null,
  student_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  hostel_block text not null,
  room text not null,
  pass_type text not null default 'day_outpass',
  reason text not null,
  depart_at timestamptz not null,
  expected_return_at timestamptz not null,
  actual_return_at timestamptz,
  requires_academic_hod_approval boolean not null default false,
  status text not null default 'pending',
  reviewed_by uuid references auth.users(id) on delete set null,
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  constraint outpass_type_valid check (pass_type in ('day_outpass', 'overnight_leave', 'class_hour_leave')),
  constraint outpass_status_valid check (status in ('pending', 'approved', 'rejected', 'checked_out', 'returned', 'overdue')),
  constraint outpass_window_valid check (expected_return_at > depart_at)
);

create index if not exists idx_outpasses_student_status
  on public.hostel_outpasses (university_id, student_id, status, created_at desc);

create table if not exists public.room_change_requests (
  id uuid primary key default gen_random_uuid(),
  university_id uuid not null references public.universities(id) on delete cascade,
  campus_id uuid references public.campuses(id) on delete set null,
  student_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  current_block text not null,
  current_room text not null,
  requested_block text not null,
  requested_room text,
  roommate_impact_note text,
  reason text not null,
  status text not null default 'pending',
  reviewed_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  constraint room_change_status_valid check (status in ('pending', 'approved', 'rejected', 'completed'))
);

create table if not exists public.room_handover_checklists (
  id uuid primary key default gen_random_uuid(),
  university_id uuid not null references public.universities(id) on delete cascade,
  campus_id uuid references public.campuses(id) on delete set null,
  student_id uuid not null references auth.users(id) on delete cascade,
  hostel_block text not null,
  room text not null,
  handover_type text not null default 'checkout',
  keys_returned boolean not null default false,
  furniture_ok boolean not null default true,
  electrical_ok boolean not null default true,
  plumbing_ok boolean not null default true,
  photo_storage_paths text[] not null default '{}'::text[],
  notes text,
  verified_by uuid references auth.users(id) on delete set null,
  verified_at timestamptz,
  created_at timestamptz not null default now(),
  constraint handover_type_valid check (handover_type in ('checkin', 'room_transfer', 'checkout'))
);

create table if not exists public.night_roll_exceptions (
  id uuid primary key default gen_random_uuid(),
  university_id uuid not null references public.universities(id) on delete cascade,
  campus_id uuid references public.campuses(id) on delete set null,
  student_id uuid not null references auth.users(id) on delete cascade,
  hostel_block text not null,
  room text not null,
  roll_date date not null default current_date,
  reason text not null default 'missing_return',
  escalated_to_warden boolean not null default false,
  resolved_at timestamptz,
  notes text,
  logged_by uuid not null default auth.uid() references auth.users(id) on delete restrict,
  created_at timestamptz not null default now(),
  constraint night_roll_reason_valid check (reason in ('missing_return', 'unlogged_absence', 'late_check_in'))
);

alter table public.hostel_outpasses enable row level security;
alter table public.room_change_requests enable row level security;
alter table public.room_handover_checklists enable row level security;
alter table public.night_roll_exceptions enable row level security;

revoke all on public.hostel_outpasses from anon, public;
revoke all on public.room_change_requests from anon, public;
revoke all on public.room_handover_checklists from anon, public;
revoke all on public.night_roll_exceptions from anon, public;

grant select, insert, update on public.hostel_outpasses to authenticated;
grant select, insert, update on public.room_change_requests to authenticated;
grant select, insert, update on public.room_handover_checklists to authenticated;
grant select, insert, update on public.night_roll_exceptions to authenticated;

create policy outpasses_select_scoped
  on public.hostel_outpasses for select to authenticated
  using (
    student_id = auth.uid()
    or rezark_private.has_university_role(university_id, campus_id, array['admin', 'university_operator', 'staff', 'teacher']::text[])
  );

create policy outpasses_insert_own
  on public.hostel_outpasses for insert to authenticated
  with check (student_id = auth.uid());

create policy outpasses_update_scoped
  on public.hostel_outpasses for update to authenticated
  using (
    student_id = auth.uid()
    or rezark_private.has_university_role(university_id, campus_id, array['admin', 'university_operator', 'staff', 'teacher']::text[])
  )
  with check (
    student_id = auth.uid()
    or rezark_private.has_university_role(university_id, campus_id, array['admin', 'university_operator', 'staff', 'teacher']::text[])
  );

create policy room_changes_select_scoped
  on public.room_change_requests for select to authenticated
  using (
    student_id = auth.uid()
    or rezark_private.has_university_role(university_id, campus_id, array['admin', 'university_operator', 'staff']::text[])
  );

create policy room_changes_insert_own
  on public.room_change_requests for insert to authenticated
  with check (student_id = auth.uid());

create policy room_changes_update_operator
  on public.room_change_requests for update to authenticated
  using (
    rezark_private.has_university_role(university_id, campus_id, array['admin', 'university_operator', 'staff']::text[])
  )
  with check (
    rezark_private.has_university_role(university_id, campus_id, array['admin', 'university_operator', 'staff']::text[])
  );

create policy handovers_select_scoped
  on public.room_handover_checklists for select to authenticated
  using (
    student_id = auth.uid()
    or rezark_private.has_university_role(university_id, campus_id, array['admin', 'university_operator', 'staff']::text[])
  );

create policy handovers_manage_operator
  on public.room_handover_checklists for all to authenticated
  using (
    rezark_private.has_university_role(university_id, campus_id, array['admin', 'university_operator', 'staff']::text[])
  )
  with check (
    rezark_private.has_university_role(university_id, campus_id, array['admin', 'university_operator', 'staff']::text[])
  );

create policy night_roll_select_scoped
  on public.night_roll_exceptions for select to authenticated
  using (
    student_id = auth.uid()
    or rezark_private.has_university_role(university_id, campus_id, array['admin', 'university_operator', 'staff']::text[])
  );

create policy night_roll_manage_operator
  on public.night_roll_exceptions for all to authenticated
  using (
    rezark_private.has_university_role(university_id, campus_id, array['admin', 'university_operator', 'staff']::text[])
  )
  with check (
    rezark_private.has_university_role(university_id, campus_id, array['admin', 'university_operator', 'staff']::text[])
  );