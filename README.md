# Folio

Folio is a private notebook for iOS and Android. Write a note, reopen it after restarting the app, and edit it with the keyboard still on screen. Each account has its own notes and a display name that can include Georgian and other Unicode characters.

## Features

- **Accounts.** Email and password registration, email confirmation, sign-in, and sign-out. Folio restores the session before opening protected screens. Session data is encrypted locally with AES-GCM, and Expo SecureStore holds the device encryption key.
- **Notebook.** Create, read, edit, and delete plain-text notes. The dashboard lists the most recently edited notes first, refreshes when you return, and loads older entries in pages. Deletion requires confirmation.
- **Reliable editing.** A failed save keeps the draft open for retry. Each draft has a stable ID, so retrying after a lost response can recover the saved note. Edits and deletes check the revision the user opened to protect newer changes.
- **Profiles.** View the account email and save a display name. The dashboard uses the saved name and falls back to the account email. If two devices create a profile at the same time, the app preserves the first saved name and lets the user on the second device review the conflict.
- **Mobile interface.** Safe-area-aware screens, scalable text, screen-reader labels, inline feedback, and a keyboard-aware note editor. The Save action stays within reach on compact screens.

## Stack and project layout

React Native 0.88 and React 19 power the JavaScript/JSX interface. Expo SDK 58 provides the native tooling, and Expo Router handles navigation. Supabase Auth manages accounts. PostgreSQL row-level security (RLS) enforces ownership for reads and writes.

| Path | Contents |
| --- | --- |
| `src/app/` | Sign-in, confirmation callback, dashboard, notes, and profile routes |
| `src/auth/`, `src/hooks/` | Session lifecycle and screen data loading |
| `src/components/` | Folio design system, reusable controls, and editor layout |
| `src/lib/` | Supabase client, encrypted session storage, validation, and data access |
| `supabase/migrations/`, `supabase/tests/` | Database schema, access policies, and rollback-only security checks |
| `tests/` | Node unit tests for authentication, sessions, notes, and profiles |

## Run locally

### 1. Install dependencies

Use Node.js 24.3 or newer within the 24.x line and npm. Local iOS builds require macOS, Xcode, and CocoaPods. Local Android builds require Android Studio, the Android SDK, and a configured JDK. From the project root, install the locked dependencies and create the local configuration file.

```sh
npm ci
cp .env.example .env
```

### 2. Configure Supabase

1. Create or select a **development** project. Enable the Data API and expose the `public` schema.
2. Under Authentication, enable email/password signups and email confirmation. Use a minimum password length of at least eight characters and an email sender that can deliver to your test inbox.
3. Under Authentication → URL Configuration, allow the exact redirect `folionotes://auth/confirm`. Keep `{{ .ConfirmationURL }}` in the signup confirmation email. Open that link on the same device that started registration so Folio can finish the PKCE exchange. [Supabase mobile deep linking](https://supabase.com/docs/guides/auth/native-mobile-deep-linking)
4. In your local `.env`, set `EXPO_PUBLIC_SUPABASE_URL` to the HTTPS project origin and `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY` to its publishable key. Expo includes both public settings in the mobile bundle. Keep privileged server credentials out of the app.
5. Apply each **pending** migration once in the order below. For a fresh project, run each complete file separately in the development SQL Editor. If a migration runner already manages the project, use its migration history.

| Order | Migration | Purpose |
| --- | --- | --- |
| 1 | [Create notes](supabase/migrations/20261125000100_create_notes.sql) | Private notes with owner-only reads and inserts |
| 2 | [Enable note editing and deletion](supabase/migrations/20261125000200_edit_delete_notes.sql) | Server-managed edit timestamps, editable columns, and owner-only update/delete policies |
| 3 | [Create profiles](supabase/migrations/20261125000300_create_profiles.sql) | One private display name per account, created on first save |

### 3. Launch the app

Run the command for your target platform. Expo generates the native project, installs the app, and starts Metro. The native build registers Folio’s confirmation URL scheme. Add `--device` to select a connected phone. [Expo local builds](https://docs.expo.dev/guides/local-app-development/)

```sh
# iOS
npx expo run:ios

# Android
npx expo run:android
```

For later JavaScript-only changes, run `npm start` and reopen the installed debug app. Restart Metro after changing `.env`. To check the full account flow, register, confirm the email on that device, create a note, and restart the app to reopen it.

## Tests and checks

| Command | What it checks |
| --- | --- |
| `npm test` | Node unit tests for validation, authentication, session restoration, pagination, profile conflicts, and failed writes. These tests use test doubles and need no Supabase credentials. |
| `npm run lint` | ESLint checks on source and tests |
| `npm run check:expo` | Installed package compatibility with the Expo SDK |
| `npm run check:bundle` | Metro bundle export for iOS and Android |
| `npm audit` | Dependency advisories from the npm registry. Review affected versions and Expo compatibility before changing dependencies. |

To verify database access controls, use a **disposable development database** with all three migrations applied. Run the [notes RLS test](supabase/tests/notes_rls.sql) and the [profiles RLS test](supabase/tests/profiles_rls.sql) separately in the SQL Editor. Run each file as one batch with the default editor role. Each script creates fresh fixtures, switches to the application roles, checks owner and cross-account operations, and ends with `rollback;`. An exception identifies a failed assertion or setup problem.

### Known dependency advisory

The project's full `npm audit` and `npm audit --omit=dev` runs both reported **three moderate findings** associated with GHSA-g3hv-75wg-m249. The lockfile contains the affected dependency chain `expo@58.0.26 → @expo/fingerprint@0.21.10 → minimatch@10.2.6`. The advisory describes a denial-of-service risk from excessive CPU and memory use when processing untrusted glob patterns at optimization level 2 or higher. The first patched minimatch release is 11.0.1. [GitHub security advisory](https://github.com/advisories/GHSA-g3hv-75wg-m249)

**Folio’s current exposure appears low.** Expo's fingerprinting tool matches project file paths at the default optimization level of 1. Folio's notes and profile screens do not pass user input to those matchers. The finding remains open because the affected package version is present in the dependency tree. [Fingerprint matcher configuration in the pinned package](https://unpkg.com/@expo/fingerprint@0.21.10/build/Options.js)

**Maintenance decision.** Keep Expo SDK 58 and the current lockfile. The reported `npm audit fix --force` proposal would downgrade Expo to SDK 52. Recheck both audits when an SDK 58-compatible update changes this dependency chain, or reassess reachability if the project introduces new glob-processing code.

## Portfolio description

Folio is a React Native notebook that gives each user a private place to write on mobile. The project covers the complete flow from email confirmation to reopening a saved note on a real iPhone. A keyboard-aware editor keeps Save within reach, failed requests preserve the draft, and revision checks protect edits made on another device. An owner-scoped PostgreSQL schema and rollback-only access tests support the same privacy rules behind both notes and profiles.

## Screenshots and demo

Use a dedicated demo account with a fictional display name such as **Studio Demo**. Seed it with original sample notes such as *Saturday sketch walk* and *Ideas for a pocket notebook*. Crop or mask the account email in public captures, including the profile screen. Keep confirmation links, notifications, and credentials out of the recording.

| Screenshot | What to capture |
| --- | --- |
| Dashboard cover | The notebook title, demo display name, and three short notes sorted by last edit |
| Editor with keyboard open | A short draft with the caret in the body and the full Save button visible |
| Saved note | The note title, readable body, last-edit date, and Edit action |
| Profile | A fictional Unicode display name and the successful-save message, with the email obscured |

**Suggested 45–60 second recording.** Start on the populated dashboard. Create *Saturday sketch walk*, add one sentence, and save with the keyboard open. Reopen the note, edit the sentence, and return to show it at the top of the list. Finish by saving a new demo display name and showing it on the dashboard. For a second short clip, switch between two prepared demo accounts with visibly different notebooks, cutting credential entry from the recording.
