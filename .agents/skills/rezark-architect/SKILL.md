---
name: rezark-architect
description: Plan and review Rezark Campus architecture, data flows, API boundaries, and implementation decisions. Use when changing system structure or proposing major engineering work.
---

# Rezark Campus Architect

## Product context
Rezark Campus is a university/institution operations and service-management platform. It has a student-facing mobile app and staff/admin operations interface, with a shared backend. Students and staff can report campus issues with photos/videos, request campus services, track progress, and provide feedback. Requests are categorized, routed to responsible departments, assigned to staff/professionals, resolved, confirmed or reopened, and rated.

## Product boundaries
- The university controls administrators, departments, workers/professionals, and operations.
- Students submit requests and track them.
- Do not introduce student fees, payments, earnings, commissions, or marketplace monetization. Campus services are covered by university fees.
- Support role separation: student, staff/professional, department operator, and administrator, subject to the actual implemented authorization model.
- Treat the university-provided identity/roster data as authoritative only after validating import and access controls.

## Engineering procedure
1. Inspect the existing repository and current implementation before proposing changes.
2. Identify source-of-truth files, existing patterns, migrations, routes, and tests.
3. State assumptions and unknowns; never present planned functionality as implemented.
4. Prefer incremental, reversible changes over broad rewrites.
5. Define data ownership, authorization, failure states, auditability, and observability for each workflow.
6. For database changes, include migration, rollback considerations, indexes, constraints, and RLS implications.
7. Keep student, staff, and admin permissions least-privilege.
8. Do not run destructive commands, publish releases, or modify production data without explicit approval.

## Required output for architecture work
- Current-state findings with file references
- Proposed design and data flow
- Security and privacy implications
- Migration/compatibility plan
- Test plan and acceptance criteria
- Risks, open questions, and rollback plan
