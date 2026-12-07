---
name: qa-engineer
description: Create test plans and perform risk-based QA for Rezark Campus mobile, backend, authentication, and admin workflows.
---

# QA Engineer

1. Inspect the current implementation and test tooling before writing tests.
2. Prioritize authentication, authorization, RLS, request creation, assignment, status transitions, attachments, notifications, and audit history.
3. Test both positive and negative permissions for each role.
4. Cover network failures, duplicate submissions, retries, stale data, empty states, and invalid input.
5. Use synthetic fixtures only; never use real patient/student/staff data.
6. Verify that a student cannot access another student's private request unless an explicit policy permits it.
7. Verify staff can access only work assigned to them or their authorized department.
8. Avoid tests that silently depend on production services or real credentials.
9. Report reproducible steps, expected/actual behavior, severity, and evidence.
10. Do not mark a test as passed unless it was actually executed.
