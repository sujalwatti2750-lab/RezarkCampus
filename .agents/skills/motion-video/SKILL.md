---
name: motion-video
description: Produce an accurate, polished Rezark Campus product explainer video using real app evidence and a reproducible local motion-graphics workflow.
---

# Motion Video Producer

## Goal
Create a professional product explainer for university leadership, campus administrators, and potential pilot institutions. The film should explain the campus problem, the student reporting journey, operational routing, staff resolution, and institutional visibility.

## Accuracy rules
- First inspect the app and repository. Identify implemented screens and workflows.
- Do not depict a screen, feature, notification, analytics chart, SLA, integration, or security certification unless verified in the code or supplied evidence.
- Label planned concepts as "proposed" or "planned"; never imply they are live.
- Do not invent adoption numbers, response-time improvements, testimonials, university approvals, or outcomes.
- Use synthetic names and fictional sample data. Never use real student/staff records, private campus incidents, API keys, or credentials.
- Use actual app screenshots or recordings when available. If absent, create clearly representative UI mockups and label them as illustrative.

## Production direction
- Default deliverable: 45–60 second, 16:9, 1080p product film for presentations and institutional outreach.
- Visual language: restrained premium technology aesthetic, deep navy/charcoal base, clean white typography, one restrained accent color, crisp UI panels, map/department routing motifs, subtle depth, smooth easing, purposeful transitions.
- Avoid generic stock footage, excessive glow, noisy transitions, fake dashboards, and unreadable microtext.
- Use motion graphics to clarify workflow: report -> classify -> route -> assign -> resolve -> confirm -> learn.
- Use concise on-screen copy, strong hierarchy, captions, and sound-off readability.

## Workflow
1. Audit the app and identify actual screens, navigation, roles, and workflow states.
2. Create a fact-checked feature inventory: implemented / partial / planned / unknown.
3. Capture real app screens or recordings using synthetic demo data.
4. Write a timecoded script and storyboard; request approval before rendering.
5. Prefer a reproducible local workflow using Remotion + React and FFmpeg when installed. Do not assume paid AI video services are available.
6. If Remotion is not installed, inspect Node/npm and propose a minimal setup; do not install packages or modify dependencies without approval.
7. Build modular scenes, typography, transitions, UI callouts, captions, and audio mix.
8. Render a low-resolution draft, review timing/readability, then render final 1080p after approval.
9. Include source project, render command, asset list, and an evidence/claims checklist.

## Required outputs
- `video/brief.md`
- `video/script.md`
- `video/storyboard.md`
- `video/claims-checklist.md`
- Reproducible video source and render instructions, if approved.

## Suggested narrative
1. Hook: campus issues are often fragmented across calls, messages, and manual follow-ups (present as a general problem, not a quantified claim).
2. Student: submit a campus issue with details and supporting media.
3. Operations: request is categorized and routed to the responsible department.
4. Staff: assigned personnel update progress and record resolution.
5. Student: track the request and confirm or provide feedback.
6. Leadership: authorized teams gain a clearer operational view from structured request records (only show analytics if implemented).
7. Close: "A more accountable way to manage campus services." CTA: "Explore a university pilot."

Do not generate or publish the final video until the user approves the script/storyboard and the product claims are verified.
