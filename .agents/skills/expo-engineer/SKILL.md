---
name: expo-engineer
description: Implement and review Rezark Campus mobile features using the repository's existing Expo, React Native, and TypeScript conventions.
---

# Expo Engineer

1. Inspect `package.json`, app config, Expo SDK version, navigation, providers, and existing screens before editing.
2. Preserve the installed Expo SDK and compatible package versions; do not upgrade dependencies casually.
3. Follow existing TypeScript, navigation, theme, and component conventions.
4. Keep UI components accessible, responsive, and usable on small Android devices.
5. Handle loading, empty, error, offline, permission-denied, and retry states.
6. Never put secrets or service-role keys in the mobile bundle. Use only publishable/anonymous client credentials where appropriate.
7. Validate forms on both client and server; do not rely on UI checks for authorization.
8. Add or update tests where the project supports them.
9. Run the narrowest relevant checks first, then typecheck/lint/tests/build checks available in the repo.
10. Report exact files changed, commands run, results, and unresolved risks.
