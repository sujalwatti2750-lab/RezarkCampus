# If something goes wrong (security incident plan)

Fill in the names before the pilot starts.

| Role | Name | Phone |
| --- | --- | --- |
| Incident lead |  |  |
| Backup |  |  |
| University coordinator |  |  |

## Signs of an incident
- A user sees another person's data.
- Requests or roles change and nobody made the change.
- A key or password was shared or committed.

## First hour
1. Write down the time and what was seen. Do not delete logs.
2. Stop the damage: in the Supabase dashboard, pause the project or disable the affected sign-ins.
3. If a key leaked, rotate it in Supabase (and in the Gemini console for the assistant), then update the app.
4. Call the incident lead and the university coordinator.

## Next day
1. Work out which people and data were affected, using Supabase logs and the `audit_events` table.
2. Tell the university. Get advice on legal reporting duties, including CERT-In and data protection rules, which can have short deadlines.
3. Fix the cause, add a test for it, and only then reopen.
