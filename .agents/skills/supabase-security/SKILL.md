---
name: supabase-security
description: Review and implement Supabase authentication, authorization, database schemas, RLS, storage policies, and secure data access for Rezark Campus.
---

# Supabase Security

## Non-negotiable rules
- Enable and verify Row Level Security on every table exposed to client roles.
- Deny by default; grant only the minimum operations each role needs.
- Never expose Supabase service-role keys, database passwords, private tokens, or secrets in client code, Git, screenshots, logs, or video.
- Do not trust role names or user IDs supplied by the client; derive identity from the authenticated session and enforce authorization in the database/server.
- Storage buckets containing reports, student information, or campus evidence must have explicit access policies.
- Treat photos/videos of people, rooms, devices, and incidents as potentially sensitive.
- Do not use real student/staff records in development fixtures, demos, screenshots, or public repositories.

## Procedure
1. Inspect existing schema, migrations, auth configuration, RLS policies, and storage rules.
2. Map each table/action to student, staff/professional, department operator, and admin permissions.
3. Check cross-tenant/university boundaries and prevent insecure direct object references.
4. Add tests for allowed and denied access, including unauthenticated users.
5. Review logs and error messages for personal data leakage.
6. Explain any policy that cannot be verified from repository evidence.

Never claim a system is secure merely because RLS is enabled; validate the actual policies and access paths.
