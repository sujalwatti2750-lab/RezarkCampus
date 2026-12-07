# Rezark Campus — Agent Instructions

This repository builds Rezark Campus, a university operations and service-management platform.

## Product constraints
- Student mobile app and staff/admin operations interface share the backend.
- Students report campus issues and request university-covered services; they do not pay in-app.
- University-controlled administrators manage departments, staff/professionals, and operations.
- Do not add marketplace commissions, student payments, earnings, or monetization flows.
- Treat feature status as unknown until verified in source code.

## Working rules
- Inspect before editing. Preserve the current Expo SDK and installed dependency compatibility.
- Never expose secrets, service-role keys, private records, or real student/staff data.
- Validate Supabase RLS and storage policies; do not assume enabled RLS means safe access.
- Use synthetic data for demos, screenshots, tests, and video.
- No destructive commands, production changes, publishing, or dependency installation without explicit approval.
- After work, report changed files, checks actually run, results, risks, and rollback steps.

## Skills
Project skills are in `.agents/skills/`. Read the relevant skill before starting specialized work.
