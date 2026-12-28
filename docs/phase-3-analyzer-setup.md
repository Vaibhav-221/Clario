# Phase 3: Requirement analyzer

The analyzer calls Gemini from a Next.js Route Handler. The browser sends the signed-in Firebase user's ID token; the server verifies it with Firebase Admin before sending the brief to Gemini.

## Local environment

Copy the variable names from `.env.example` into `.env.local` and fill them in. Keep `.env.local` untracked.

- `GEMINI_API_KEY`: create a key in Google AI Studio. This is server-only and must not use the `NEXT_PUBLIC_` prefix.
- `FIREBASE_ADMIN_PROJECT_ID`, `FIREBASE_ADMIN_CLIENT_EMAIL`, `FIREBASE_ADMIN_PRIVATE_KEY`: use the `project_id`, `client_email`, and **`private_key`** fields from a Firebase service account JSON for the same project as the web app. Do not use `private_key_id`; it is only an identifier, not the signing key. The private key can be stored with `\n` line breaks; the server helper converts them at runtime.
- `GEMINI_MODEL`: optional. Defaults to `gemini-3.8-flash`.

Restart `npm run dev` after editing environment variables. If any required server values are absent, the analyzer returns a setup error and does not call Gemini.

## Workflow and limits

1. Sign in and open **Requirement Analyzer**.
2. Paste up to 12,000 characters and run analysis.
3. Edit the summary, evidence, requirements, and clarification questions.
4. Approve the reviewed analysis.

Projects are stored in the top-level `projects` collection. Each project's latest analyzer result is stored at `projects/{projectId}/analyses/current`, including the original brief, edited analysis, and draft or approved status. Firestore rules restrict project and analysis access to the owning developer.

Publish the repository's `firestore.rules` to the same Firebase project before using project creation or saved analyses. The API limits each signed-in user to 8 analysis requests per minute per running server process. A production deployment with multiple instances should replace this in-memory limit with a shared rate limiter before public launch.
