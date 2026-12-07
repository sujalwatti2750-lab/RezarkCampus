-- Rezark Campus secure bootstrap schema.
-- This migration intentionally refuses to run over an existing app schema or
-- pre-existing app buckets/policies. Baseline and reconcile existing projects
-- before applying it; see supabase/DATABASE.md.

do $preflight$
declare
  conflicting_relations text[];
  conflicting_functions text[];
begin
  if to_regnamespace('rezark_private') is not null then
    raise exception 'Rezark Campus preflight: schema rezark_private already exists; inspect and baseline the existing database first.';
  end if;

  if to_regclass('storage.buckets') is null or to_regclass('storage.objects') is null then
    raise exception 'Rezark Campus preflight: Supabase Storage must be enabled before applying this migration.';
  end if;

  if exists (
    select 1
    from pg_extension e
    join pg_namespace n on n.oid = e.extnamespace
    where e.extname = 'pgcrypto'
      and n.nspname <> 'extensions'
  ) then
    raise exception 'Rezark Campus preflight: pgcrypto is installed outside extensions; reconcile the extension schema before applying this migration.';
  end if;

  select array_agg(format('public.%I', requested.name))
    into conflicting_relations
  from unnest(array[
    'profiles', 'universities', 'campuses', 'university_memberships',
    'service_categories', 'services', 'service_requests',
    'request_status_history', 'request_assignments', 'request_attachments',
    'service_reviews', 'food_reviews', 'food_review_private', 'user_feedback',
    'notifications', 'audit_events', 'admin_invitations',
    'platform_university_access'
  ]) as requested(name)
  where to_regclass(format('public.%I', requested.name)) is not null;

  if conflicting_relations is not null then
    raise exception 'Rezark Campus preflight: existing application relations found (%). No schema changes were made; pull and review the existing schema before reconciling migrations.', array_to_string(conflicting_relations, ', ');
  end if;

  if exists (
    select 1
    from storage.buckets
    where id = any(array[
      'request-evidence', 'food-review-photos',
      'profile-photos', 'service-attachments'
    ])
  ) then
    raise exception 'Rezark Campus preflight: one or more application storage buckets already exist. Review their visibility and policies before reconciling migrations.';
  end if;

  if exists (
    select 1
    from pg_policies
    where schemaname = 'storage'
      and tablename = 'objects'
      and roles && array['anon', 'authenticated']::name[]
  ) then
    raise exception 'Rezark Campus preflight: existing anon/authenticated policies on storage.objects may grant broader access. Review them before reconciling storage policies.';
  end if;

  select array_agg(format('public.%I', p.proname))
    into conflicting_functions
  from pg_proc p
  join pg_namespace n on n.oid = p.pronamespace
  where n.nspname = 'public'
    and p.proname = any(array[
      'is_platform_founder', 'create_university', 'set_university_status',
      'get_university_members', 'get_university_admin_overview',
      'create_admin_invitation', 'revoke_admin_invitation',
      'redeem_admin_invitation', 'manage_university_membership',
      'set_default_university_membership', 'assign_request_to_professional',
      'transition_service_request', 'grant_platform_university_access',
      'revoke_platform_university_access'
    ]);

  if conflicting_functions is not null then
    raise exception 'Rezark Campus preflight: existing application functions found (%). Inspect and reconcile them before applying this migration.', array_to_string(conflicting_functions, ', ');
  end if;
end
$preflight$;

create schema rezark_private;
revoke all on schema rezark_private from public, anon, authenticated;
grant usage on schema rezark_private to authenticated;

create schema if not exists extensions;
create extension if not exists pgcrypto with schema extensions;

do $extension_check$
begin
  if to_regprocedure('extensions.digest(bytea,text)') is null
     or to_regprocedure('extensions.gen_random_bytes(integer)') is null then
    raise exception 'Rezark Campus requires pgcrypto digest and gen_random_bytes in the extensions schema.';
  end if;
end
$extension_check$;

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  avatar_path text,
  role text not null default 'student'
    check (role in ('student', 'professional', 'admin', 'university_operator', 'teacher', 'staff')),
  platform_role text not null default 'user'
    check (platform_role in ('user', 'platform_admin', 'founder')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.universities (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(btrim(name)) between 2 and 180),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  status text not null default 'active'
    check (status in ('active', 'suspended', 'inactive')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.campuses (
  id uuid primary key default gen_random_uuid(),
  university_id uuid not null references public.universities(id) on delete cascade,
  name text not null check (length(btrim(name)) between 2 and 180),
  slug text not null check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  address text,
  status text not null default 'active' check (status in ('active', 'inactive')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, university_id),
  unique (university_id, slug)
);

create table public.university_memberships (
  id uuid primary key default gen_random_uuid(),
  university_id uuid not null references public.universities(id) on delete cascade,
  campus_id uuid,
  user_id uuid not null references public.profiles(id) on delete restrict,
  role text not null
    check (role in ('student', 'professional', 'admin', 'university_operator', 'teacher', 'staff')),
  status text not null default 'pending'
    check (status in ('pending', 'active', 'suspended', 'revoked')),
  is_default boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, university_id),
  unique (university_id, user_id, role),
  foreign key (campus_id, university_id)
    references public.campuses(id, university_id) on delete restrict,
  check (not is_default or status = 'active')
);

create unique index university_memberships_one_default_per_user
  on public.university_memberships(user_id)
  where is_default and status = 'active';
create index university_memberships_user_status_role_idx
  on public.university_memberships(user_id, status, role);
create index university_memberships_tenant_status_role_idx
  on public.university_memberships(university_id, status, role, campus_id);

create table public.service_categories (
  id uuid primary key default gen_random_uuid(),
  university_id uuid not null references public.universities(id) on delete cascade,
  name text not null check (length(btrim(name)) between 2 and 120),
  slug text not null check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  description text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, university_id),
  unique (university_id, slug)
);
create index service_categories_tenant_active_idx
  on public.service_categories(university_id, is_active, name);

create table public.services (
  id uuid primary key default gen_random_uuid(),
  university_id uuid not null references public.universities(id) on delete cascade,
  campus_id uuid,
  service_category_id uuid,
  name text not null check (length(btrim(name)) between 2 and 160),
  -- Kept as a label for the existing mobile query contract.
  category text not null check (length(btrim(category)) between 1 and 120),
  description text not null default '',
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, university_id),
  foreign key (campus_id, university_id)
    references public.campuses(id, university_id) on delete restrict,
  foreign key (service_category_id, university_id)
    references public.service_categories(id, university_id) on delete restrict
);
create index services_tenant_active_name_idx
  on public.services(university_id, is_active, name);
create index services_category_idx
  on public.services(university_id, service_category_id);

create table public.service_requests (
  id uuid primary key default gen_random_uuid(),
  university_id uuid not null references public.universities(id) on delete restrict,
  campus_id uuid,
  student_id uuid not null references public.profiles(id) on delete restrict,
  service_id uuid not null,
  title text not null check (length(btrim(title)) between 2 and 180),
  description text not null check (length(btrim(description)) between 1 and 10000),
  building text not null check (length(btrim(building)) between 1 and 160),
  room text,
  priority text not null default 'normal' check (priority in ('low', 'normal', 'urgent')),
  status text not null default 'submitted'
    check (status in ('submitted', 'under_review', 'approved', 'assigned', 'in_progress', 'awaiting_confirmation', 'completed', 'disputed', 'rejected', 'cancelled')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, university_id),
  foreign key (campus_id, university_id)
    references public.campuses(id, university_id) on delete restrict,
  foreign key (service_id, university_id)
    references public.services(id, university_id) on delete restrict
);
create index service_requests_student_created_idx
  on public.service_requests(student_id, university_id, created_at desc);
create index service_requests_tenant_status_created_idx
  on public.service_requests(university_id, campus_id, status, created_at desc);
create index service_requests_service_idx
  on public.service_requests(service_id, university_id);

create table public.request_status_history (
  id uuid primary key default gen_random_uuid(),
  university_id uuid not null,
  request_id uuid not null,
  previous_status text,
  new_status text not null
    check (new_status in ('submitted', 'under_review', 'approved', 'assigned', 'in_progress', 'awaiting_confirmation', 'completed', 'disputed', 'rejected', 'cancelled')),
  changed_by uuid references public.profiles(id) on delete set null,
  note text,
  created_at timestamptz not null default now(),
  foreign key (request_id, university_id)
    references public.service_requests(id, university_id) on delete cascade
);
create index request_status_history_request_created_idx
  on public.request_status_history(request_id, created_at desc);

create table public.request_assignments (
  id uuid primary key default gen_random_uuid(),
  university_id uuid not null,
  request_id uuid not null,
  professional_membership_id uuid not null,
  assigned_by uuid references public.profiles(id) on delete set null,
  assignment_status text not null default 'active'
    check (assignment_status in ('active', 'ended', 'revoked')),
  assigned_at timestamptz not null default now(),
  ended_at timestamptz,
  end_reason text,
  foreign key (request_id, university_id)
    references public.service_requests(id, university_id) on delete cascade,
  foreign key (professional_membership_id, university_id)
    references public.university_memberships(id, university_id) on delete restrict,
  check ((assignment_status = 'active' and ended_at is null) or assignment_status <> 'active')
);
create unique index request_assignments_one_active_per_request
  on public.request_assignments(request_id)
  where assignment_status = 'active';
create index request_assignments_professional_active_idx
  on public.request_assignments(professional_membership_id, assignment_status, assigned_at desc);

create table public.request_attachments (
  id uuid primary key default gen_random_uuid(),
  university_id uuid not null,
  request_id uuid not null,
  uploaded_by uuid not null references public.profiles(id) on delete restrict,
  attachment_type text not null default 'issue'
    check (attachment_type in ('issue', 'work', 'completion', 'other')),
  storage_path text not null unique,
  mime_type text,
  file_size_bytes bigint check (file_size_bytes is null or file_size_bytes between 1 and 15728640),
  created_at timestamptz not null default now(),
  foreign key (request_id, university_id)
    references public.service_requests(id, university_id) on delete cascade
);
create index request_attachments_request_created_idx
  on public.request_attachments(request_id, created_at);

create table public.service_reviews (
  id uuid primary key default gen_random_uuid(),
  university_id uuid not null,
  request_id uuid not null,
  reviewer_id uuid not null references public.profiles(id) on delete restrict,
  rating smallint not null check (rating between 1 and 5),
  feedback text not null default '' check (length(feedback) <= 4000),
  created_at timestamptz not null default now(),
  foreign key (request_id, university_id)
    references public.service_requests(id, university_id) on delete cascade,
  unique (request_id, reviewer_id)
);
create index service_reviews_tenant_created_idx
  on public.service_reviews(university_id, created_at desc);

create table public.food_reviews (
  id uuid primary key default gen_random_uuid(),
  university_id uuid not null references public.universities(id) on delete restrict,
  user_id uuid not null references public.profiles(id) on delete restrict,
  reviewer_name text not null default '',
  food_name text not null check (length(btrim(food_name)) between 1 and 160),
  hostel_name text not null check (length(btrim(hostel_name)) between 1 and 160),
  meal_type text not null check (meal_type in ('breakfast', 'lunch', 'dinner')),
  photo_path text not null unique,
  rating smallint not null check (rating between 1 and 5),
  review_text text not null check (length(btrim(review_text)) between 1 and 4000),
  status text not null default 'published'
    check (status in ('published', 'pending', 'hidden', 'rejected')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, user_id)
);
create index food_reviews_tenant_status_created_idx
  on public.food_reviews(university_id, status, created_at desc);
create index food_reviews_author_idx
  on public.food_reviews(user_id, university_id, created_at desc);

create table public.food_review_private (
  review_id uuid primary key,
  user_id uuid not null references public.profiles(id) on delete restrict,
  room_number text not null check (length(btrim(room_number)) between 1 and 40),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (review_id, user_id)
    references public.food_reviews(id, user_id) on delete cascade
);
create index food_review_private_user_idx
  on public.food_review_private(user_id, review_id);

create table public.user_feedback (
  id uuid primary key default gen_random_uuid(),
  university_id uuid not null references public.universities(id) on delete restrict,
  user_id uuid not null references public.profiles(id) on delete restrict,
  feedback_type text not null check (feedback_type in ('app', 'service', 'safety', 'other')),
  message text not null check (length(btrim(message)) between 1 and 4000),
  request_id uuid,
  created_at timestamptz not null default now(),
  foreign key (request_id, university_id)
    references public.service_requests(id, university_id) on delete set null (request_id)
);
create index user_feedback_tenant_created_idx
  on public.user_feedback(university_id, created_at desc);
create index user_feedback_user_created_idx
  on public.user_feedback(user_id, created_at desc);

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  university_id uuid references public.universities(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  notification_type text not null check (length(btrim(notification_type)) between 1 and 80),
  title text not null check (length(btrim(title)) between 1 and 180),
  body text not null default '' check (length(body) <= 2000),
  payload jsonb not null default '{}'::jsonb,
  read_at timestamptz,
  created_at timestamptz not null default now()
);
create index notifications_user_unread_created_idx
  on public.notifications(user_id, read_at, created_at desc);

create table public.audit_events (
  id uuid primary key default gen_random_uuid(),
  university_id uuid references public.universities(id) on delete set null,
  actor_id uuid references public.profiles(id) on delete set null,
  action text not null check (length(btrim(action)) between 1 and 80),
  entity_type text not null check (length(btrim(entity_type)) between 1 and 80),
  entity_id uuid,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index audit_events_tenant_created_idx
  on public.audit_events(university_id, created_at desc);
create index audit_events_entity_idx
  on public.audit_events(entity_type, entity_id, created_at desc);

create table public.admin_invitations (
  id uuid primary key default gen_random_uuid(),
  university_id uuid not null references public.universities(id) on delete cascade,
  email text not null check (email = lower(btrim(email)) and length(email) <= 320),
  token_hash bytea not null unique,
  delivery_method text not null check (delivery_method in ('code', 'email')),
  created_by uuid references public.profiles(id) on delete set null,
  expires_at timestamptz not null default (now() + interval '7 days'),
  redeemed_by uuid references public.profiles(id) on delete set null,
  redeemed_at timestamptz,
  revoked_at timestamptz,
  created_at timestamptz not null default now(),
  check (not (redeemed_at is not null and revoked_at is not null))
);
create unique index admin_invitations_one_open_per_email_idx
  on public.admin_invitations(university_id, email)
  where redeemed_at is null and revoked_at is null;
create index admin_invitations_tenant_created_idx
  on public.admin_invitations(university_id, created_at desc);

create table public.platform_university_access (
  id uuid primary key default gen_random_uuid(),
  platform_user_id uuid not null references public.profiles(id) on delete cascade,
  university_id uuid not null references public.universities(id) on delete cascade,
  access_level text not null check (access_level in ('read', 'manage')),
  granted_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  revoked_at timestamptz,
  unique (platform_user_id, university_id)
);
create index platform_university_access_active_idx
  on public.platform_university_access(platform_user_id, university_id, access_level)
  where revoked_at is null;

create function rezark_private.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $function$
begin
  new.updated_at := now();
  return new;
end;
$function$;

create function rezark_private.handle_new_auth_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
begin
  insert into public.profiles (id, full_name, role, platform_role)
  values (
    new.id,
    nullif(btrim(new.raw_user_meta_data ->> 'full_name'), ''),
    'student',
    'user'
  )
  on conflict (id) do nothing;
  return new;
end;
$function$;

create trigger rezark_after_auth_user_created
after insert on auth.users
for each row execute function rezark_private.handle_new_auth_user();

create trigger rezark_profiles_updated_at before update on public.profiles
for each row execute function rezark_private.set_updated_at();
create trigger rezark_universities_updated_at before update on public.universities
for each row execute function rezark_private.set_updated_at();
create trigger rezark_campuses_updated_at before update on public.campuses
for each row execute function rezark_private.set_updated_at();
create trigger rezark_memberships_updated_at before update on public.university_memberships
for each row execute function rezark_private.set_updated_at();
create trigger rezark_categories_updated_at before update on public.service_categories
for each row execute function rezark_private.set_updated_at();
create trigger rezark_services_updated_at before update on public.services
for each row execute function rezark_private.set_updated_at();
create trigger rezark_requests_updated_at before update on public.service_requests
for each row execute function rezark_private.set_updated_at();
create trigger rezark_food_reviews_updated_at before update on public.food_reviews
for each row execute function rezark_private.set_updated_at();
create trigger rezark_food_review_private_updated_at before update on public.food_review_private
for each row execute function rezark_private.set_updated_at();

create function rezark_private.is_platform_founder()
returns boolean
language sql
stable
security definer
set search_path = ''
as $function$
  select exists (
    select 1
    from public.profiles p
    where p.id = auth.uid()
      and p.platform_role = 'founder'
  );
$function$;

create function rezark_private.has_platform_access(
  p_university_id uuid,
  p_required_access text default 'read'
)
returns boolean
language sql
stable
security definer
set search_path = ''
as $function$
  select rezark_private.is_platform_founder()
    or exists (
      select 1
      from public.platform_university_access a
      join public.profiles p on p.id = a.platform_user_id
      join public.universities u on u.id = a.university_id
      where a.platform_user_id = auth.uid()
        and a.university_id = p_university_id
        and a.revoked_at is null
        and u.status = 'active'
        and p.platform_role = 'platform_admin'
        and p_required_access in ('read', 'manage')
        and (p_required_access = 'read' or a.access_level = 'manage')
    );
$function$;

create function rezark_private.can_read_profile(p_profile_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $function$
  select p_profile_id = auth.uid()
    or rezark_private.is_platform_founder()
    or exists (
      select 1
      from public.university_memberships target_membership
      where target_membership.user_id = p_profile_id
        and rezark_private.has_platform_access(target_membership.university_id, 'read')
    );
$function$;

create function rezark_private.has_university_role(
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
      and (p_campus_id is null or m.campus_id is null or m.campus_id = p_campus_id)
  );
$function$;

create function rezark_private.has_active_membership(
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
      and (p_campus_id is null or m.campus_id is null or m.campus_id = p_campus_id)
  );
$function$;

create function rezark_private.has_default_membership(
  p_university_id uuid,
  p_role text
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
      and m.role = p_role
      and m.status = 'active'
      and u.status = 'active'
      and m.is_default
  );
$function$;

create function rezark_private.is_assigned_professional(p_request_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $function$
  select exists (
    select 1
    from public.request_assignments a
    join public.university_memberships m
      on m.id = a.professional_membership_id
     and m.university_id = a.university_id
    join public.universities u on u.id = a.university_id
    where a.request_id = p_request_id
      and a.assignment_status = 'active'
      and m.user_id = auth.uid()
      and m.role = 'professional'
      and m.status = 'active'
      and u.status = 'active'
  );
$function$;

create function rezark_private.can_access_request(p_request_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $function$
  select exists (
    select 1
    from public.service_requests r
    where r.id = p_request_id
      and (
        rezark_private.has_platform_access(r.university_id, 'read')
        or rezark_private.has_university_role(
          r.university_id, r.campus_id,
          array['admin', 'university_operator', 'staff']::text[]
        )
        or rezark_private.is_assigned_professional(r.id)
        or (
          r.student_id = auth.uid()
          and rezark_private.has_university_role(
            r.university_id, r.campus_id, array['student']::text[]
          )
        )
      )
  );
$function$;

create function rezark_private.can_read_request_evidence_path(p_path text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $function$
  select exists (
    select 1
    from public.request_attachments a
    where a.storage_path = p_path
      and rezark_private.can_access_request(a.request_id)
  );
$function$;

create function rezark_private.can_write_request_path(p_path text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $function$
  select case
    when p_path !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/[^/]+$'
      then false
    when split_part(p_path, '/', 3)::uuid <> auth.uid()
      then false
    else exists (
      select 1
      from public.service_requests r
      where r.id = split_part(p_path, '/', 2)::uuid
        and r.university_id = split_part(p_path, '/', 1)::uuid
        and (
          (
            r.student_id = auth.uid()
            and rezark_private.has_university_role(
              r.university_id, r.campus_id, array['student']::text[]
            )
          )
          or rezark_private.is_assigned_professional(r.id)
        )
    )
  end;
$function$;

create function rezark_private.can_read_food_photo(p_path text)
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
          and rezark_private.has_active_membership(r.university_id, null)
        )
      )
  );
$function$;

create function rezark_private.can_write_food_photo(p_path text)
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
    else rezark_private.has_university_role(
      split_part(p_path, '/', 1)::uuid, null, array['student']::text[]
    )
  end;
$function$;

create function rezark_private.can_read_profile_photo(p_path text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $function$
  select case
    when p_path !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/[^/]+$'
      then false
    else exists (
      select 1
      from public.profiles owner_profile
      where owner_profile.id = split_part(p_path, '/', 1)::uuid
        and owner_profile.avatar_path = p_path
        and (
          owner_profile.id = auth.uid()
          or rezark_private.can_read_profile(owner_profile.id)
          or exists (
            select 1
            from public.university_memberships own_membership
            join public.university_memberships owner_membership
              on owner_membership.university_id = own_membership.university_id
             and owner_membership.status = 'active'
             and (owner_membership.campus_id is null
                  or own_membership.campus_id is null
                  or owner_membership.campus_id = own_membership.campus_id)
            where own_membership.user_id = auth.uid()
              and own_membership.status = 'active'
              and owner_membership.user_id = owner_profile.id
          )
        )
    )
  end;
$function$;

create function rezark_private.can_write_profile_photo(p_path text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $function$
  select p_path ~* ('^' || auth.uid()::text || '/[^/]+$');
$function$;

create function rezark_private.write_audit_event()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
declare
  row_data jsonb;
  row_id uuid;
  tenant_id uuid;
  safe_details jsonb := '{}'::jsonb;
begin
  row_data := case when tg_op = 'DELETE' then to_jsonb(old) else to_jsonb(new) end;
  row_id := nullif(row_data ->> 'id', '')::uuid;
  tenant_id := nullif(row_data ->> 'university_id', '')::uuid;

  if tg_table_name = 'universities' then
    tenant_id := row_id;
  end if;

  if tg_table_name in ('service_requests', 'university_memberships', 'services') then
    safe_details := jsonb_strip_nulls(jsonb_build_object(
      'status', row_data ->> 'status',
      'role', row_data ->> 'role',
      'is_active', row_data ->> 'is_active'
    ));
  elsif tg_table_name = 'platform_university_access' then
    safe_details := jsonb_strip_nulls(jsonb_build_object(
      'platform_user_id', row_data ->> 'platform_user_id',
      'access_level', row_data ->> 'access_level',
      'revoked_at', row_data ->> 'revoked_at'
    ));
  end if;

  insert into public.audit_events (
    university_id, actor_id, action, entity_type, entity_id, details
  ) values (
    tenant_id, auth.uid(), lower(tg_op), tg_table_name, row_id, safe_details
  );

  if tg_op = 'DELETE' then
    return old;
  end if;
  return new;
end;
$function$;

create function rezark_private.record_request_status_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
declare
  status_note text;
begin
  status_note := nullif(current_setting('rezark.status_note', true), '');
  if tg_op = 'INSERT' then
    insert into public.request_status_history (
      university_id, request_id, previous_status, new_status, changed_by, note
    ) values (
      new.university_id, new.id, null, new.status, auth.uid(), status_note
    );
  elsif new.status is distinct from old.status then
    insert into public.request_status_history (
      university_id, request_id, previous_status, new_status, changed_by, note
    ) values (
      new.university_id, new.id, old.status, new.status, auth.uid(), status_note
    );
  end if;
  return new;
end;
$function$;

create function rezark_private.set_food_review_author()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
begin
  if auth.uid() is null then
    raise exception 'Authenticated user required.' using errcode = '42501';
  end if;
  new.user_id := auth.uid();
  select coalesce(p.full_name, '') into new.reviewer_name
  from public.profiles p where p.id = auth.uid();
  if not exists (
    select 1 from public.university_memberships m
    join public.universities u on u.id = m.university_id
    where m.user_id = auth.uid()
      and m.university_id = new.university_id
      and m.role = 'student'
      and m.status = 'active'
      and u.status = 'active'
  ) then
    raise exception 'Active student membership required for this university.' using errcode = '42501';
  end if;
  if new.photo_path !~ (
    '^' || new.university_id::text || '/' || auth.uid()::text || '/' ||
    new.id::text || '(_[0-9]+)?[.](jpg|jpeg|png|webp)$'
  ) then
    raise exception 'Food photo path must belong to this review and university.' using errcode = '42501';
  end if;
  return new;
end;
$function$;

create trigger rezark_food_review_author
before insert or update of photo_path, university_id, user_id on public.food_reviews
for each row execute function rezark_private.set_food_review_author();
create trigger rezark_request_status_history after insert or update of status
on public.service_requests
for each row execute function rezark_private.record_request_status_change();

create trigger rezark_audit_universities after insert or update or delete on public.universities
for each row execute function rezark_private.write_audit_event();
create trigger rezark_audit_campuses after insert or update or delete on public.campuses
for each row execute function rezark_private.write_audit_event();
create trigger rezark_audit_memberships after insert or update or delete on public.university_memberships
for each row execute function rezark_private.write_audit_event();
create trigger rezark_audit_services after insert or update or delete on public.services
for each row execute function rezark_private.write_audit_event();
create trigger rezark_audit_requests after insert or update or delete on public.service_requests
for each row execute function rezark_private.write_audit_event();
create trigger rezark_audit_assignments after insert or update or delete on public.request_assignments
for each row execute function rezark_private.write_audit_event();
create trigger rezark_audit_food_reviews after insert or update or delete on public.food_reviews
for each row execute function rezark_private.write_audit_event();
create trigger rezark_audit_invitations after insert or update or delete on public.admin_invitations
for each row execute function rezark_private.write_audit_event();
create trigger rezark_audit_platform_access after insert or update or delete on public.platform_university_access
for each row execute function rezark_private.write_audit_event();

grant execute on function rezark_private.is_platform_founder() to authenticated;
grant execute on function rezark_private.has_platform_access(uuid, text) to authenticated;
grant execute on function rezark_private.can_read_profile(uuid) to authenticated;
grant execute on function rezark_private.has_university_role(uuid, uuid, text[]) to authenticated;
grant execute on function rezark_private.has_active_membership(uuid, uuid) to authenticated;
grant execute on function rezark_private.has_default_membership(uuid, text) to authenticated;
grant execute on function rezark_private.is_assigned_professional(uuid) to authenticated;
grant execute on function rezark_private.can_access_request(uuid) to authenticated;
grant execute on function rezark_private.can_read_request_evidence_path(text) to authenticated;
grant execute on function rezark_private.can_write_request_path(text) to authenticated;
grant execute on function rezark_private.can_read_food_photo(text) to authenticated;
grant execute on function rezark_private.can_write_food_photo(text) to authenticated;
grant execute on function rezark_private.can_read_profile_photo(text) to authenticated;
grant execute on function rezark_private.can_write_profile_photo(text) to authenticated;

revoke all on public.profiles, public.universities, public.campuses,
  public.university_memberships, public.service_categories, public.services,
  public.service_requests, public.request_status_history, public.request_assignments,
  public.request_attachments, public.service_reviews, public.food_reviews,
  public.food_review_private, public.user_feedback, public.notifications,
  public.audit_events, public.admin_invitations, public.platform_university_access
  from anon, authenticated;

alter table public.profiles enable row level security;
alter table public.profiles force row level security;
alter table public.universities enable row level security;
alter table public.universities force row level security;
alter table public.campuses enable row level security;
alter table public.campuses force row level security;
alter table public.university_memberships enable row level security;
alter table public.university_memberships force row level security;
alter table public.service_categories enable row level security;
alter table public.service_categories force row level security;
alter table public.services enable row level security;
alter table public.services force row level security;
alter table public.service_requests enable row level security;
alter table public.service_requests force row level security;
alter table public.request_status_history enable row level security;
alter table public.request_status_history force row level security;
alter table public.request_assignments enable row level security;
alter table public.request_assignments force row level security;
alter table public.request_attachments enable row level security;
alter table public.request_attachments force row level security;
alter table public.service_reviews enable row level security;
alter table public.service_reviews force row level security;
alter table public.food_reviews enable row level security;
alter table public.food_reviews force row level security;
alter table public.food_review_private enable row level security;
alter table public.food_review_private force row level security;
alter table public.user_feedback enable row level security;
alter table public.user_feedback force row level security;
alter table public.notifications enable row level security;
alter table public.notifications force row level security;
alter table public.audit_events enable row level security;
alter table public.audit_events force row level security;
alter table public.admin_invitations enable row level security;
alter table public.admin_invitations force row level security;
alter table public.platform_university_access enable row level security;
alter table public.platform_university_access force row level security;

create policy rezark_profiles_select on public.profiles
for select to authenticated
using (rezark_private.can_read_profile(id));
create policy rezark_profiles_update_self on public.profiles
for update to authenticated
using (id = auth.uid()) with check (id = auth.uid());

create policy rezark_universities_select on public.universities
for select to authenticated
using (
  rezark_private.has_platform_access(id, 'read')
  or rezark_private.has_active_membership(id, null)
);

create policy rezark_campuses_select on public.campuses
for select to authenticated
using (
  rezark_private.has_platform_access(university_id, 'read')
  or rezark_private.has_university_role(
    university_id, id,
    array['student', 'professional', 'admin', 'university_operator', 'teacher', 'staff']::text[]
  )
);
create policy rezark_campuses_operator_insert on public.campuses
for insert to authenticated
with check (
  rezark_private.has_platform_access(university_id, 'manage')
  or rezark_private.has_university_role(
    university_id, null, array['admin', 'university_operator']::text[]
  )
);
create policy rezark_campuses_operator_update on public.campuses
for update to authenticated
using (
  rezark_private.has_platform_access(university_id, 'manage')
  or rezark_private.has_university_role(
    university_id, id, array['admin', 'university_operator']::text[]
  )
)
with check (
  rezark_private.has_platform_access(university_id, 'manage')
  or rezark_private.has_university_role(
    university_id, id, array['admin', 'university_operator']::text[]
  )
);
create policy rezark_campuses_operator_delete on public.campuses
for delete to authenticated
using (
  rezark_private.has_platform_access(university_id, 'manage')
  or rezark_private.has_university_role(
    university_id, id, array['admin', 'university_operator']::text[]
  )
);

create policy rezark_memberships_select on public.university_memberships
for select to authenticated
using (
  user_id = auth.uid()
  or rezark_private.has_platform_access(university_id, 'read')
  or rezark_private.has_university_role(
    university_id, campus_id, array['admin', 'university_operator']::text[]
  )
);

create policy rezark_categories_select on public.service_categories
for select to authenticated
using (
  rezark_private.has_platform_access(university_id, 'read')
  or (
    rezark_private.has_active_membership(university_id, null)
    and (is_active or rezark_private.has_university_role(
      university_id, null, array['admin', 'university_operator', 'staff']::text[]
    ))
  )
);
create policy rezark_categories_operator_insert on public.service_categories
for insert to authenticated
with check (
  rezark_private.has_platform_access(university_id, 'manage')
  or rezark_private.has_university_role(
    university_id, null, array['admin', 'university_operator', 'staff']::text[]
  )
);
create policy rezark_categories_operator_update on public.service_categories
for update to authenticated
using (
  rezark_private.has_platform_access(university_id, 'manage')
  or rezark_private.has_university_role(
    university_id, null, array['admin', 'university_operator', 'staff']::text[]
  )
)
with check (
  rezark_private.has_platform_access(university_id, 'manage')
  or rezark_private.has_university_role(
    university_id, null, array['admin', 'university_operator', 'staff']::text[]
  )
);
create policy rezark_categories_operator_delete on public.service_categories
for delete to authenticated
using (
  rezark_private.has_platform_access(university_id, 'manage')
  or rezark_private.has_university_role(
    university_id, null, array['admin', 'university_operator', 'staff']::text[]
  )
);

create policy rezark_services_select on public.services
for select to authenticated
using (
  rezark_private.has_platform_access(university_id, 'read')
  or (
    rezark_private.has_active_membership(university_id, campus_id)
    and (is_active or rezark_private.has_university_role(
      university_id, campus_id, array['admin', 'university_operator', 'staff']::text[]
    ))
  )
);
create policy rezark_services_operator_insert on public.services
for insert to authenticated
with check (
  rezark_private.has_platform_access(university_id, 'manage')
  or rezark_private.has_university_role(
    university_id, campus_id, array['admin', 'university_operator', 'staff']::text[]
  )
);
create policy rezark_services_operator_update on public.services
for update to authenticated
using (
  rezark_private.has_platform_access(university_id, 'manage')
  or rezark_private.has_university_role(
    university_id, campus_id, array['admin', 'university_operator', 'staff']::text[]
  )
)
with check (
  rezark_private.has_platform_access(university_id, 'manage')
  or rezark_private.has_university_role(
    university_id, campus_id, array['admin', 'university_operator', 'staff']::text[]
  )
);
create policy rezark_services_operator_delete on public.services
for delete to authenticated
using (
  rezark_private.has_platform_access(university_id, 'manage')
  or rezark_private.has_university_role(
    university_id, campus_id, array['admin', 'university_operator', 'staff']::text[]
  )
);

create policy rezark_requests_select on public.service_requests
for select to authenticated
using (rezark_private.can_access_request(id));
create policy rezark_requests_student_insert on public.service_requests
for insert to authenticated
with check (
  student_id = auth.uid()
  and status = 'submitted'
  and rezark_private.has_default_membership(university_id, 'student')
  and exists (
    select 1 from public.services s
    where s.id = service_id
      and s.university_id = service_requests.university_id
      and s.is_active
  )
);

create policy rezark_status_history_select on public.request_status_history
for select to authenticated
using (rezark_private.can_access_request(request_id));

create policy rezark_assignments_select on public.request_assignments
for select to authenticated
using (rezark_private.can_access_request(request_id));

create policy rezark_attachments_select on public.request_attachments
for select to authenticated
using (rezark_private.can_access_request(request_id));
create policy rezark_attachments_student_insert on public.request_attachments
for insert to authenticated
with check (
  uploaded_by = auth.uid()
  and rezark_private.can_write_request_path(storage_path)
  and exists (
    select 1 from public.service_requests r
    where r.id = request_attachments.request_id
      and r.university_id = request_attachments.university_id
  )
);

create policy rezark_service_reviews_select on public.service_reviews
for select to authenticated
using (
  rezark_private.has_platform_access(service_reviews.university_id, 'read')
  or exists (
    select 1 from public.service_requests r
    where r.id = request_id
      and r.university_id = service_reviews.university_id
      and rezark_private.can_access_request(r.id)
  )
);
create policy rezark_service_reviews_student_insert on public.service_reviews
for insert to authenticated
with check (
  reviewer_id = auth.uid()
  and exists (
    select 1 from public.service_requests r
    where r.id = request_id
      and r.university_id = service_reviews.university_id
      and r.student_id = auth.uid()
      and r.status = 'completed'
      and rezark_private.has_university_role(
        r.university_id, r.campus_id, array['student']::text[]
      )
  )
);

create policy rezark_food_reviews_select on public.food_reviews
for select to authenticated
using (
  rezark_private.has_platform_access(food_reviews.university_id, 'read')
  or (
    rezark_private.has_active_membership(university_id, null)
    and (status = 'published' or user_id = auth.uid())
  )
);
create policy rezark_food_reviews_student_insert on public.food_reviews
for insert to authenticated
with check (
  user_id = auth.uid()
  and status = 'published'
  and rezark_private.has_university_role(
    university_id, null, array['student']::text[]
  )
);
create policy rezark_food_reviews_owner_update on public.food_reviews
for update to authenticated
using (
  user_id = auth.uid()
  and rezark_private.has_university_role(
    university_id, null, array['student']::text[]
  )
)
with check (
  user_id = auth.uid()
  and rezark_private.has_university_role(
    university_id, null, array['student']::text[]
  )
);
create policy rezark_food_reviews_owner_delete on public.food_reviews
for delete to authenticated
using (
  user_id = auth.uid()
  and rezark_private.has_university_role(
    university_id, null, array['student']::text[]
  )
);

create policy rezark_food_private_select_owner on public.food_review_private
for select to authenticated using (user_id = auth.uid());
create policy rezark_food_private_insert_owner on public.food_review_private
for insert to authenticated with check (
  user_id = auth.uid()
  and exists (
    select 1 from public.food_reviews r
    where r.id = review_id and r.user_id = auth.uid()
  )
);
create policy rezark_food_private_update_owner on public.food_review_private
for update to authenticated
using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy rezark_food_private_delete_owner on public.food_review_private
for delete to authenticated using (user_id = auth.uid());

create policy rezark_feedback_select on public.user_feedback
for select to authenticated
using (
  user_id = auth.uid()
  or rezark_private.has_platform_access(user_feedback.university_id, 'read')
  or rezark_private.has_university_role(
    university_id, null, array['admin', 'university_operator']::text[]
  )
);
create policy rezark_feedback_insert on public.user_feedback
for insert to authenticated
with check (
  user_id = auth.uid()
  and rezark_private.has_active_membership(university_id, null)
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

create policy rezark_notifications_select_owner on public.notifications
for select to authenticated using (user_id = auth.uid());
create policy rezark_notifications_update_owner on public.notifications
for update to authenticated
using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy rezark_audit_events_select on public.audit_events
for select to authenticated
using (
  rezark_private.has_platform_access(audit_events.university_id, 'manage')
  or (
    university_id is not null
    and rezark_private.has_university_role(
      university_id, null, array['admin', 'university_operator']::text[]
    )
  )
);

create policy rezark_admin_invitations_select on public.admin_invitations
for select to authenticated
using (
  rezark_private.has_platform_access(admin_invitations.university_id, 'manage')
  or rezark_private.has_university_role(
    university_id, null, array['admin', 'university_operator']::text[]
  )
);

create policy rezark_platform_access_select on public.platform_university_access
for select to authenticated
using (
  platform_user_id = auth.uid()
  or rezark_private.is_platform_founder()
);

grant select on public.profiles, public.universities, public.campuses,
  public.university_memberships, public.service_categories, public.services,
  public.service_requests, public.request_status_history, public.request_assignments,
  public.request_attachments, public.service_reviews, public.food_reviews,
  public.food_review_private, public.user_feedback, public.notifications,
  public.audit_events, public.platform_university_access to authenticated;
grant select (id, university_id, email, delivery_method, created_by, expires_at,
              redeemed_by, redeemed_at, revoked_at, created_at)
  on public.admin_invitations to authenticated;

grant update (full_name, avatar_path) on public.profiles to authenticated;
grant insert, update, delete on public.campuses to authenticated;
grant insert, update, delete on public.service_categories to authenticated;
grant insert, update, delete on public.services to authenticated;
grant insert (university_id, campus_id, student_id, service_id, title, description, building, room, priority, status)
  on public.service_requests to authenticated;
grant insert (university_id, request_id, uploaded_by, attachment_type, storage_path, mime_type, file_size_bytes)
  on public.request_attachments to authenticated;
grant insert (university_id, request_id, reviewer_id, rating, feedback)
  on public.service_reviews to authenticated;
grant insert (id, university_id, user_id, food_name, hostel_name, meal_type, photo_path, rating, review_text, status)
  on public.food_reviews to authenticated;
grant update (food_name, hostel_name, meal_type, photo_path, rating, review_text, updated_at)
  on public.food_reviews to authenticated;
grant delete on public.food_reviews to authenticated;
grant insert (review_id, user_id, room_number) on public.food_review_private to authenticated;
grant update (room_number, updated_at) on public.food_review_private to authenticated;
grant delete on public.food_review_private to authenticated;
grant insert (university_id, user_id, feedback_type, message, request_id)
  on public.user_feedback to authenticated;
grant update (read_at) on public.notifications to authenticated;

-- Keep storage private and refuse to overwrite any existing bucket configuration.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('request-evidence', 'request-evidence', false, 15728640, array['image/jpeg', 'image/png', 'image/webp']),
  ('food-review-photos', 'food-review-photos', false, 5242880, array['image/jpeg', 'image/png', 'image/webp']),
  ('profile-photos', 'profile-photos', false, 5242880, array['image/jpeg', 'image/png', 'image/webp']),
  ('service-attachments', 'service-attachments', false, 15728640, array['image/jpeg', 'image/png', 'image/webp']);

create policy rezark_request_evidence_read on storage.objects
for select to authenticated
using (bucket_id = 'request-evidence' and rezark_private.can_read_request_evidence_path(name));
create policy rezark_request_evidence_insert on storage.objects
for insert to authenticated
with check (bucket_id = 'request-evidence' and rezark_private.can_write_request_path(name));
create policy rezark_request_evidence_delete on storage.objects
for delete to authenticated
using (bucket_id = 'request-evidence' and rezark_private.can_write_request_path(name));

create policy rezark_service_attachments_read on storage.objects
for select to authenticated
using (bucket_id = 'service-attachments' and rezark_private.can_read_request_evidence_path(name));
create policy rezark_service_attachments_insert on storage.objects
for insert to authenticated
with check (bucket_id = 'service-attachments' and rezark_private.can_write_request_path(name));
create policy rezark_service_attachments_delete on storage.objects
for delete to authenticated
using (bucket_id = 'service-attachments' and rezark_private.can_write_request_path(name));

create policy rezark_food_photo_read on storage.objects
for select to authenticated
using (bucket_id = 'food-review-photos' and rezark_private.can_read_food_photo(name));
create policy rezark_food_photo_insert on storage.objects
for insert to authenticated
with check (bucket_id = 'food-review-photos' and rezark_private.can_write_food_photo(name));
create policy rezark_food_photo_delete on storage.objects
for delete to authenticated
using (bucket_id = 'food-review-photos' and rezark_private.can_write_food_photo(name));

create policy rezark_profile_photo_read on storage.objects
for select to authenticated
using (bucket_id = 'profile-photos' and rezark_private.can_read_profile_photo(name));
create policy rezark_profile_photo_insert on storage.objects
for insert to authenticated
with check (bucket_id = 'profile-photos' and rezark_private.can_write_profile_photo(name));
create policy rezark_profile_photo_delete on storage.objects
for delete to authenticated
using (bucket_id = 'profile-photos' and rezark_private.can_write_profile_photo(name));
