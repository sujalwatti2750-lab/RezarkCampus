-- Phase 2: Student GR Registry & Verification
-- Extends public.universities, public.profiles, and public.university_memberships

create table public.student_registry (
  id uuid primary key default gen_random_uuid(),
  university_id uuid not null references public.universities(id) on delete cascade,
  gr_number text not null,
  normalized_gr_number text generated always as (upper(btrim(gr_number))) stored,
  student_name text not null,
  course text,
  department text,
  admission_year integer,
  graduation_year integer,
  enrollment_status text not null default 'active'
    check (enrollment_status in ('active', 'graduated', 'suspended', 'withdrawn')),
  registry_batch_id uuid,
  claimed_by uuid references public.profiles(id) on delete set null,
  claimed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (university_id, normalized_gr_number)
);

create index student_registry_univ_status_idx
  on public.student_registry(university_id, enrollment_status);
create unique index student_registry_one_claim_per_user_univ_idx
  on public.student_registry(university_id, claimed_by)
  where claimed_by is not null;

create table public.student_verifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  university_id uuid not null references public.universities(id) on delete cascade,
  gr_number text not null,
  normalized_gr_number text generated always as (upper(btrim(gr_number))) stored,
  verification_method text not null default 'registry_auto'
    check (verification_method in ('registry_auto', 'admin_manual', 'digilocker')),
  status text not null default 'pending'
    check (status in ('pending', 'verified', 'rejected')),
  reviewed_by uuid references public.profiles(id) on delete set null,
  reviewed_at timestamptz,
  rejection_reason text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index student_verifications_univ_status_idx
  on public.student_verifications(university_id, status, created_at desc);

-- Strict RLS: ordinary students cannot read the full student_registry
alter table public.student_registry enable row level security;
alter table public.student_verifications enable row level security;

create policy "Students can view own verification requests"
  on public.student_verifications for select
  using (auth.uid() = user_id);

create policy "Founders and university admins can view registry"
  on public.student_registry for select
  using (
    public.is_platform_founder()
    or exists (
      select 1 from public.university_memberships m
      where m.user_id = auth.uid()
        and m.university_id = student_registry.university_id
        and m.role in ('admin', 'university_operator')
        and m.status = 'active'
    )
  );

create policy "Founders and university admins can manage verifications"
  on public.student_verifications for all
  using (
    public.is_platform_founder()
    or exists (
      select 1 from public.university_memberships m
      where m.user_id = auth.uid()
        and m.university_id = student_verifications.university_id
        and m.role in ('admin', 'university_operator')
        and m.status = 'active'
    )
  );
-- Atomic server-side GR claim & verification RPC
-- Prevents race conditions, duplicate claims, and full-registry exposure.
create or replace function public.claim_student_gr(
  p_university_id uuid,
  p_gr_number text
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_norm_gr text := upper(btrim(coalesce(p_gr_number, '')));
  v_reg public.student_registry%rowtype;
  v_has_default boolean;
begin
  if v_user_id is null then
    raise exception 'Authentication required.' using errcode = '42501';
  end if;

  if p_university_id is null or v_norm_gr = '' then
    return jsonb_build_object(
      'status', 'invalid_input',
      'message', 'University and GR number are required.'
    );
  end if;

  -- Prevent one user from claiming multiple GR numbers at the same university
  if exists (
    select 1 from public.student_registry
    where university_id = p_university_id
      and claimed_by = v_user_id
  ) then
    return jsonb_build_object(
      'status', 'already_verified',
      'message', 'You have already verified a GR number for this university.'
    );
  end if;

  -- Lock the registry row atomically to prevent concurrent double-claims
  select *
  into v_reg
  from public.student_registry
  where university_id = p_university_id
    and normalized_gr_number = v_norm_gr
  for update;

  -- No registry match: queue for manual university admin review
  if not found then
    insert into public.student_verifications (
      user_id, university_id, gr_number, verification_method, status
    )
    values (
      v_user_id, p_university_id, v_norm_gr, 'admin_manual', 'pending'
    );

    return jsonb_build_object(
      'status', 'pending_manual_review',
      'message', 'GR number not found in the registry. Submitted for university admin review.'
    );
  end if;

  -- Already claimed by another user
  if v_reg.claimed_by is not null and v_reg.claimed_by <> v_user_id then
    return jsonb_build_object(
      'status', 'already_claimed',
      'message', 'This GR number is already linked to another account.'
    );
  end if;

  -- Non-active enrollment check
  if v_reg.enrollment_status <> 'active' then
    return jsonb_build_object(
      'status', 'ineligible',
      'message', 'This enrollment record is not active.'
    );
  end if;

  -- Claim the registry entry
  update public.student_registry
  set claimed_by = v_user_id,
      claimed_at = now(),
      updated_at = now()
  where id = v_reg.id;

  -- Record the verified attempt
  insert into public.student_verifications (
    user_id, university_id, gr_number, verification_method, status, reviewed_at
  )
  values (
    v_user_id, p_university_id, v_norm_gr, 'registry_auto', 'verified', now()
  );

  -- Check if user already has a default active membership
  select exists (
    select 1 from public.university_memberships
    where user_id = v_user_id
      and is_default = true
      and status = 'active'
  ) into v_has_default;

  -- Activate or create the student membership
  insert into public.university_memberships (
    university_id, user_id, role, status, is_default
  )
  values (
    p_university_id, v_user_id, 'student', 'active', not v_has_default
  )
  on conflict (university_id, user_id, role)
  do update set
    status = 'active',
    updated_at = now();

  return jsonb_build_object(
    'status', 'verified',
    'university_id', p_university_id,
    'message', 'Student identity verified successfully.'
  );
end;
$$;

revoke all on function public.claim_student_gr(uuid, text) from public;
grant execute on function public.claim_student_gr(uuid, text) to authenticated;