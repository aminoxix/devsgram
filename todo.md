# devsgram — project plan & status

"Instagram for developers": simple, sober, minimal UI with strong interaction
polish, code-first posts, a daily coding-streak game, and AI post intelligence
baked in. Two repos: `devsgram` (Expo/React Native frontend, this repo) and
`devsgram-backend` (Go + Postgres, sibling directory; NestJS + Prisma until
December 2026, so older entries below mention those).

The product surface grows well past the initial feed/profile/streak MVP —
communities, live audio rooms, reels, stories, and a creator verification +
portfolio system are all real planned phases (see Phase 5 onward below), not
hypothetical. Payment/billing is the one deliberately deferred piece: every
other feature should be built as fully real and working, just free/unpaid
for now.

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
- [x] Upgraded Expo SDK 56 → 58 (`npx expo install expo@^58.0.0 && npx expo
      install --fix`, plus a manual `react-test-renderer` bump to match
      `react`). Needed because the public Expo Go app only ever supports the
      *current* SDK (58) — a project on an older SDK can't open in it at
      all, verified on a physical iPhone via Expo Go. This also fully fixed
      the `@react-navigation/native`/`expo-router` incompatibility noted
      before (no more env var workaround needed): `DarkTheme`/
      `DefaultTheme`/`ThemeProvider` are now imported straight from
      `expo-router`, which re-exports them, so `@react-navigation/native`
      was removed as a dependency entirely.
- [x] The SDK bump's TypeScript jump (5.8 → 6.0.3) broke `tsc`'s whole-
      program check on the cross-repo `import type { PostDTO } from
      "../../devsgram-backend/src/..."` in three frontend files — NestJS's
      legacy decorator syntax no longer type-checks under the frontend's
      own tsconfig. Replaced those with a local `types/post.ts` owned by
      the frontend, decoupling it from the backend's internal NestJS/
      class-validator types entirely (the cross-repo import was already a
      known fragility; this is the fix, not a workaround).
- [x] Two small SDK-58-only type fixes: `ExternalLink.tsx`'s `href` needed
      a cast to expo-router's stricter typed-route union; `new.tsx`'s
      Drafts/Publish buttons needed their `onPress` wrapped to discard the
      event object, since react-hook-form's handler type and React
      Native's native event type stopped unifying.
- [x] Added `glob`/`minimatch` overrides — jest 30's own transitive
      dependencies (`babel-plugin-istanbul` → `test-exclude`) pulled in
      versions with known moderate-severity advisories; `npm audit` is
      clean now.
- [x] One known, low-priority loose end: `components/__tests__/
      ThemedText-test.tsx` fails `tsc --noEmit` (`it`/`expect` not found) —
      a typing collision in `@types/jest@30`, most likely with Node's own
      test-runner globals from `@types/node`. Doesn't affect Jest itself
      (which uses Babel, not `tsc`) or Metro bundling, so it's cosmetic for
      now; revisit if a CI typecheck gate gets added later.

Backend still has no `ANTHROPIC_API_KEY` or Azure blob credentials set —
AI calls will run in offline/heuristic mode and asset upload will not work
until those are added to `devsgram-backend/.env`.

### Phase 1 — Design system ✅ done
- [x] Palette + typography tokens (`constants/Colors.ts`,
      `constants/Typography.ts`): near-monochrome (off-white/near-black)
      + one muted accent, hairline borders instead of shadows, JetBrains
      Mono (code/handles) + Inter (body/headings) via `@expo-google-fonts`.
- [x] `ThemedText`/`ThemedView` rebuilt on the new tokens (`muted`/`mono`
      text variants, a bordered `surface` view variant for cards).
- [x] All five tab screens (feed, search, composer, chat, profile) and
      `PostCard` rebuilt on the new system; `PostCard` now shows the
      author handle, a relative timestamp (`utils/formatRelativeTime.ts`),
      a language pill, and like/comment counts.
- [x] Deleted the remaining stock Expo-template chrome: `ParallaxScrollView`,
      `Collapsible`, `HelloWave`, `ExternalLink` (unused after the profile
      rewrite), the React/Expo logo assets, and the `SpaceMono` font.
- [x] Custom animated bottom tab bar (`components/navigation/CustomTabBar.tsx`):
      an SVG-notched bar with a raised circular "Post" FAB, icon-only
      buttons (no labels) with a spring press animation and a web hover
      highlight, proper tab/button accessibility roles and labels, and
      `tabLongPress` support — replacing the default tab bar.
- [x] Fixed a real bug this surfaced: `app.json`'s `web.output: "static"`
      made Expo Router server-render pages with **no client hydration
      bundle at all** in dev — the web app was a dead, non-interactive
      shell. Switched to `"single"` (this app has no SEO/static-content
      need). Verified with a real production `expo export` that `"single"`
      ships a bare client shell with no prerendered markup, so it's also
      safe to drop `hooks/useColorScheme.web.ts`'s hardcoded `'light'`
      (which existed specifically to guard a hydration mismatch that no
      longer applies).
- [x] Upgraded Expo SDK 56 → 58 so the app can actually open in the public
      Expo Go app (it only ever supports the current SDK) — see the Phase 0
      log above for what that touched.
- [x] Ran an 8-angle code review before committing; fixed a real crash
      risk (`PostCard` assumed `Post.assets` was always an array — guarded
      it), a year-boundary bug in `formatRelativeTime` (`"0y"` instead of
      `"1y"`/`"12mo"` for a post 360–364 days old), a masked test failure
      (the `ThemedText` snapshot had silently started asserting `null` —
      a React 19 test-renderer timing issue needing `act()`, not caught
      because `jest -u` was run without checking *why* the snapshot
      changed), and the custom tab bar's reported height not matching its
      real size (content was getting padded for the wrong height).

### Phase 2 — Core social flows ✅ done
- [x] Login/signup screens; JWT stored via `expo-secure-store`; auth
      context/provider; `new.tsx`'s hardcoded `authorId` replaced with the
      logged-in user.
- [x] Like/comment endpoints + wiring (`POST /post/:id/like`,
      `POST /post/:id/comment`, etc.) — backend commit `809bcc8` ("P2
      backend — likes, comments, follows, search, chat").
- [x] Profile: wired to the real logged-in user (avatar, bio, XP/streak
      stats, own post grid).
- [x] Search: wired to real queries (`/search?q=`, users + posts).
- [x] Backend: Follow endpoints.
- [x] Chat backend: conversations modeled as N-participant from the start
      (`/conversation`, `/conversation/:id/messages`,
      `/conversation/:id/message`), built alongside the rest of P2 backend.
      The frontend chat UI itself (DM list, thread, composer) shipped as
      its own stacked phase once the social-flow UI landed — see
      `feat/p3-chat` (PR #6) — since it's a big enough surface to review on
      its own.

### Phase 3 — AI post intelligence ✅ done
- [x] Backend `AiModule`/`AiService`: Claude API call (via raw `fetch`, no
      SDK dependency) on post publish for language detection + a one-line
      summary + topic tags; regex/keyword heuristic fallback used both when
      `ANTHROPIC_API_KEY` is unset and when a live call throws (timeout,
      5xx, malformed response) -- a 401/403 specifically logs at `error`
      level instead of `warn`, since that means the key itself is wrong,
      not a transient blip. AI fields are computed server-side only on
      publish and never taken from client input; `update()` only
      recomputes when the title/content actually changed (or the post is
      newly published) to avoid a wasted API call on a no-op save, and
      clears all AI fields back to null/`[]` on unpublish -- same "a draft
      never carries AI fields" invariant `create()` enforces.
- [x] `POST /post/:id/explain` — on-demand code explanation, cached on
      `Post.aiExplanation`. Only a real Claude-sourced explanation is ever
      cached (a heuristic one isn't), so a transient outage or unset key
      doesn't permanently stick a degraded answer to a post. Deduped
      per-post across concurrent requests so two near-simultaneous taps
      can't trigger two Claude calls for the same cache slot. List
      endpoints (`/post/all`, `/post/published`) explicitly `select` around
      this column so it never rides along on every feed/profile/search
      response.
- [x] Frontend: `PostCard` shows the AI summary/tags on every post card and
      an "Explain this code" toggle with a loading state, reentrancy-safe
      against a rapid double-tap.
- [x] Found a real pre-existing gap while wiring this up: nothing in the
      backend actually loaded `.env` into `process.env` except Prisma's own
      narrow, schema-scoped resolution of `DATABASE_URL` -- every other
      `.env` var (`ANTHROPIC_API_KEY`, `AZURE_BLOB_STORAGE_*`,
      `JWT_EXPIRES_IN`) was silently inert unless exported into the shell
      directly. `JWT_SECRET` had a dev fallback masking it there, so it
      went unnoticed until AI mode's heuristic-vs-live difference made it
      observable. Added `dotenv` and `import 'dotenv/config'` as the first
      line of `main.ts` (root-cause fix, not scoped to just the AI vars).
- [ ] Not fixed, deliberately: AI analysis still runs synchronously inside
      `create`/`update`, so a slow Claude response adds latency to
      publishing (bounded to a few seconds by a timeout, not unbounded).
      Moving this off the request path needs real job-queue infra this
      project doesn't have yet -- same reasoning as Phase 6 being flagged
      "infra-heavy, budget time accordingly" rather than bolted on here.
      Revisit if publish latency actually becomes a problem.

### Phase 4 — Daily streaks + leaderboard ✅ done
- [x] Backend: `GET /challenge/today`, `POST /challenge/:id/submit`
      (writes `ChallengeSubmission`, updates `currentStreak`/
      `longestStreak`/`xp`/`lastActiveDate` on `User`), `GET /leaderboard`.
      No code-execution sandbox exists in this project, so "passed" means
      "submitted something today," not real correctness grading -- a
      proper judge is its own infra-heavy phase, not a bolt-on here.
      `submit()`'s create+update run in a single transaction, with the
      unique-constraint violation from a true concurrent double-submit
      caught and reported as the same clean 409 a sequential one gets
      (verified live: two concurrent submits for one user/challenge award
      XP exactly once, not twice).
- [x] A daily-reset rule for streaks: a read-time `effectiveStreak()`
      helper (`src/common/date.helpers.ts`) treats a streak as dead for
      display once `lastActiveDate` is more than a day stale, without an
      eager cron job -- the DB column itself only resets the next time
      that user submits again. Applied consistently everywhere a streak is
      displayed (`/challenge/today`, `/leaderboard`, and `/auth/me` via
      `JwtStrategy`), so Profile and Today never disagree about the same
      user's streak.
- [x] Frontend: a "Today" tab — challenge card, streak flame counter,
      submit flow, leaderboard list; flame/XP badges already existed on
      Profile's stats row from Phase 1, now fed consistent numbers.
- [x] Nav: the bottom tab bar grew from 5 routes to 7 (Home, Search, Reels,
      Post-FAB, Chat, Today, Profile) -- `CustomTabBar`'s notch-centering
      math was generalized from a hardcoded `width/2` to
      `(fabIndex + 0.5) * (width/routeCount)`, so the FAB still sits
      exactly under its own slot regardless of how many tabs flank it (7
      total puts it dead-center again, 3 tabs on each side). Reels got a
      placeholder screen now, ahead of its real Phase 7 build-out, the
      same way Chat had one before Phase 3.
- [x] Moved Profile's "Sign out" from an inline text link at the bottom of
      a scrollable list into a header icon button -- reachable without
      scrolling, consistent with Chat's compose-icon header pattern.

### Phase 5 — Communities ✅ done
- [x] Backend: `Community` (name, slug, description, visibility), `Membership`
      (user ↔ community, role: owner/moderator/member), `Channel` (a
      community has one or more text channels) models; full CRUD +
      join/leave/members/remove-member endpoints. `Post` gained an optional
      `channelId` (null = public feed; set = a community post) -- every
      existing post-reading path (`getAll`/`getAllPublished`/`getAllDrafts`,
      global search, likes, comments, AI explain) was updated to exclude or
      gate channel posts behind membership, not just the new endpoints.
      `PRIVATE` visibility only affects the browse/search listing
      (discoverability) -- anyone can still join via a direct link/id, no
      invite step; a real invite/request-to-join flow is future work.
      `MODERATOR` is a real schema role nothing promotes a member to yet --
      every permission check that allows it currently only ever matches
      `OWNER` in practice. **Closed in the Phase 5 polish pass below.**
- [x] Frontend: browse/search communities, create one, a community's own
      screen (description, member count, join/leave, channel list, member
      list, and an owner-only delete-community action with inline confirm
      -- `leave()` refuses to let an owner leave, so delete is their only
      in-app exit), a channel's post list (reusing `PostCard`), and a
      simple channel post composer. Reachable via a new "Communities" icon
      in the Home feed header rather than a 7th tab, so Phase 4's nav
      layout stays as asked.
- [x] Permissions: only owners/moderators can edit community settings,
      remove members, or create channels; deleting the community is
      owner-only. Posting/editing a post inside a channel re-checks the
      author is still a member on every write, not just at creation.
- [x] Found and fixed a real pre-existing gap this surfaced: `findPublishedPostOrThrow`
      (shared by likes, comments, and AI explain) and global search had no
      concept of channel membership at all -- a community's content,
      including a PRIVATE one's, was fully readable/likeable/commentable by
      any non-member who obtained a post id, and searchable by anyone.
      Fixed by threading an optional `userId` through the shared helper and
      adding `channelId: null` to the search query.
- [x] **Phase 5 polish pass** (`feat/p6-polish` backend / `feat/p7-polish`
      frontend, stacked on the branches above): closed the `MODERATOR` gap
      noted above -- owners can now promote a member to `MODERATOR`
      (`PATCH /community/:id/members/:userId`), and owners/moderators can
      demote a `MODERATOR` back to `MEMBER` at the same permission bar
      `removeMember` already used (demotion is strictly milder than outright
      removal, so gating it stricter would've been inconsistent). Also
      shipped alongside this since they touched the same screens: login now
      accepts a username or email in one `identifier` field (the old
      `includes('@')` heuristic could permanently lock out a username
      containing `@`), search ranks exact/prefix/contains matches the way
      Instagram does (shared `sortByMatchRank` helper, applied to both user
      and community-name search), and Search's tab now shows a Discover
      feed by default with a clearable "Recent" search history on focus,
      matching Instagram's pattern.

### Phase 6 — Live Rooms ✅ done (web + native)
- [x] Research spike first: compared LiveKit, Daily, and Agora on free-tier
      pricing and React Native/Expo fit. Picked LiveKit -- open-source, a
      free Cloud tier with no credit card, no reported "suspended on
      overage" risk. Separately found a real architecture blocker not in
      the original plan: this project has stayed on plain Expo Go the
      whole way (no `expo-dev-client`, no `eas.json`), and every mainstream
      WebRTC SDK (LiveKit's React Native SDK included) needs native modules
      Expo Go doesn't ship. Scoped to **web only for now** rather than
      pulling in an EAS dev-client build -- native shows a "available on
      web for now" placeholder instead.
- [x] Backend: `LiveRoom`/`LiveRoomParticipant` tied to a community (host,
      speakers, listeners, raised hands, started/ended timestamps);
      create/end/join/leave/raise-hand/promote/demote endpoints. No
      websocket transport added -- raised-hand/role state is polled via
      `GET /live-room/:roomId/participants`, matching the project's
      existing "focus-refetch/poll, not push" style used everywhere else
      (chat, Stories).
- [x] Frontend: `app/live-room/[roomId].tsx` (speaker/listener lists,
      raise-hand, host promote/demote, leave/end), a "🔴 live" banner / "Go
      live" button on the community screen. `lib/liveRoomClient.web.ts`
      carries the real `livekit-client` integration; `lib/liveRoomClient.ts`
      is a native stub picked automatically by Metro's platform-extension
      resolution.
- [x] Backend PR #15, frontend PR #15 -- 8-angle review ran on both diffs
      together. Fixed: a real race in room creation (two concurrent "Go
      live" taps could both pass the `findFirst` check under Postgres's
      default isolation -- closed with a partial unique index + a caught
      P2002, since Prisma's schema DSL can't express a conditional unique
      constraint); inconsistent authorization (`end()` allowed any
      OWNER/MODERATOR, `promote`/`demote` only the room's literal creator --
      unified, and reused `CommunityService.requireRole` instead of a
      second hand-rolled check); a DB/LiveKit ordering bug where a role
      flip was written to Postgres before the LiveKit permission grant,
      risking the two disagreeing if the external call then failed; the
      "Go live" button having no platform gate, so native could create an
      active room it then couldn't join or end; and a few reuse/efficiency
      cleanups (memoized LiveKit client, `Promise.all`'d independent
      fetches, a shared `canPublishRole`/`isSpeakerRole` predicate instead
      of three ad hoc restatements).
- [x] Native audio (Android + iOS): added `@livekit/react-native` +
      `@livekit/react-native-webrtc` and their Expo config plugins, rewrote
      `lib/liveRoomClient.ts` as a real native implementation (was a stub)
      mirroring `lib/liveRoomClient.web.ts`'s API, and removed the
      `Platform.OS !== "web"` gate on the "Go live" button. Verified
      end-to-end on both a custom Android dev-client build (emulator) and an
      iOS Simulator dev-client build: real mic capture, a genuine LiveKit
      connection, and the roster poll correctly reflecting the live
      publisher -- confirmed independently via each OS's own mic-in-use
      indicator, not just app-level state.
- [x] Real-time "who's speaking" indicator: a pulsing ring around a
      speaker's avatar, driven by LiveKit's own audio-level-based
      `RoomEvent.ActiveSpeakersChanged` (not the static HOST/SPEAKER role),
      added to `lib/liveRoomClient.ts`/`.web.ts` and the live-room screen.
      Also folds into the existing role label text for screen readers.

### Phase 7 — Reels ✅ done
- [x] Nav slot + placeholder screen already exist (`app/(tabs)/reels.tsx`,
      added in Phase 4's tab-bar reorg) so the tab bar wouldn't need
      another reshuffle when this phase actually lands.
- [x] Backend: a `Reel`/`ReelLike` content type (short vertical video,
      distinct from `Post` -- its own feed/ranking/aspect ratio rather than
      another `Post` variant), reusing the existing Azure blob upload flow.
      Feed ranking is newest-first only -- a real "for you" ranking needs
      engagement signals (watch time, replay rate) this project doesn't
      track yet, same "infra this doesn't have" call Phase 6 (Live Rooms)
      makes. Thumbnail generation is client-side only
      (`expo-video-thumbnails`, native only) -- there's no server-side
      video processing in this project, so a reel posted from web has no
      poster frame.
- [x] Frontend: a vertical swipeable feed (`FlatList` with paging +
      viewability tracking so only the on-screen reel plays/decodes;
      neighboring cards show their thumbnail as a static poster instead of
      a live player), record/pick a video (`expo-image-picker`), caption,
      like. No trim step before publish -- out of scope for this pass.
- [x] Found and fixed a real pre-existing bug this surfaced: `/asset/upload`
      had no auth guard at all, and even guarded, trusted the client's
      filename as the literal blob name -- any authenticated user could
      overwrite another user's blob by name collision, or request a SAS
      token for an arbitrary extension. Fixed with `JwtAuthGuard` plus a
      server-generated `${userId}/${randomUUID()}.${ext}` blob name checked
      against an extension allowlist.
- [x] Found and fixed a second pre-existing bug, in the already-shipped
      post composer's upload code (`app/(tabs)/new.tsx`, unexercised until
      now since this dev environment has no Azure credentials configured):
      wrapping the picked file in `FormData` for a raw blob PUT doesn't do
      what it looks like it does -- React Native's `FormData` encodes it as
      genuine multipart/form-data around the real bytes, sent under a
      `Content-Type` header that still claims the file's own mime type, so
      Azure would store the boundary-wrapped multipart bytes verbatim as
      the blob's content. Fixed by extracting one shared `uploadAsset()`
      helper (`lib/api.ts`) that reads the local file into a `Blob` via
      `fetch(uri).then(r => r.blob())` -- React Native's own `fetch`
      supports this for local URIs the same way browsers do for remote
      ones, no platform branch needed -- used by both the post composer and
      the new reel composer.

### Phase 8 — Stories ✅ done
- [x] Backend: `Story`/`StoryView` models (photo/video, `expiresAt` stored
      at create-time as `now() + 24h`). No cleanup cron job -- same
      read-time-expiry pattern as `effectiveStreak()` in
      `src/common/date.helpers.ts` -- every read filters
      `expiresAt: { gt: now() }` at query time instead. `StoryView` doubles
      as the viewed/unviewed ring state and a future "who viewed my story"
      list; self-views are excluded (an author viewing their own story
      never creates a row).
- [x] Frontend: `StoriesTray` atop the Home feed (own stack first, then
      others unseen-first), a capture screen (`app/stories/new.tsx`,
      camera/library, image or video), and a full-screen tap-to-advance
      viewer (`app/stories/[authorId].tsx`) -- image auto-advance on a
      timer, video auto-advance on `playToEnd`, shared ordering between
      tray and viewer so tap order always matches swipe order.
- [x] Backend PR #11, frontend PR #12 -- 8-angle review ran on both.
      Backend: fixed stack ordering (was newest-first, should be
      playback/oldest-first), `markViewed()` not excluding self-views, and
      `delete()` 404ing on an already-expired story with no recovery path;
      added a missing `@@index([expiresAt])`.
      Frontend: found and fixed a real reintroduced bug -- the viewer and
      the capture preview both recreated the exact `replaceAsync()`/
      `play()` video race `ReelCard.tsx` had already hit and documented
      (play() firing in the same tick as an async source swap); fixed by
      gating `play()` on the player's `status` reaching `"readyToPlay"` --
      same pattern then applied to the pre-existing, previously-unnoticed
      instance of this bug in the reel capture preview. Also fixed: the
      viewer silently falling back to group index 0 on an author-not-found
      race, a redundant mark-viewed POST on re-view, a dead `reload()` call
      that couldn't reach the tray's state, and `extensionFor`/
      `MediumQuality` duplicated between the reel and story capture
      screens (now shared via `lib/media.ts`).

### Phase 9 — Verification & portfolios ✅ done
- [x] Backend: a `Portfolio` model (title, sections/blocks, each block
      typed — text/image/project-link/embed — ordered list) owned by a
      user, separate from their profile bio; a `verificationTier` field on
      `User` (`none` / `verified` / `portfolio`) rather than a single
      boolean, so the two tiers can coexist and be extended later.
- [x] Frontend: a drag-and-drop portfolio builder (reorder/add/remove
      blocks), a public portfolio view linked from the profile screen,
      badge UI next to the username wherever it already appears
      (`PostCard`, profile, search results).
- [x] No payment logic in this phase — completing a portfolio grants the
      portfolio-tier badge directly; the general verification tier is
      admin/seed-grantable for now. Payment/billing is an explicitly
      separate, later phase (see below) — don't build Stripe or any
      charge flow as part of this one.

### Phase 10 — Payments (later; not started, not scoped yet)
- [ ] Deliberately deferred until the feature set above is built out.
      When it's time: pick a processor (Stripe is the default choice
      unless there's a reason not to), decide what's actually paid (the
      verification tiers and/or the portfolio builder, per earlier
      product decisions), and scope a real phase plan then rather than
      guessing at it now.

### Phase 11 — Polish — not started
- [ ] Haptics on like/streak actions, optimistic UI, pull-to-refresh,
      skeleton loaders, empty/error states throughout.
- [ ] Richer final seed pass once real screens exist (current seed data was
      sized for API testing, not UI review).
- [ ] Full smoke test in the browser/iOS simulator across the golden path:
      sign up → post → like → daily challenge → streak → AI explain →
      join a community → post a reel/story.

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
