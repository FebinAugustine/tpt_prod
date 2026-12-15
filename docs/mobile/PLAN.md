# The Power Trainer — Android app plan

Owner: NexaVelos (Febin) for client The Power Trainer, Kochi.
Last updated: 2026-12-15. Detailed engineering log lives in `/CLAUDE.md`.

## 1. Publishing model
- **Brand:** The Power Trainer (client). App name, icon, listing, support email,
  website and privacy policy are the client's (`thepowertrainer.cloud`).
- **Play developer account:** NexaVelos (Febin's company) — **organization** account (already used for the NexaVelos app), so no 12-tester/14-day closed-test rule. Developer name shown on Play = NexaVelos.
- **Authorization:** client signs the brand authorization letter (Claude Doc "Brand authorization letter - The Power Trainer app on Google Play"); keep the signed PDF.
- **Admin screens:** ship in the Play build (web and app both have admin). **Never use admin screens in store screenshots.**
- **applicationId:** `com.thepowertrainer.app` (decided 2026-12-15) — permanent after first upload. Kotlin namespace stays `com.thepowertrainer.mobile` (internal).
- **Signing:** Play App Signing + a TPT-specific upload key (not the NexaVelos
  app's key), read from `~/.gradle/gradle.properties` (`TPT_UPLOAD_*`).

## 2. Current state (audited 2026-12-15)
| Area | State |
|---|---|
| Modules | `:app`, `:core:{common,network,designsystem}`, `:feature:{auth,home,catalog,cart,checkout,orders,wishlist,profile,addresses,content,admin}`; convention plugins in `build-logic/` |
| Toolchain | AGP 9.3.1, Gradle 9.5.0, Kotlin 2.2.10, KSP 2.3.9, Hilt 2.59.2, compileSdk/targetSdk 36, minSdk 24, Java 11 |
| Screens | Customer parity with web complete (home, catalog, search, product, cart, UPI checkout, orders, wishlist, addresses, profile, content/legal, contact). Admin parity complete (dashboard, users, products, orders, categories, banners, offer cards, careers, press, UPI settings, backup/export) |
| Auth vs live API | Login returns JWT pair in body; `Authorization: Bearer`; `TokenAuthenticator` refreshes via body `refreshToken` — **live in prod since 2026-12-15 deploy** |
| API base URL | debug `http://10.0.2.2:5000/api/v1/` (local docker), release `https://thepowertrainer.cloud/api/v1/` |
| Payments | UPI QR only (Razorpay not live on web either) — physical goods, Play Billing not required |

## 3. Slices
### Slice 1 — release hardening (2026-12-15)
- [x] Launcher/app label "The Power Trainer" (was "mobile")
- [x] R8 on for release, `proguard-rules.pro`, upload signing config, `benchmark` build type, `.debug` suffix
- [x] Auth tokens + home cache excluded from cloud backup / device transfer
- [x] No HTTP logging in release; `Authorization` redacted in debug
- [x] Dropped RC NDK pin; versionName 1.0.0
- [x] Error messages: every repository now uses `HttpException.backendMessage()` — reads this backend's `{success,error,statusCode}` error shape (was looking for `message`, so real errors never showed) and falls back by HTTP status (HTTP/2 reason phrase is `""`, which made login errors render blank)
- [x] R8 smoke test on emulator (benchmark build: 2.2 MB vs 21.4 MB debug; cold start ~1.8 s; failed-login path shows server message; no crashes)
- [x] Logged-in smoke test on R8 build with the review account: home feed, product detail, profile render; no crashes (2026-12-15)

### Slice 2 — security & session hygiene
- [x] Tokens encrypted at rest: `TokenCipher` (Android Keystore AES-256-GCM, `v1:` prefix) inside `TokenStorage`; legacy plaintext migrated on first read. Verified: session survives cold restart. Upgrade-from-plaintext path not reproduced on device (only affects pre-release dev installs; worst case one re-login)
- [x] `SessionManager.logout()` revokes the refresh token via `/auth/logout`, then clears local state (Profile + Admin). Verified on prod: user's refresh-token count 3 → 2 on logout. Delete-account clears locally (server already deleted everything)
- [x] `TokenAuthenticator`: refreshes serialized (parallel 401s no longer race the rotating token and log the user out); only a real rejection (401/403 or `{success:false}`) ends the session → `SessionEvents.expired` → nav host sends user to Login with a toast; network errors/5xx/429 keep the session

### Backend security fixes found during slice 2 (2026-12-15)
- [x] `/auth/refresh` never checked the token id against the user's list → revoked (logged-out) refresh tokens still worked (confirmed on prod). Now rejected; 30 s Redis grace window after rotation so parallel web refreshes don't fail. Unit tests: `auth.controller.refresh.spec.ts`
- [x] `/auth/profile`, login and add-user responses leaked `refreshTokens` ids and reset-password fields → `AuthService.toPublicUser()`
- [x] Backend deployed `9898080` (2026-12-15) after a rolled-back first attempt (`da97b56`: Nest cache is per-process, parallel web refreshes failed across the 2 replicas). Grace window now in MongoDB TTL collection `refresh_token_rotations`; verified 12/12 parallel refreshes

### Slice 3 — toolchain refresh (align with NexaVelos reference app)
- [ ] AGP 9.3.3, Gradle 9.6.0, Kotlin 2.5.x, compose BOM 2026.12.00, core-ktx 1.19, lifecycle 2.11, activity 1.13, navigation 2.10, datastore 1.3, coroutines/serialization current, coil 3.7, okhttp 5.5; Java 17
- [ ] Fix remaining deprecations (`Icons.Filled.Article` etc.)
- [ ] `androidx.core:core-splashscreen` for the system splash (Android 12+ double-splash)

### Slice 3b — UI polish found in smoke test
- [x] `core:common` `Money.format()` everywhere (21 call sites): `₹4,000`, `₹1,50,000`, `₹1,234.50`; 9 unit tests
- [x] `Money.discountPercent()` = website's `Math.round` rule; card and detail both show 56%

### Slice 3c — onboarding + admin view switch (2026-12-15)
- [x] First-run onboarding (`:feature:auth` `OnboardingRoute`): 4 pages (authentic products, UPI pay, delivery, offers/trainer pricing), Skip, animated dots, "Create account" / "I already have an account"; shown once per install (`OnboardingPreferences`, DataStore `tpt_onboarding`). Splash → onboarding only when logged out and not yet seen. Verified on R8 build.
- [x] Admin view switch: `ExtendedFloatingActionButton` in the app Scaffold for `role == "admin"` ("Admin" on store screens → Admin Dashboard; "Store view" on the dashboard → Home; back stack reset so Back exits). Hidden on auth/onboarding, product detail, cart, checkout and admin sub-screens (they have their own "+" FAB). Customer account verified: no FAB. **Admin side not yet verified on device** (no admin test login) — Febin to check.

### Backlog (backend)
- [ ] Nest cache is not actually Redis (cache-manager v6 + v5 store): per-replica product/category caches → stale reads after admin edits. Move to `@keyv/redis`.

### Slice 4 — quality gates
- [ ] Unit tests: use cases, repositories (MockWebServer), TokenAuthenticator
- [ ] Compose UI smoke test: launch → home → product → cart
- [ ] Baseline profile (startup)
- [ ] CI: GitHub Actions `assembleRelease` + tests on PR (mobile not deployed to server)

### Slice 5 — Play release
See checklist below.

## 4. Play release checklist
- [ ] Client signs the authorization letter (template drafted 2026-12-15)
- [ ] Upload keystore generated by Febin, stored outside repo, backed up
- [ ] `bundleRelease` (AAB) signed; mapping.txt uploaded
- [ ] Privacy policy URL: `https://thepowertrainer.cloud/privacy` (must mention app data: account, addresses, orders, device tokens)
- [x] Account deletion: in-app (Profile → Delete Account) + web URL `https://thepowertrainer.cloud/delete-account` (live after next frontend deploy); backend deletes user, addresses, orders and sessions
- [ ] Data safety form (personal info: name, email, phone, address; financial: UPI transaction IDs; encrypted in transit; deletion available)
- [ ] Content rating questionnaire; target audience 18+ (supplements)
- [ ] Store listing: title, short (80) / full (4000) description, 512 icon, 1024×500 feature graphic, ≥2 phone screenshots — **customer screens only, no admin screens** (use `store/` layout from NexaVelos reference)
- [x] Review/QA account (customer role, prod) created 2026-12-15 — credentials only in git-ignored `.secrets/play-review-account.txt` (repo is public); enter them in Play Console → App content → App access
- [ ] Internal testing track → production (organization account: closed-testing requirement does not apply)

## 5. Decisions (resolved 2026-12-15)
1. applicationId → `com.thepowertrainer.app`.
2. Admin screens ship in the app; excluded from store screenshots.
3. NexaVelos Play account = organization.
4. Support contact for listing: client's `supporttpt@gmail.com` (confirm phone).
