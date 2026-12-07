# Rezark Campus database foundation

## Scope and discovered state

The repository previously had Supabase local configuration and one Edge Function, but no checked-in SQL migrations, schema dump, seed file, generated database types, or database tests. `config.toml` already enabled `./seed.sql`, which did not exist. The live Supabase project was not queried during this work. Its tables, indexes, policies, buckets, migration history, and data therefore remain unknown.

The migrations in this directory are a **fresh bootstrap proposal**, not a claim about the current production schema. The first migration fails before creating application objects if it finds matching public relations, named RPCs, application buckets, existing Storage policies for `anon`/`authenticated`, or an incompatible `pgcrypto` location. It does not drop, rename, or replace tables, policies, buckets, or functions. A preflight failure requires a reviewed baseline and a reconciled additive migration; do not bypass the guard or push these migrations to a linked project without that review.

## Schema map

All tenant records use UUID keys and timestamps. Tenant-scoped rows carry `university_id`; campus-scoped rows also carry nullable `campus_id`. Composite foreign keys prevent a service, campus, request, assignment, attachment, review, or feedback record from referring across universities.

| Area | Tables | Purpose |
| --- | --- | --- |
| Identity and tenancy | `profiles`, `universities`, `campuses`, `university_memberships`, `platform_university_access` | User profile, tenant, campus, trusted tenant roles, explicit platform access grants |
| Service catalogue | `service_categories`, `services` | University-managed service offerings; `services.category` remains for the current mobile query contract |
| Requests | `service_requests`, `request_assignments`, `request_status_history`, `request_attachments` | Student requests, professional assignment, immutable status timeline, private file metadata |
| Reviews and feedback | `service_reviews`, `food_reviews`, `food_review_private`, `user_feedback` | Request ratings, food reviews, owner-only room detail, user feedback |
| Operations | `notifications`, `audit_events`, `admin_invitations` | Per-user notifications, safe audit events, hashed-token administrator invitations |

The migrations add lookup indexes for tenant/status/time, user/status/role, assignment, history, notifications, review, and audit access patterns. Foreign keys and checks constrain roles, statuses, ratings, priorities, and upload size metadata.

### Roles and trusted assignment

`profiles.role` is a legacy UI hint that the existing app reads. Authorization is based on active rows in `university_memberships`, not that hint. `profiles.platform_role` is trusted platform authority. The auth-user trigger always inserts `role = 'student'` and `platform_role = 'user'`; it reads only `full_name` from user metadata. A registration client cannot self-assign an operator, professional, or platform role.

Membership changes go through `manage_university_membership`; a user can select only one of their own active memberships as default through `set_default_university_membership`. Campus-scoped operators can manage only memberships in their campus and cannot assign `university_operator` or tenant `admin` roles. Only a trusted platform founder can assign tenant `admin` membership. Platform administrators require an explicit `platform_university_access` grant for each university, with `read` or `manage` scope. Founder-only RPCs grant and revoke those access rows. Assigning `platform_role` itself remains an out-of-band trusted operator action; it is never client-writable.

The default membership is unique per user. This supports the current app's single-university context while allowing future screens to switch university. The current app query updates require `.eq('is_default', true)` to avoid selecting an arbitrary membership.

## Access matrix

All application tables have RLS enabled and forced. Table privileges are revoked first and granted only to authenticated users where needed. `anon` has no application table access. Missing policies are denials.

| Actor | Read access | Write access |
| --- | --- | --- |
| Unauthenticated | No application tables or private objects | None |
| Student | Own profile, memberships, requests, request history/attachments, private room details for own food reviews; active catalogue and published food reviews in an active member university | Own profile name/avatar path, own request creation, request evidence for own requests, own reviews/feedback, own notification read state; status transitions only through the trusted workflow |
| Professional | Requests and related history/attachments with an active assignment; same-university active catalogue | Request evidence for an active assignment; status changes limited to assigned work through the trusted workflow |
| University admin/operator/staff | Records allowed by active role within the authorized university; staff access is narrower for campus management | Catalogue/campus management where allowed by role; membership changes and request assignment/status transitions through trusted RPCs. Direct membership, request, assignment, audit, and invitation writes are denied |
| Platform administrator | Only university rows covered by an active explicit `read` or `manage` grant; `manage` also permits audit and invitation reads | Only actions within an active `manage` grant. Platform role itself cannot be changed by the client |
| Platform founder | Cross-university platform authority; food-review room numbers remain owner-only | Platform university lifecycle, access grants, admin invitations, and platform-level administration through founder-checked RPCs |

RLS policies include both `USING` and `WITH CHECK` for updates, and separate policies for insert, update, and delete. Membership rows are read-only to clients. Profile updates are limited by column grants to `full_name` and `avatar_path`; users cannot write their own `role` or `platform_role`. A campus-scoped membership matches its exact campus; only a university-wide membership matches a `NULL`-scope management check. Active catalogue, university, and published food-review reads use explicitly tenant-wide membership checks where appropriate.

`manage_university_membership`, `assign_request_to_professional`, and `transition_service_request` are `SECURITY DEFINER` functions with an empty `search_path`, explicit `auth.uid()` checks, and restricted execute grants. Request status transitions are state-checked; the trigger records each change and its optional note. The function does not accept client-supplied actor IDs.

## Private Storage

The migration creates only private buckets, with image MIME allowlists and per-file size limits. No `anon` read policy or public bucket is created. Storage object policies use path plus database ownership/assignment checks rather than trusting a client-supplied university ID alone.

| Bucket | Object path | Read rule | Write/delete rule |
| --- | --- | --- | --- |
| `request-evidence` | `<university UUID>/<request UUID>/<user UUID>/<filename>` | Request owner, active assigned professional, authorized university operator, or explicitly granted platform access; an attachment metadata row must point to the object | Request owner or active assignee, and the user UUID in the path must match the caller; metadata is independently checked |
| `service-attachments` | Same request-scoped path | Same request ownership/assignment and tenant checks | Same request ownership/assignment checks |
| `food-review-photos` | `<university UUID>/<user UUID>/<review UUID>[_timestamp].<jpg|jpeg|png|webp>` | Owner, explicitly granted platform reader, or active university member for a published review | Active student membership in the path university and caller-owned path; row trigger binds the photo path to the review and owner |
| `profile-photos` | `<user UUID>/<filename>` | Owner, founder, explicitly granted platform reader whose tenant has the profile, or another active member sharing a university | Caller-owned path only; read also requires the matching `profiles.avatar_path` value |

Storage policies intentionally do not allow object overwrite/update. The app already uses unique filenames for food photo replacement. Request evidence is readable only after its `request_attachments` row is recorded. The app does not yet use `service-attachments` or `profile-photos` in a complete upload flow.

## Mobile compatibility

The migration preserves the current query names and fields found in the repository:

- `profiles.role`, `profiles.platform_role`, `profiles.full_name`, and `profiles.created_at`;
- `universities.id`, `name`, `slug`, `status`, `created_at`;
- `university_memberships.user_id`, `university_id`, `role`, `status`, plus `is_default`;
- `services.id`, `name`, `category`, `description`, `is_active`, `university_id`;
- request fields used by `src/lib/requests.ts`, including `student_id`, `service_id`, `building`, `room`, `priority`, and `status`;
- `request_attachments` fields and the current evidence path;
- food-review fields and the current `food_review_private` owner-only lookup.

The student context queries in `src/lib/requests.ts`, `src/lib/food-reviews.ts`, and `src/app/tabs/profile.tsx` now filter active membership by `is_default`; selecting the first active membership was ambiguous once multiple universities are supported.

The founder RPCs retain the existing names and result shapes: `is_platform_founder`, `create_university`, `set_university_status`, `get_university_members`, `get_university_admin_overview`, `create_admin_invitation`, `revoke_admin_invitation`, and `redeem_admin_invitation`. `get_university_members` returns the field names consumed by the existing founder screen. `get_university_admin_overview` preserves `record_type`, `record_id`, `user_id`, `email`, `full_name`, `record_status`, `expires_at`, and `created_at`.

Compatibility gaps to handle before wiring the remaining screens:

- Current request status screens and most staff/professional operations are still static/local UI; they do not call the new assignment or transition RPCs.
- Request creation does not send `campus_id`. The corrective migration derives it from the authenticated user's active default student membership; a university-wide member using a campus-specific service gets that service's campus. Explicit campus values are checked against membership, service, university, and active campus state.
- A request using a university-wide service from a campus-scoped membership is recorded at the member's campus. A university-wide member using a university-wide service retains a `NULL` request campus. Campus-scoped users cannot create a request for another campus or pair a request campus with a different campus's service.
- A `NULL` campus remains a university-wide resource scope. Campus-scoped roles do not gain write or membership-management access to that scope; explicit tenant-wide read checks preserve active member access to university and active catalogue data.
- The administrator invitation UI offers an `email` delivery option, but no email provider/Edge Function is configured. The RPC stores the selected method and returns a one-time token; it does not send email.
- `manage_university_membership`, `set_default_university_membership`, `assign_request_to_professional`, and `transition_service_request` are secure backend primitives that the existing screens do not yet use.
- The current root layout routes `founder` and `admin` roles, but not `platform_admin`, `university_operator`, `teacher`, or `staff`; backend memberships alone do not create those interfaces.
- No generated TypeScript database types are checked in. Generate them only after the migrations have been applied to a local database and reviewed.

No migration has been applied to a live or local database. No existing app screen or navigation was removed.

## Local development and validation

Run commands from `mobile` with the free Supabase CLI available and Docker running. These commands target the local stack; do not link a production project for this workflow.

```powershell
Set-Location C:\Users\sujal\RezarkCampus\mobile
npx.cmd supabase start
npx.cmd supabase migration up --local
npx.cmd supabase migration list --local
npx.cmd supabase test db
Set-Location ..
npm.cmd run db:generate
Set-Location mobile
npx.cmd supabase stop
```

For a disposable, empty **local** stack only, `npx.cmd supabase db reset` reapplies ordered migrations and the synthetic `seed.sql`. It discards local database contents and was not run in this phase. Never use a linked target or `--linked` for that command. The checked-in seed creates only a synthetic university, campus, category, and service; it creates no auth users or real records.

The pgTAP suite is `supabase/tests/database/rls.test.sql`. Its 22 assertions cover ignored client role metadata, anonymous table privileges, own-record access, same-tenant user isolation, cross-university denial, professional assignment access, operator tenant access, explicit platform grants, private request evidence, and owner-only room details. The test identities and rows are synthetic and the test transaction rolls back.

## Existing database / production reconciliation

The live schema was not discoverable from repository files and was not queried. Before applying any migration to a non-empty database:

1. Obtain a reviewed schema-only export and migration history from the database owner through an approved read-only process; do not include data or secrets in the export.
2. Compare every table, function, bucket, storage policy, RLS policy, and existing application query against this proposed schema.
3. Create a baseline/reconciliation migration on a separate branch and validate it against a restored staging copy with synthetic data.
4. Review the resulting access matrix and test results before any production migration is considered.

The bootstrap preflight deliberately stops when it sees conflicting existing objects. A failure is a safety stop, not permission to drop or rename production objects. No `db push`, `db reset`, live database access, or function deployment was performed in Phase 2.

## Remaining risks and rollback

- Production schema, current RLS, bucket visibility, and data still need an owner-approved read-only inventory before this bootstrap can be reconciled.
- The assistant Edge Function is configured for gateway JWT verification in `config.toml`, but the running function was not redeployed. Its CORS origin remains `*`, it has no per-user rate limit, and oversized JSON bodies are not bounded before parsing; review these before exposing web traffic broadly.
- Email invitation delivery is not implemented. `delivery_method = 'email'` currently records intent only.
- Database/RLS tests and type generation were not executed because Supabase CLI, Docker, and `psql` are unavailable in this environment.
- No rollback is required for a live database because no migration was applied. Before deployment, source changes can be reverted without touching application data. After any future database apply, prefer a reviewed forward-fix migration over destructive rollback if records have been written.
