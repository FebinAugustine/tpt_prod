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
| Toolchain | AGP 9.3.3, Gradle 9.6.0, Kotlin 2.4.21, KSP 2.3.15, Hilt 2.61, compileSdk 37.1 / targetSdk 36, minSdk 24, Java 17 (refreshed 2026-12-16) |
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
- [x] (2026-12-16) AGP 9.3.3, Gradle 9.6.0, **Kotlin 2.4.21** (2.5.0 blocked: Hilt 2.61 only reads Kotlin metadata ≤ 2.4 — retry when a newer Hilt ships), KSP 2.3.15, Hilt 2.61, compose BOM 2026.12.00, core-ktx 1.19.1, lifecycle 2.11.1, activity 1.13.0, navigation 2.10.2, datastore 1.3.0, hilt-lifecycle-viewmodel-compose 1.4.0, coroutines 1.11.0, serialization 1.13.0, coil 3.7.0, okhttp 5.5.1, zxing 3.5.4, splashscreen 1.2.0; Java 17. All versions checked against Google Maven / Maven Central.
  - compileSdk → **37.1** (required by the AAR metadata of Compose 1.13 / core 1.19 / Coil 3.7); targetSdk stays 36.
  - Material3 1.5 removed `MenuAnchorType` → `ExposedDropdownMenuAnchorType` (13 sites). `hiltViewModel` import moved to `androidx.hilt.lifecycle.viewmodel.compose` (28 files). AutoMirrored `HelpOutline`/`Logout`; new `ListItem` overload; logout no longer swallows `CancellationException`.
  - Verified: debug + benchmark (R8) + unit tests + lint green; R8 build launches on emulator (single splash → Login, no crash).
- [ ] Remaining deprecation: password fields use `PasswordVisualTransformation` (Login/Register, 6 warnings) → migrate to `OutlinedSecureTextField` (state-based TextField) — UI change, do with Slice 4 tests
- [x] `androidx.core:core-splashscreen` for the system splash (done in Slice 3d)

### Slice 3b — UI polish found in smoke test
- [x] `core:common` `Money.format()` everywhere (21 call sites): `₹4,000`, `₹1,50,000`, `₹1,234.50`; 9 unit tests
- [x] `Money.discountPercent()` = website's `Math.round` rule; card and detail both show 56%

### Slice 3c — onboarding + admin view switch (2026-12-15)
- [x] First-run onboarding (`:feature:auth` `OnboardingRoute`): 4 pages (authentic products, UPI pay, delivery, offers/trainer pricing), Skip, animated dots, "Create account" / "I already have an account"; shown once per install (`OnboardingPreferences`, DataStore `tpt_onboarding`). Splash → onboarding only when logged out and not yet seen. Verified on R8 build.
- [x] Admin view switch: `ExtendedFloatingActionButton` in the app Scaffold for `role == "admin"` ("Admin" on store screens → Admin Dashboard; "Store view" on the dashboard → Home; back stack reset so Back exits). Hidden on auth/onboarding, product detail, cart, checkout and admin sub-screens (they have their own "+" FAB). Customer account verified: no FAB. **Admin side not yet verified on device** (no admin test login) — Febin to check.

### Slice 3d — pre-release audit findings (2026-12-15)
Already production-correct: applicationId `com.thepowertrainer.app`; R8 + line-number mapping; upload signing from `~/.gradle/gradle.properties` (no keys in repo); release API `https://thepowertrainer.cloud/api/v1/`; cleartext only in the debug manifest; HTTP logging NONE in release; Keystore-encrypted tokens; backup rules exclude token/home-cache DataStores; scoped FileProvider; edge-to-edge; targetSdk/compileSdk 36, minSdk 24; only INTERNET + ACCESS_NETWORK_STATE; account deletion in app + `/delete-account` on web; no `Log.d`.
Fix before upload (items 1–5 **done 2026-12-15**: launch-or-copy-to-clipboard + toast on Contact; social row removed until the client sends real URLs — web Footer/About still use placeholders; core-splashscreen 1.0.1, system splash held until the session gate resolves (max 2 s), verified on R8 build; PttImage log debug-only; AutoMirrored Article):
1. `ContactScreen.kt` — 3 `startActivity` calls (mailto, dial, social) have no `ActivityNotFoundException` handling → crash on devices without a mail/dialer app (tablets, Chromebooks, Play pre-launch report).
2. `ContactScreen.kt` social links are placeholders (`https://facebook.com` …) — use the client's real pages or remove the row.
3. Android 12+ double splash (system splash, then Compose `SplashScreen`) — adopt `androidx.core:core-splashscreen` (brand icon + green background) and keep the Compose screen only as the session gate, or drop it.
4. `PttImage.kt` `Log.w` with full image URL runs in release — gate on `BuildConfig.DEBUG` (designsystem needs `buildConfig = true`) or drop the URL.
5. `Icons.Filled.Article` deprecated (AdminDashboardScreen.kt:124, PressAdminScreen.kt:148) → `Icons.AutoMirrored.Filled.Article`.
6. Stale libs: core-ktx 1.10.1, lifecycle 2.6.1, Kotlin 2.2.10, coroutines 1.9.0, serialization 1.7.3, Coil 3.0.4, AGP 9.3.1 (Studio max 9.3.3), Gradle 9.5 → Slice 3.
7. Tests: only `MoneyTest` + template `Example*Test` (delete those). Add ViewModel/repository tests for auth/session refresh, cart, checkout, then CI (Slice 4). No baseline profile yet.
8. ~~Not yet exercised on the R8 build against prod~~ — done 2026-12-16, see §Prod smoke test.
9. Cosmetic: Inter font TODO (Type.kt); theme still named `Theme.Mobile`.
Play Console inputs still open: upload keystore (Febin runs keytool), AAB, listing + customer-only screenshots, Data safety (name, email, phone, addresses, purchase history, UPI txn ref; encrypted in transit; deletion available), content rating, app access = review account, privacy URL `/privacy`, deletion URL `/delete-account`, signed brand authorization letter.

### Backlog (backend)
- [ ] Nest cache is not actually Redis (cache-manager v6 + v5 store): per-replica product/category caches → stale reads after admin edits. Move to `@keyv/redis`.
- [x] **Security (found 2026-12-16, step 4 prep): `POST /orders` trusted client prices/totals** (`...createOrderDto` saved as-is) → any user could create a ₹1 order for any product via the API. Fixed in code: `orders/order-pricing.ts` — each unit price must be one the product allows for that user (`price`, `offerPrice`, `trainerPrice` only if `isVerified`), unknown/inactive/out-of-stock products rejected, subtotal/total recomputed and the client's totals must match (UPI amount paid = recorded total), shipping forced 0, name/images from DB. 13 Jest tests. **Deployed 2026-12-16 ~03:03 IST** (backend only, image `2ffe4a77d545`, rollback `tpt_prod-backend:rollback-75bca71`); verified by a real app order on prod. Side effect: a cart holding a stale price now gets "price has changed" (re-add the item) instead of ordering at the old price.
- [ ] Public `GET /products` returns inactive products (admin page lists through it). Web filters client-side; app now does too (2026-12-16). Proper fix: `?includeInactive=true` honoured for admins only.
- [ ] Web cart: verified trainer lines charge `offerPrice || price`, so trainers pay the offer price, not `trainerPrice` (frontend `product/[id]` + `cartStore`). Confirm intended pricing with the client.

### Slice 4 — quality gates (2026-12-16)
- [x] Template `ExampleUnitTest`/`ExampleInstrumentedTest` deleted. JVM test stack (JUnit4, coroutines-test, MockK, Turbine) added to every library module by `AndroidLibraryConventionPlugin` (`unitTests.isReturnDefaultValues = true`).
- [x] Unit tests — 34 green (`gradlew testDebugUnitTest`):
  - `TokenAuthenticatorTest` (9, MockWebServer): refresh + retry, `{success:false}`/401/403 → session ended, 5xx/429/garbage/network error → session kept, already-rotated token, retry-loop guard, no refresh token, 8 parallel 401s → exactly one refresh. Test seam: internal constructor takes the refresh URL + client.
  - `CartRepositoryImplTest` (7), `CartViewModelTest` (2), `CheckoutViewModelTest` (7), `MoneyTest` (9).
- [x] **Bugs found and fixed while writing the tests:**
  - Cart lost updates under rapid taps (read → modify → write as separate DataStore calls). Now `CartLocalStore.update {}` = one `edit` transaction; covered by a 50-way concurrency test. Non-positive adds ignored.
  - Checkout could place **two orders** on a double tap (`canPlaceOrder` ignored `isPlacingOrder`; flag was set inside the coroutine). Guarded + set synchronously; UPI txn id/reference sent trimmed. Covered by test.
  - Logout no longer swallows `CancellationException`.
- [x] Baseline profile: `:baselineprofile` module (`androidx.baselineprofile` 1.5.0, connected device), `profileinstaller` in `:app`. Regenerate with an emulator running: `gradlew :app:generateReleaseBaselineProfile` → commit `app/src/release/generated/baselineProfiles/`. Covers cold start → splash → onboarding/Login (no logged-in journey: would need review creds on the device). AGP 9 gotchas handled in `app/build.gradle.kts`: plugin's `nonMinifiedRelease` inherited `optimization.enable` (R8 obfuscated the profile) → disabled in `finalizeDsl`; helper build types debug-signed when no upload key.
- [x] CI (`.github/workflows/`): `mobile.yml` (unit tests + lint + assembleDebug, JDK 21), `backend.yml` (Node 22, `npm ci`, build, Jest), `frontend.yml` (Node 22, `npm ci`, Vitest, `next build`). Path-filtered, `contents: read`, no secrets, no deploy. Release/AAB builds stay local (signing key never in CI).
- [ ] Compose UI smoke test (launch → home → product → cart) — needs a logged-in test path; revisit with a fake backend
- [ ] Migrate Login/Register password fields to `OutlinedSecureTextField` (last 6 deprecation warnings)
- [ ] Frontend has 1 placeholder Vitest test; backend 6 Jest tests — real web coverage is separate work

### Prod smoke test — R8 build vs production (2026-12-16)
Benchmark build (R8, prod API) on emulator API 37; Febin typed every password.
- [x] Admin: dashboard, products list, **create** "TEST - not for sale" ₹1 (id `6b21b2dc…`), **edit** (weight), **delete**; orders list + **status change** (cancelled); **Backup & Export** orders → JSON → share sheet (FileProvider OK under R8); logout.
- [x] Customer (review account): Home, Shop, search, product detail, Buy Now → checkout (saved address) → UPI QR → order **#5b529fe1 ₹1 placed** through the new server-side price check → order detail; Contact (no social row, email opens Gmail); logout.
- [x] Cold start 1.98 s with baseline profile (2.6 s before). No crashes in logcat.
- Cleanup done: test product deleted, order #5b529fe1 cancelled (kept in DB as a record).
Issues found (fix before upload unless noted):
1. Order detail (after placing an order, and from Orders) has **no back arrow / bottom nav** — only system Back leaves it.
2. Order date shown as raw ISO (`2026-12-15T21:40:27.118Z`) → format in IST.
3. **Live UPI settings show merchant name "TPT Tester"** on the customer QR — Febin to set the real UPI ID/name (Admin → UPI Settings, web or app).
4. Admin product list shows MRP only (not offer price). Cosmetic.
5. Backend: `GET /products/:id` for a deleted id answers `200` with empty body (should be 404); `@CacheKey('products-id')` is a fixed key on a per-id route — harmless today (cache not actually Redis, interceptor not keying by it) but wrong; fix with the cache backlog item.
6. Review account has an older order #12d480b5 (₹4,000, payment verified, pending) — Febin to confirm it's a known test order.

### Slice 5 — Play release
See checklist below.

## 4. Play release checklist
> **Paused 2026-12-16** — waiting on the client: authorization letter, product-contents (DMAA/DMHA) confirmation, real social links; Febin sets the UPI merchant name. Resume order: CLAUDE.md "PROJECT PAUSED" checklist.

- [ ] Client confirms catalogue has no DMAA/DMHA / Play-restricted ingredients
- [ ] Real social media links in Contact screen (and web footer/About)
- [ ] UPI merchant name changed from "TPT Tester"
- [ ] Client signs the authorization letter (template drafted 2026-12-15)
- [x] Upload keystore generated by Febin 2026-12-16: `C:/keys/tpt-upload.jks` (PKCS12, RSA 4096, alias `upload`, valid to 2054), passwords only in `~/.gradle/gradle.properties` `TPT_UPLOAD_*` + Febin's password manager; **back up off-PC**. Upload cert SHA-256 `67:7E:EE:CF:D4:2D:72:90:E5:9B:9B:D4:FC:44:27:DE:B9:27:52:EB:8B:A0:10:F5:18:73:EE:63:46:69:95:E2` (public; Play asks for it on upload-key reset)
- [x] `bundleRelease` AAB signed + `jarsigner -verify` OK (versionCode 1, baseline profile inside) — 2026-12-16; rebuilt with the new launcher icon (6.1 MB, same upload cert). Upload `mapping.txt` with it.
- [x] Web privacy policy §8 "Android App" live (frontend `7cd6c8a` deployed 2026-12-16, rollback `tpt_prod-frontend:rollback-d5b1c0e`) → use `https://thepowertrainer.cloud/privacy` as the Play privacy URL.
- [ ] Listing / App content / Data safety / content rating answers: drafted in `docs/mobile/play-store.md`
- [x] Privacy policy "Android app" section + URL `https://thepowertrainer.cloud/privacy` — live 2026-12-16
- [x] Account deletion: in-app (Profile → Delete Account) + web URL `https://thepowertrainer.cloud/delete-account` (live); backend deletes user, addresses, orders and sessions
- [ ] Data safety form (personal info: name, email, phone, address; financial: UPI transaction IDs; encrypted in transit; deletion available)
- [ ] Content rating questionnaire; target audience 18+ (supplements)
- [x] Store listing assets: text in play-store.md; `mobile/store/icon-512.png`, `feature-graphic.png`, `screenshots/01–07` (customer screens only) — regenerate with `make_store_assets.py`
- [x] Review/QA account (customer role, prod) created 2026-12-15 — credentials only in git-ignored `.secrets/play-review-account.txt` (repo is public); enter them in Play Console → App content → App access
- [ ] Internal testing track → production (organization account: closed-testing requirement does not apply)

## 5. Decisions (resolved 2026-12-15)
1. applicationId → `com.thepowertrainer.app`.
2. Admin screens ship in the app; excluded from store screenshots.
3. NexaVelos Play account = organization.
4. Support contact for listing: client's `supporttpt@gmail.com` (confirm phone).
