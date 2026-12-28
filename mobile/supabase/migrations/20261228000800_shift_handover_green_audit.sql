-- Migration 11: Shift-Handover Accountability Logs and NAAC Green / Energy Audit Logbook (Criterion VII).
-- Strictly operational (no payroll, wage, or contractor payout fields).

create table if not exists public.shift_handovers (
  id uuid primary key default gen_random_uuid(),
  university_id uuid not null references public.universities(id) on delete cascade,
  campus_id uuid references public.campuses(id) on delete set null,
  crew_domain text not null default 'maintenance',
  shift_label text not null default 'evening',
  building text not null,
  handed_over_by uuid not null default auth.uid() references auth.users(id) on delete restrict,
  accepted_by uuid references auth.users(id) on delete set null,
  open_urgent_count integer not null default 0,
  keys_handed_over_note text,
  incident_summary text not null,
  inspection_photo_paths text[] not null default '{}'::text[],
  status text not null default 'submitted',
  started_at timestamptz not null default now(),
  ended_at timestamptz,
  created_at timestamptz not null default now(),
  constraint shift_domain_valid check (crew_domain in ('housekeeping', 'security', 'maintenance', 'hostel_desk')),
  constraint shift_label_valid check (shift_label in ('morning', 'evening', 'night')),
  constraint shift_status_valid check (status in ('submitted', 'acknowledged')),
  constraint shift_urgent_non_neg check (open_urgent_count >= 0)
);

create table if not exists public.utility_readings (
  id uuid primary key default gen_random_uuid(),
  university_id uuid not null references public.universities(id) on delete cascade,
  campus_id uuid references public.campuses(id) on delete set null,
  building text not null,
  reading_type text not null,
  reading_value numeric(12,2) not null,
  unit text not null,
  reading_date date not null default current_date,
  notes text,
  recorded_by uuid not null default auth.uid() references auth.users(id) on delete restrict,
  created_at timestamptz not null default now(),
  constraint utility_type_valid check (
    reading_type in (
      'electricity_kwh',
      'generator_diesel_liters',
      'water_kl',
      'segregated_waste_kg',
      'ewaste_pickup_kg',
      'led_fixtures_count'
    )
  ),
  constraint utility_val_non_neg check (reading_value >= 0)
);

create table if not exists public.waste_spotting_logs (
  id uuid primary key default gen_random_uuid(),
  university_id uuid not null references public.universities(id) on delete cascade,
  campus_id uuid references public.campuses(id) on delete set null,
  reported_by uuid not null default auth.uid() references auth.users(id) on delete cascade,
  waste_type text not null,
  building text not null,
  room text,
  notes text,
  photo_storage_path text,
  status text not null default 'open',
  resolved_by uuid references auth.users(id) on delete set null,
  resolved_at timestamptz,
  created_at timestamptz not null default now(),
  constraint waste_type_valid check (
    waste_type in ('overflowing_tank', 'leaking_valve', 'idle_ac_lights', 'unsegregated_waste', 'other')
  ),
  constraint waste_status_valid check (status in ('open', 'acknowledged', 'resolved'))
);

alter table public.shift_handovers enable row level security;
alter table public.utility_readings enable row level security;
alter table public.waste_spotting_logs enable row level security;

revoke all on public.shift_handovers from anon, public;
revoke all on public.utility_readings from anon, public;
revoke all on public.waste_spotting_logs from anon, public;

grant select, insert, update on public.shift_handovers to authenticated;
grant select, insert, update on public.utility_readings to authenticated;
grant select, insert, update on public.waste_spotting_logs to authenticated;

create policy shift_handovers_select on public.shift_handovers for select to authenticated
  using (
    handed_over_by = auth.uid()
    or accepted_by = auth.uid()
    or rezark_private.has_university_role(university_id, campus_id, array['admin', 'university_operator', 'staff', 'professional']::text[])
  );

create policy shift_handovers_insert on public.shift_handovers for insert to authenticated
  with check (
    handed_over_by = auth.uid()
    and rezark_private.has_university_role(university_id, campus_id, array['admin', 'university_operator', 'staff', 'professional']::text[])
  );

create policy shift_handovers_update on public.shift_handovers for update to authenticated
  using (
    handed_over_by = auth.uid()
    or rezark_private.has_university_role(university_id, campus_id, array['admin', 'university_operator', 'staff', 'professional']::text[])
  )
  with check (
    handed_over_by = auth.uid()
    or rezark_private.has_university_role(university_id, campus_id, array['admin', 'university_operator', 'staff', 'professional']::text[])
  );

create policy utility_readings_select on public.utility_readings for select to authenticated
  using (
    rezark_private.has_university_role(university_id, campus_id, array['admin', 'university_operator', 'staff', 'teacher']::text[])
  );

create policy utility_readings_manage on public.utility_readings for all to authenticated
  using (rezark_private.has_university_role(university_id, campus_id, array['admin', 'university_operator', 'staff']::text[]))
  with check (rezark_private.has_university_role(university_id, campus_id, array['admin', 'university_operator', 'staff']::text[]));

create policy waste_spotting_select on public.waste_spotting_logs for select to authenticated
  using (
    reported_by = auth.uid()
    or rezark_private.has_university_role(university_id, campus_id, array['admin', 'university_operator', 'staff', 'professional']::text[])
  );

create policy waste_spotting_insert on public.waste_spotting_logs for insert to authenticated
  with check (reported_by = auth.uid());

create policy waste_spotting_update on public.waste_spotting_logs for update to authenticated
  using (rezark_private.has_university_role(university_id, campus_id, array['admin', 'university_operator', 'staff', 'professional']::text[]))
  with check (rezark_private.has_university_role(university_id, campus_id, array['admin', 'university_operator', 'staff', 'professional']::text[]));

create or replace function public.get_naac_criterion_vii_summary(
  p_university_id uuid,
  p_from_date date default null,
  p_to_date date default null
)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $function$
declare
  totals_by_metric jsonb;
  open_waste bigint;
  resolved_waste bigint;
begin
  if auth.uid() is null then
    raise exception 'Authentication required.' using errcode = '42501';
  end if;

  if not rezark_private.has_university_role(p_university_id, null, array['admin', 'university_operator', 'staff', 'teacher']::text[]) then
    raise exception 'Insufficient permissions.' using errcode = '42501';
  end if;

  select coalesce(jsonb_object_agg(reading_type, metric_total), '{}'::jsonb)
    into totals_by_metric
  from (
    select reading_type, sum(reading_value) as metric_total
    from public.utility_readings
    where university_id = p_university_id
      and (p_from_date is null or reading_date >= p_from_date)
      and (p_to_date is null or reading_date <= p_to_date)
    group by reading_type
  ) grouped;

  select count(*) into open_waste
  from public.waste_spotting_logs
  where university_id = p_university_id and status in ('open', 'acknowledged');

  select count(*) into resolved_waste
  from public.waste_spotting_logs
  where university_id = p_university_id and status = 'resolved';

  return jsonb_build_object(
    'utility_totals', totals_by_metric,
    'open_waste_flags', open_waste,
    'resolved_waste_flags', resolved_waste
  );
end;
$function$;

revoke all on function public.get_naac_criterion_vii_summary(uuid, date, date) from public, anon;
grant execute on function public.get_naac_criterion_vii_summary(uuid, date, date) to authenticated;