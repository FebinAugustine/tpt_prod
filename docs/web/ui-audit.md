# Web UI audit — typography, spacing, cards, images (2026-12-16)

Checked the live site at 1440×900 and 375×812, in light and dark color schemes. Pages: home (logged out), product, category, about, FAQ. I also read the code (`globals.css`, `layout.tsx`, and the `.tsx` files under `frontend/app`). Logged-in pages (`/user-dashboard`, cart, checkout) were checked in code only.

**Verdict: not production-standard yet.** The individual pages are tidy. The problems are a wrong homepage, two misleading trust/price signals, and no shared design tokens, so every page picks its own sizes, colours and radii.

## Findings

### P0 — content and trust (fix first)
1. **The homepage is a leftover template.** Logged-out visitors (and Google) see "PROTEIN APP — protein tracking, nutrition analysis", purple gradient, emoji cards. Not a store. `app/page.tsx`.
2. **Fake rating.** "★ 4.3 (125 reviews)" is hardcoded on the product page. The product has no rating data. Showing reviews that don't exist is a consumer-protection risk. (An earlier count of "15 places" was wrong: the other matches were SVG path data.)
3. **Discount without the price.** Logged out, the product shows "50% OFF" but only ₹8,000 (the MRP). The ₹4,000 offer price is hidden. Badge and price must agree: show the MRP struck through + offer price, or no badge.

### P1 — typography
4. **Two web fonts, loaded badly.** Inter comes from a render-blocking `@import` to fonts.googleapis.com. Geist is downloaded via `next/font` and never used. Use `next/font` Inter only (self-hosted, no layout shift, and fits a future CSP).
5. **No responsive type scale.** `h1` is a fixed 36px, so on phones product names wrap to 2–3 lines ("Anabolic GH / Whey", "Frequently / Asked / Questions"). Card titles are 24px in a 2-column mobile grid.
6. **Text too small.** `text-[8px]`–`text-[11px]` are used 32 times. Footer links and product specs are 12px. Body/link minimum should be 14px, 12px only for captions/badges.
7. **Line length.** Product description runs 1088px wide ≈ 150 characters per line; standard is 60–75 (`max-w-prose`, 65ch).
8a. **Global heading CSS overrides Tailwind.** `globals.css` sets `h1/h2/h3 { font-size }` outside a CSS layer; in Tailwind v4 unlayered CSS beats utilities, so `text-[11px]`/`text-sm` on `<h3>` is ignored. This is why product card titles render at 24px. Phase B: move base styles into `@layer base`.
8. **Footer hierarchy.** Column headings are 24px, links 12px (2× jump). Standard is 14px/600 headings, 14px links.

### P1 — colour and components
9. **No single brand colour.** Navbar logo is a purple "T", footer logo an orange "P". Buttons are blue (Register, Buy Now), orange (Add to cart) or purple; `theme-color` is red `#dc2626`. The Android app is parrot green. In code: `bg-red-*` 133×, `bg-blue-*` 38×, `bg-orange-*` 17×, `bg-green-*` 25×.
10. **Inconsistent shapes.** `rounded-lg` 400×, `rounded-xl` 101×, `rounded-2xl` 85×, `rounded-md` 54×. Shadows: 5 levels used ad hoc.
11. **Light/dark tokens incomplete.** `--background`/`--foreground` are defined only for dark mode. A global `select { … !important }` forces dark dropdowns on light pages. This caused the earlier invisible quantity-selector bug.
12. **Mobile wrapping.** "ADD TO CART" wraps to 2 lines on 375px. The sort chips wrap to 2 rows (should scroll horizontally).

### P1 — images
13. **Original Cloudinary images everywhere.** 800×1067 files are served for 77px thumbnails, with no `f_auto,q_auto,w_…`. `<img>` is used 9×, `next/image` 2×. The LCP image has no priority.
14. **Mixed framing.** 3:4 packshots sit in 1:1 boxes with grey side bars. Category cards mix cropped lifestyle photos and packshots.

### P2 — accessibility
15. `maximum-scale=1, user-scalable=no` blocks pinch-zoom (WCAG 1.4.4). Remove it.
16. Static pages wrap text in a card with 20px outer + 40px inner padding on phones → ~290px text column. Use 16px/24px.

## Status
- **Phase A done locally 2026-12-16** (not deployed). Price rule decided by Febin: everyone sees and pays the offer price (MRP struck + % badge); approved accounts also see the trainer price — same as the backend and the Android app. Homepage open to everyone; login → approval flow unchanged. Also fixed: category "Add to Cart" never added anything; home rows showed "Not Verified" instead of prices; empty "No offers available" box hidden.
- **Phase B done locally 2026-12-16** (not deployed). Tokens in `globals.css` (`brand-50…900`, `sale`, `rounded-card/control/badge`, `shadow-card/card-hover/overlay`, fluid `text-display/h1…h4`); base styles moved into `@layer base` (utilities now win — fixes 8a); light-only base colours (no dark-mode flip); Inter via `next/font` (Google `@import` and unused Geist removed); pinch-zoom re-enabled; `theme-color` = navbar `#111827`. Components in `components/ui/`: `Button` (+`buttonClasses`), `Badge`, `Card`, `SectionHeader`, `Logo` (app's dumbbell mark, navbar + footer). Applied: home section headers, card titles 14/16px, all cart buttons green with a label + aria-label, product page "Buy now" (primary) / "Add to cart" (secondary), navbar Register, category tiles name-only (descriptions were 7–8px). Global dark `<select>` rule kept: only admin pages use `<select>`. Admin pages not visually re-checked (need an admin login) — check after deploy.
- **Phase A+B deployed 2026-12-16 ~12:35 IST** (`a9730ab`).
- **Phase C batch 1 done locally 2026-12-16** (not deployed): blue/purple accent → brand across customer pages (status colours on orders kept); red/orange used as main buttons → brand (errors, required asterisks, out-of-stock, delete actions kept red); login/register/forgot/reset/settings/not-verified/error/404 moved from dark glass template to light cards (fixes dark-on-dark input text on login); 404 page no longer nests its own `<html>`/`<body>` or loads Geist; register copy "Protein App" → "The Power Trainer"; product tabs `max-w-prose`; category sort chips scroll on phones; home-row cart buttons charge approved trainers the trainer price (`cartLinePrice`, tested); edit/delete address icon buttons labelled. **Bug fixed: `/forgot-password` crashed for everyone (React #310 — hooks after an early return); live until deployed.** Remaining for C: orders/profile/addresses/checkout layout polish, static pages (help/*, privacy, terms, careers, press, sitemap), admin pages, spacing grid.
- **Phase C batch 1 deployed 2026-12-16 ~12:55 IST** (`0030e4f`).
- **Phase C batch 2 done locally 2026-12-16** (not deployed): Inter self-hosted via `next/font/local` (`app/fonts/inter-latin-wght-normal.woff2`, OFL licence alongside) — builds no longer download from Google; info pages (about, privacy, terms, careers, press, sitemap, help/*, delete-account) on a 768px column, phone padding 16+20px (was 20+40), fluid h1; account pages checked with a mocked signed-in customer (`mobile/build/web-account.js`): cart price no longer overflows on phones, checkout selection/radios brand-coloured (radios/checkboxes via `accent-color` in base CSS), phone emoji → "Phone:", order chips labelled "Order: …"/"Payment: …", "UPI" casing, order-item names 16px (were 24px via the h3 default), account h1s fluid. Remaining for C: admin pages.
- **Phase C batch 2 deployed 2026-12-16 ~13:30 IST** (`924338d`).
- **Phase C batch 3 (admin) done locally 2026-12-16** (not deployed), checked with a mocked admin (`mobile/build/web-admin.js`, 11 pages): all admin pages on the dashboard's dark `admin-layer` (were purple gradient); main actions red → brand (delete confirmation stays red), add-modals too; navbar logo = brand mark, avatars green; dashboard: invented "↑ 12% from last month" trend lines removed (not computed from data), captions used an undefined `text-accent-success` class (dark on dark) → slate-400, "Manage" buttons brand, "Quick navigation" one neutral style; backup export buttons 11px → 12px; admin orders chips labelled, "UPI", ids upper-case, "Manage Order" brand. **Bug fixed: "Add First Category" button only did `console.log`** → now opens the dashboard (where the add-category form is). Phase C complete after this; next Phase D (images).
- **Phase C batch 3 (admin) deployed 2026-12-16 ~14:05 IST** (`388e893`). Phase C complete.
- **"Login to buy" (Febin's request) done locally 2026-12-16** (`6dbf1f2`): visitors see "Login to buy" (→ `/login?next=<page>`) instead of Add to cart / Buy now on home rows, product, category and search; login returns approved shoppers to that page (same-site paths only, `utils/redirect.ts`, tested); search made public like product/category pages.
- **Phase D done locally 2026-12-16**: `components/ui/CloudImage` + `utils/cloudinary.ts` (tested) — Cloudinary `f_auto,q_auto,c_limit,w_…` with `srcset`/`sizes` per placement, lazy by default, `priority` (eager + fetchpriority high) on the current hero banner and the product main image. Product packshots now `object-contain` on white (were cropped by `object-cover` on grey); banners/offer cards stay `cover`. Measured image bytes (live vs new, same products): home 684 → 131 KB desktop / 174 KB phone (−81% / −75%), category 412 → 145 KB (−65%), product 182 → 59 / 79 KB; all served as WebP (were JPEG/PNG). Admin pages still use plain `<img>` (internal, low traffic).
- **Login to buy + Phase D deployed 2026-12-16 ~14:35 IST** (`4986644`, image `dc7c88b750ba`; rollback `tpt_prod-frontend:rollback-388e893`). All phases A–D complete. **Web work paused 2026-12-16** — only open item: real social links (footer + About) from the client.
- Live console also shows "Service Worker registration failed" — `sw.js` returns 200, likely the embedded test browser; re-check in normal Chrome.
- Phase C notes: login/register pages previously used the old purple template; product "Description" tab is blue; About-page social links point to facebook.com/instagram.com/youtube.com placeholders (also in the footer) — need the real handles.
- ~~`CartButton` (home rows) adds at the offer price even for approved trainers~~ — fixed in Phase C batch 1 (`cartLinePrice`).

## Fix plan (each phase = 1 commit, deployed separately on Febin's yes)

**Phase A — trust + homepage (P0, ~1 day)**
- Remove the hardcoded rating everywhere until real reviews exist (keep the component behind `rating != null`).
- One price component (`<Price mrp offer />`): offer + struck MRP + computed % badge; no badge when there's no visible discount. Used on product, cards, search, cart.
- New homepage = the real storefront for everyone: banner carousel, categories, trending/popular rows (same data as `/user-dashboard` and the app Home). Logged-in users stop being redirected. Keep `/user-dashboard` as an alias.

**Phase B — design tokens (~1 day)**
- `@theme` tokens in `globals.css`:
  - colour: `brand` = green `#22B14C` / dark `#178C3B` (same as the app); `accent` reserved for sale badges; neutrals = slate; full light + dark sets.
  - radius: `sm` 6px (badges), `md` 8px (inputs/buttons), `lg` 12px (cards), `full` (pills).
  - shadow: `card` (sm), `card-hover` (md), `overlay` (xl).
- Type scale (px, mobile → ≥md): display 32→48, h1 26→36, h2 22→30, h3 18→24, h4 16→20; body 16/1.6; small 14/1.5; caption 12/1.4. Implemented with `clamp()`.
- Inter via `next/font/google` (400/500/600/700), drop the `@import` and Geist.
- `theme-color` → brand green; remove the `user-scalable=no` / `maximum-scale` lines; delete global `select !important`, style form controls via a component.
- Shared `Button` (primary / secondary / ghost / danger; heights 40/44/48, `whitespace-nowrap`), `Card`, `Badge`, `SectionHeader`. One logo component used in navbar + footer.

**Phase C — apply to pages (~2 days)**
- Replace arbitrary sizes (`text-[8–11px]`, ad-hoc `bg-red/blue/orange`, mixed radii) page by page: product → category/search → home → cart/checkout → orders/profile → static pages → admin.
- Spacing on a 4px grid: page gutters 16/24/48px, section spacing 48px mobile / 80px desktop, card padding 16px mobile / 24px desktop, grid gaps 16/24px.
- Product description `max-w-prose`; footer 14px headings/links; sort chips `overflow-x-auto`.

**Phase D — images (~0.5 day)**
- `next/image` with a Cloudinary loader adding `f_auto,q_auto,c_limit,w_{width}`; `sizes` on every grid; `priority` on the product hero and first banner.
- Packshots: `aspect-square object-contain` on white with 8% padding; banners fixed `aspect-[16/6]` (desktop) / `[4/3]` (mobile).

**Verification for each phase**
- Screenshots at 375 / 768 / 1440, light + dark.
- Lighthouse mobile (target: Performance ≥ 85, Accessibility ≥ 95, CLS < 0.1).
- `axe` with 0 serious issues.
- Existing Vitest + Playwright smoke pass.

Order: A → B → C → D. B before C so pages are rewritten once.
