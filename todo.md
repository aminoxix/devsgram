# devsgram — project plan & status

"Instagram for developers": simple, sober, minimal UI with strong interaction
polish, code-first posts, a daily coding-streak game, and AI post intelligence
baked in. Two repos: `devsgram` (Expo/React Native frontend, this repo) and
`devsgram-backend` (NestJS + Prisma + Postgres, sibling directory).

Key decisions already made (don't re-litigate without reason):
- **Flagship AI feature:** AI post intelligence — auto language detection,
  generated summary/tags on publish, "Explain this code" on any post.
  Runs on the Claude API when `ANTHROPIC_API_KEY` is set, falls back to a
  heuristic/offline mode when it isn't, so the app is always demoable.
- **Flagship game/study mechanic:** daily coding streaks + leaderboard
  (Wordle-style daily challenge, streak/XP tracking, global leaderboard).
- **Auth:** real JWT auth (not the placeholder "it worked" string response
  the backend originally had).
- **Dev data:** seeded into a local Postgres (`docker-compose`), not the
  cloud CockroachDB instance in `.env` (kept commented out there for later).
- **Design direction:** monochrome (near-black / off-white) + one muted
  accent, hairline borders instead of shadows, JetBrains Mono for code/
  handles + Inter for body text, underlined-link-style actions instead of
  heavy buttons, bracketed keyboard-shortcut hints on web. No gradients,
  no skeuomorphism. Think "linear.app meets a terminal," not "Instagram
  with rounded corners."

## Status

### Phase 0 — Foundation ✅ done
- [x] Local Postgres via `docker-compose` (`devsgram-backend/docker-compose.yml`,
      port 5434); `devsgram-backend/.env` points at it, original cloud
      CockroachDB URL kept as a commented-out line for later.
- [x] Fixed a real boot-blocking bug: `@nestjs/core` was bumped to v11 by a
      Dependabot PR but `@nestjs/common`/`@nestjs/platform-express` were left
      on v10 — aligned all `@nestjs/*` packages to v11.
- [x] Fixed a second boot-blocking bug: stale pnpm overrides (`express`,
      `express>path-to-regexp`, `body-parser`, `cookie`) were force-downgrading
      Express to 4.x even though `@nestjs/platform-express@11` requires
      Express 5 internally. Removed the stale overrides.
- [x] Extended `prisma/schema.prisma`: `User` gained `username` (unique),
      `avatarUrl`, `bio`, `xp`, `currentStreak`, `longestStreak`,
      `lastActiveDate`; `Post` gained `language`, `aiSummary`, `aiTags`; added
      `Like`, `Comment`, `Follow`, `DailyChallenge`, `ChallengeSubmission`.
      Switched the Prisma datasource provider to `postgresql` for local dev.
      Migrated (`prisma migrate dev`).
- [x] Real JWT auth: `/auth/login`, `/auth/register` return `{ accessToken,
      user }`; `/auth/me` is guarded; `JwtAuthGuard` + `@CurrentUser()`
      decorator added.
- [x] Fixed a real privacy/security bug: `/post/drafts` and `/post/all`
      returned **every user's** posts, and `update`/`delete`/`delete-many`
      had no ownership check. Now scoped to the authenticated user, with a
      403 on edit/delete of someone else's post.
- [x] Seed script (`devsgram-backend/prisma/seed.ts`, run via
      `pnpm run db:seed`): 6 users (shared password `devsgram123`, including
      `aminoxix@duck.com`), realistic code-snippet posts across
      TypeScript/Rust/Go/SQL/CSS/JS with likes/comments/follows, 7 days of
      daily challenges (today back through 6 days ago) with streak/XP data
      already applied to a few users. Users/challenges/likes/follows/
      challenge-submissions are all upserts or `createMany({ skipDuplicates
      })` and safe to re-run; **posts and the one seeded comment are plain
      `create`s** and will duplicate on a second run. For a clean re-seed:
      `npx prisma migrate reset` then `pnpm run db:seed`.
- [x] Fixed three broken frontend imports that pointed at a nonexistent
      `../backend` path (sibling repo is actually named `devsgram-backend`),
      plus a `rc`/`src` typo in `new.tsx`; switched them to `import type` so
      NestJS/class-validator source never gets pulled into the RN bundle.
- [x] Fixed a frontend env mismatch: code reads
      `process.env.EXPO_PUBLIC_BACKEND_ENDPOINT`, but `.env.example` defined
      `BACKEND_ENDPOINT`. Fixed `.env.example` and added a working `.env`.
- [x] Verified end-to-end with curl: login issues a token, `/auth/me` and
      `/post/drafts` correctly 401 without it, `/post/published` returns
      seeded posts with author + like/comment counts.
- [x] Ran an 8-angle code review on the full P0 diff and fixed what it
      found: AI post fields (`language`/`aiSummary`/`aiTags`) weren't
      actually persisted on create/update; a duplicate username crashed
      with a leaked 500 instead of a clean 409 (and `SignupUserDTO.username`
      had no class-validator decorators, so it was silently stripped by
      `whitelist: true` on *every* signup — the real reason the duplicate
      check never fired); `argon2.verify` wasn't guarded against a corrupt
      hash; `longestStreak` in the seed script used submission count
      instead of the actual longest consecutive run; the JWT fallback
      secret was duplicated across two files with no safeguard against
      reaching production unset (centralized into `jwt.constants.ts`, now
      throws if `JWT_SECRET` is unset and `NODE_ENV=production`); ownership
      checks were duplicated across `update`/`delete` (extracted a shared
      `findOwnedPostOrThrow` helper); `deleteMany` silently partial-deleted
      across mixed ownership instead of reporting it; `getAllPublished`
      cast its result through `as unknown as PostDTO[]` (replaced with a
      real `PublicPostDTO` type). Full findings list is in that review's
      report, not duplicated here.
- [x] Found and fixed a real cross-repo regression while reviewing: since
      `/post/drafts` now requires auth and the frontend sends no token yet,
      `fetch` doesn't throw on a 401 — the error JSON body would've been
      stored as `draftPosts` state and crashed `.map()` in render. Removed
      the now-impossible-to-succeed drafts fetch from `index.tsx` instead
      of leaving dead code that always 401s.
- [x] Added `app.enableCors()` to `main.ts` — the backend had no CORS
      config at all, so the web target (explicitly supported in
      `app.json`) couldn't reach it from a browser. Found while verifying
      the app in a real browser since this machine only has Xcode
      command-line tools, not the full Xcode app needed for the iOS
      Simulator (`xcrun agent`/`Claude_Code_iOS_Simulator` needs it) —
      **install Xcode + `sudo xcode-select -s /Applications/Xcode.app/Contents/Developer`
      to unblock simulator-based verification for later phases.**
- [x] Found (not yet fixed — pre-existing, outside P0's diff): `app/_layout.tsx`
      imports `@react-navigation/native` directly, which Expo SDK 56's
      `expo-router` flags as incompatible and refuses to bundle at all,
      even on web. Worked around for this phase's verification with
      `EXPO_ROUTER_DISABLE_RN_NAVIGATION_CHECK=1` (confirmed it's just an
      overprotective guard, not a real breakage, for this app's current
      code) — but that's a workaround, not a fix. Phase 1 should remove the
      direct `@react-navigation/native` import (see
      https://docs.expo.dev/router/migrate/sdk-55-to-56/) so the app
      bundles cleanly without the env var.

Backend still has no `ANTHROPIC_API_KEY` or Azure blob credentials set —
AI calls will run in offline/heuristic mode and asset upload will not work
until those are added to `devsgram-backend/.env`.

### Phase 1 — Design system — not started
- [ ] Palette: near-black/off-white + one muted accent; tokens in
      `tailwind.config.js` / nativewind theme.
- [ ] Typography: JetBrains Mono (code, handles, stats) + Inter (body).
- [ ] Spacing scale, hairline borders (no shadows).
- [ ] Core primitives: `Button`, `Input`, `Card`, `Avatar`, `Tag`,
      `Skeleton`, bottom sheet.
- [ ] Replace stock Expo-template chrome (parallax header, react/expo
      logos, `HelloWave`, `Collapsible`) — currently still present in
      `profile.tsx`, `index.tsx`, `chat.tsx`, `search.tsx`.
- [ ] Underlined-link-style actions; bracketed keyboard-shortcut hints on
      web builds.

### Phase 2 — Core social flows — not started
- [ ] Login/signup screens; store JWT with `expo-secure-store`; auth
      context/provider; replace hardcoded `authorId` in `new.tsx` with the
      logged-in user.
- [ ] Rebuild feed (`index.tsx`): clean cards, like/comment using the
      `Like`/`Comment` models (schema ready, no endpoints yet — need
      `POST /post/:id/like`, `POST /post/:id/comment` etc. on the backend).
- [ ] Rebuild composer (`new.tsx`): code-first, language auto-detect via the
      AI service, fix the double-`useForm` (`control` from one `useForm`
      call, `form` from another — only `form`'s fields are ever submitted).
- [ ] Profile (`profile.tsx` is currently just the renamed stock "Explore"
      screen): avatar, bio, XP/streak stats, own post grid.
- [ ] Search (`search.tsx` is a stub): users, tags, language filter.
- [ ] Backend: Follow endpoints (schema ready, no controller yet).

### Phase 3 — AI post intelligence — not started
- [ ] Backend `AiModule`/`AiService`: Claude API call on post publish for
      language detection + summary + tags; heuristic fallback (regex/
      keyword based) when `ANTHROPIC_API_KEY` is unset.
- [ ] `POST /post/:id/explain` — on-demand code explanation, cache the
      result on the post.
- [ ] Frontend: show AI summary/tags on `PostCard`; "Explain this code"
      expandable panel with a loading state.

### Phase 4 — Daily streaks + leaderboard — not started
- [ ] Backend: `GET /challenge/today`, `POST /challenge/:id/submit`
      (writes `ChallengeSubmission`, updates `currentStreak`/
      `longestStreak`/`xp`/`lastActiveDate` on `User`), `GET /leaderboard`.
- [ ] A daily-reset rule for streaks (miss a day → `currentStreak` resets to
      0; schema/data already models this, logic doesn't exist yet).
- [ ] Frontend: a "Today" tab — challenge card, streak flame counter,
      submit flow, leaderboard list; flame/XP badges on profile.

### Phase 5 — Polish — not started
- [ ] Haptics on like/streak actions, optimistic UI, pull-to-refresh,
      skeleton loaders, empty/error states throughout.
- [ ] Richer final seed pass once real screens exist (current seed data was
      sized for API testing, not UI review).
- [ ] Full smoke test in the browser/iOS simulator across the golden path:
      sign up → post → like → daily challenge → streak → AI explain.

## Local dev

```bash
# backend
cd devsgram-backend
docker compose up -d dev-db
pnpm install
npx prisma migrate dev
pnpm run db:seed       # idempotent for users/challenges only, see note above
pnpm run start:dev     # http://localhost:8000

# frontend
cd devsgram
pnpm install            # or npm/yarn, matches whatever is already installed
pnpm start               # expo start
```

Seeded login: any of `aminoxix@duck.com`, `ada@devsgram.dev`,
`kernel@devsgram.dev`, `riya@devsgram.dev`, `py@devsgram.dev`,
`css@devsgram.dev`, password `devsgram123` for all.
