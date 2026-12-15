# The Power Trainer — Google Play release pack

Drafted 2026-12-16 for the first upload (versionName 1.0.0, versionCode 1,
applicationId `com.thepowertrainer.app`, NexaVelos organization account).
Facts below are checked against the code (no analytics/ads/crash SDKs; data
leaves the device only to `https://thepowertrainer.cloud/api/v1/`; images
load from Cloudinary). Repo is public: **no credentials in this file.**

## 1. Store listing (Main store listing)

| Field | Value | Limit |
|---|---|---|
| App name | The Power Trainer | 30 (17 used) |
| Short description | Genuine whey, pre-workouts & supplements. Pay by UPI, delivered to your door. | 80 (77 used) |
| App category | Shopping | — |
| Tags | Shopping, Health & fitness (pick from Play's list) | — |
| Contact email | supporttpt@gmail.com | required |
| Contact phone | +91 9447540035 (optional; confirm with client) | — |
| Website | https://thepowertrainer.cloud | — |
| Privacy policy | https://thepowertrainer.cloud/privacy | required |

### Full description (≈1,450 of 4,000 chars)

```
The Power Trainer is the official app of The Power Trainer supplement store in Kochi. Shop genuine sports nutrition from brands you trust and pay securely with UPI.

AUTHENTIC PRODUCTS
Whey protein, isolates, pre-workouts and everyday essentials, sourced directly — including imported brands. Every product page shows the brand, weight, servings, how and when to use it.

EASY UPI CHECKOUT
Add to cart, choose your saved address and pay with any UPI app by scanning the QR shown at checkout. Enter your transaction reference and your order is placed — no card details needed.

TRACK YOUR ORDERS
See every order with its payment and delivery status, items and shipping address.

OFFERS AND TRAINER PRICING
See current offers and discounts on the home screen. Verified trainers get special trainer pricing.

BUILT FOR YOUR ACCOUNT
• Save up to 3 delivery addresses
• Wishlist products for later
• Search across the whole catalogue
• Secure sign-in; your session is encrypted on your device
• Delete your account and data any time from Profile

Questions? Contact us at supporttpt@gmail.com or +91 9447540035 (Mon–Sat, 9 AM–6 PM).

The Power Trainer products are intended for adults. Consult a doctor before using supplements if you have a medical condition, are pregnant or are on medication.
```

### Graphics (to produce)
- [ ] App icon 512×512 PNG (32-bit, no transparency issues) — from the launcher icon design (green gradient + white dumbbell).
- [ ] Feature graphic 1024×500 PNG/JPG.
- [ ] Phone screenshots: 4–8, **customer screens only, never admin**. Emulator captures are 1080×2400 (2.22:1) and Play allows at most 2:1 → crop status + nav bar to **1080×2160**. Suggested set: Home, Shop/catalog, Product detail, Cart, Checkout payment (QR), Order details, Profile.

## 2. App content

| Section | Answer |
|---|---|
| Privacy policy | https://thepowertrainer.cloud/privacy (add the "Android app" section below first) |
| App access | **All or some functionality is restricted** → add instructions: Play review account (customer role) — enter username/password from `.secrets/play-review-account.txt` in Play Console only. Note: "UPI payment is manual; reviewers can stop at the payment screen." |
| Ads | No, the app does not contain ads |
| Content rating | See §3 |
| Target audience | **18 and over** only (supplements; privacy policy already says not for under-18s). Not designed for children. |
| News app | No |
| COVID-19 apps | No |
| Data safety | See §4 |
| Government app | No |
| Financial features | "My app doesn't provide any financial features" (UPI is paid in the customer's own UPI app; the store only records the reference) |
| Health apps | None of the listed health features (store sells products; no health tracking) |
| Account deletion | In-app: Profile → Delete Account. Web: https://thepowertrainer.cloud/delete-account |

## 3. Content rating questionnaire (IARC)
- Category: **All Other App Types** (shopping).
- Violence, fear, sexuality, language, crude humour: **No** to all.
- Controlled substances: **No** (dietary supplements are not drugs/alcohol/tobacco/cannabis). ⚠️ Febin/client: confirm no listed product contains Play-restricted ingredients (e.g. DMAA, DMHA, ephedra, SARMs, steroids). Play's "Unapproved substances" policy applies to the catalogue, not just the app.
- Gambling / simulated gambling: **No**.
- User-generated content shared between users / chat: **No** (users can't see each other's content).
- Shares user location with other users: **No**.
- Digital purchases: **No** (physical goods only — Play Billing not required).
- Expected result: lowest rating band (e.g. IARC 3+/Everyone). Target audience 18+ is set separately in §2.

## 4. Data safety form

**Data collection and security**
- Does the app collect or share any required user data types? **Yes.**
- Is all data encrypted in transit? **Yes** (HTTPS only; cleartext blocked in release).
- Do you provide a way to request deletion? **Yes** (in-app + web URL above).

**Data types — all "Collected", none "Shared"** (no third party receives user data; hosting/Cloudinary are service providers, which Play does not count as sharing):

| Category → type | Collected | Required/optional | Purposes |
|---|---|---|---|
| Personal info → Name | Yes | Required | App functionality, Account management |
| Personal info → Email address | Yes | Required | App functionality, Account management |
| Personal info → Phone number | Yes | Required | App functionality (delivery contact), Account management |
| Personal info → Address | Yes | Required for ordering | App functionality |
| Financial info → Purchase history | Yes | Required for ordering | App functionality |
| Financial info → Other financial info (UPI transaction ID / reference entered by the user) | Yes | Required for ordering | App functionality, Fraud prevention |
| Photos → Photos | Yes | Optional (admin accounts only: product/banner/QR images) | App functionality |
| Device or other IDs | **No** | — | — |
| Location, contacts, messages, app activity, web history, health, files | **No** | — | — |

Notes for the form: data is not processed ephemerally; users cannot opt out of name/email/phone/address because they are needed to deliver orders. Auth tokens stay on the device (Android Keystore-encrypted) and are not a Play data type.

## 5. Privacy policy addition (needs a frontend deploy — Febin's approval)
Add as a new section on `/privacy` so it matches the Data safety form:

> **Android app.** The Power Trainer app collects your name, email, phone number, delivery addresses, order history and the UPI transaction reference you enter at checkout, only to run your account and deliver your orders. It contains no advertising, analytics or tracking SDKs and does not access your location, contacts, files or device identifiers. Sign-in tokens are stored encrypted on your device. Data is sent only to our servers over HTTPS and is never sold or shared with third parties. You can delete your account and data in the app (Profile → Delete Account) or at thepowertrainer.cloud/delete-account.

Also consider removing claims the store doesn't do (optional "Health Information" collection, "Usage Data/device information") or keep them only if the website really collects them — the app must not contradict them.

## 6. Release steps
1. `gradlew :app:bundleRelease` → `mobile/app/build/outputs/bundle/release/app-release.aab` (signed with the upload key from `~/.gradle/gradle.properties` `TPT_UPLOAD_*`; keystore `C:/keys/tpt-upload.jks`, backed up off-PC).
2. Play Console → create app (name, default language English (India), App, Free) → complete App content (§2–§4) → Store listing (§1).
3. Testing → **Internal testing** → create release → upload AAB → Play App Signing: accept Google-managed key → add `mobile/app/build/outputs/mapping/release/mapping.txt` (R8 deobfuscation) → release notes "First release." → roll out to internal testers (NexaVelos + client emails).
4. Install from the internal test link on a real phone; quick smoke (login, browse, cart, checkout screen).
5. Production → promote the same release (organization account: no 12-tester/14-day rule) → countries: India → send for review.
6. Keep the signed brand authorization letter on file (client → NexaVelos).
