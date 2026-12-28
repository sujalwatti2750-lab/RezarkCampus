-- Phase 3: Professional Profiles, Credentials & Verification
-- Extends public.profiles, public.universities, and public.university_memberships

create table public.professional_profiles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references public.profiles(id) on delete cascade,
  profession text not null check (length(btrim(profession)) >= 2),
  category text not null default 'other'
    check (category in (
      'electrician',
      'plumber',
      'ac_technician',
      'mechanic',
      'software_developer',
      'designer',
      'teacher',
      'consultant',
      'healthcare',
      'other'
    )),
  experience_years integer not null default 0 check (experience_years >= 0 and experience_years <= 80),
  service_location text,
  qualification_summary text,
  bio text,
  verification_status text not null default 'unverified'
    check (verification_status in ('unverified', 'pending', 'verified', 'rejected', 'suspended', 'expired')),
  verified_at timestamptz,
  expires_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index professional_profiles_status_cat_idx
  on public.professional_profiles(verification_status, category);

create table public.professional_credentials (
  id uuid primary key default gen_random_uuid(),
  professional_id uuid not null references public.professional_profiles(id) on delete cascade,
  credential_type text not null
    check (credential_type in ('licence', 'registration', 'certificate', 'degree', 'experience_letter', 'portfolio', 'reference')),
  issuing_authority text,
  registration_number text, -- Optional: not every profession has a government registration number
  document_path text,       -- Private Supabase Storage path
  verification_status text not null default 'pending'
    check (verification_status in ('pending', 'verified', 'rejected', 'expired')),
  expiry_date date,
  reviewed_by uuid references public.profiles(id) on delete set null,
  reviewed_at timestamptz,
  rejection_reason text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index professional_credentials_prof_status_idx
  on public.professional_credentials(professional_id, verification_status);

create table public.professional_verifications (
  id uuid primary key default gen_random_uuid(),
  professional_id uuid not null references public.professional_profiles(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  university_id uuid references public.universities(id) on delete set null, -- Optional: institutional review scope
  submission_method text not null default 'self_registered'
    check (submission_method in ('self_registered', 'admin_invited')),
  status text not null default 'pending'
    check (status in ('pending', 'verified', 'rejected', 'suspended')),
  reviewer_notes text,
  rejection_reason text,
  reviewed_by uuid references public.profiles(id) on delete set null,
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index professional_verifications_status_idx
  on public.professional_verifications(status, created_at desc);
create index professional_verifications_univ_status_idx
  on public.professional_verifications(university_id, status)
  where university_id is not null;

-- Enable RLS
alter table public.professional_profiles enable row level security;
alter table public.professional_credentials enable row level security;
alter table public.professional_verifications enable row level security;

-- professional_profiles policies
create policy "Professionals can view own profile"
  on public.professional_profiles for select
  using (auth.uid() = user_id);

create policy "Professionals can create own unverified profile"
  on public.professional_profiles for insert
  with check (
    auth.uid() = user_id
    and verification_status in ('unverified', 'pending')
    and verified_at is null
  );

create policy "Professionals can update non-privileged profile fields"
  on public.professional_profiles for update
  using (auth.uid() = user_id)
  with check (
    auth.uid() = user_id
    and verification_status in ('unverified', 'pending')
    and verified_at is null
  );

create policy "Founders and admins can manage professional profiles"
  on public.professional_profiles for all
  using (
    public.is_platform_founder()
    or exists (
      select 1 from public.university_memberships m
      where m.user_id = auth.uid()
        and m.role in ('admin', 'university_operator')
        and m.status = 'active'
    )
  );

-- professional_credentials policies
create policy "Professionals can view own credentials"
  on public.professional_credentials for select
  using (
    exists (
      select 1 from public.professional_profiles p
      where p.id = professional_credentials.professional_id
        and p.user_id = auth.uid()
    )
  );

create policy "Professionals can submit own pending credentials"
  on public.professional_credentials for insert
  with check (
    verification_status = 'pending'
    and reviewed_by is null
    and reviewed_at is null
    and exists (
      select 1 from public.professional_profiles p
      where p.id = professional_credentials.professional_id
        and p.user_id = auth.uid()
    )
  );

create policy "Founders and admins can manage professional credentials"
  on public.professional_credentials for all
  using (
    public.is_platform_founder()
    or exists (
      select 1 from public.university_memberships m
      where m.user_id = auth.uid()
        and m.role in ('admin', 'university_operator')
        and m.status = 'active'
    )
  );

-- professional_verifications policies
create policy "Professionals can view own verification applications"
  on public.professional_verifications for select
  using (auth.uid() = user_id);

create policy "Professionals can submit own pending verification"
  on public.professional_verifications for insert
  with check (
    auth.uid() = user_id
    and status = 'pending'
    and reviewed_by is null
    and reviewed_at is null
  );

create policy "Founders and admins can manage professional verifications"
  on public.professional_verifications for all
  using (
    public.is_platform_founder()
    or exists (
      select 1 from public.university_memberships m
      where m.user_id = auth.uid()
        and m.role in ('admin', 'university_operator')
        and m.status = 'active'
        and (
          professional_verifications.university_id is null
          or m.university_id = professional_verifications.university_id
        )
    )
  );