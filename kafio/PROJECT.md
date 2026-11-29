# Kafio — Project Plan & Status

> **Single source of truth** for this project. Update this file whenever something is decided, built, changed, or dropped.
> App name: **Kafio** (adopted 2026-11-28, replacing Kivora; Outora rejected — trademark conflict. Official trademark search pending — see Section 13).
> Last updated: **2026-11-29**

---

## 0. Quick status

| Area | Status |
|---|---|
| Idea & feature plan | ✅ Done (this document) |
| Tech stack | ✅ Expo SDK 58 (React Native + Expo Router, TypeScript) for Android/iOS/web + Supabase (D16) |
| Data sourcing (all Bangalore cafes) | 🟡 **3,053 cafes** = OpenStreetMap + Overture Maps (Meta/Microsoft/Foursquare) merged + hand overrides. Experience cafes still need curation (Section 5) |
| Database schema | ✅ `supabase/schema.sql` written (reviews, reports, blocks, feedback, cafe_submissions, account deletion). **Not yet run** — needs Supabase project |
| Backend | 🟡 Code ready (`app/src/lib/backend.ts`); runs in on-device "demo mode" until Supabase keys are added |
| App / frontend | 🟡 v0.1 built: web tested in browser, iPhone tested via Expo Go |
| Recommendation engine | ✅ v1 formula implemented (`app/src/lib/recommend.ts`) |
| Deployment | ❌ Not deployed yet — needs Supabase project + hosting account (Section 16) |

**Next step:** User creates Supabase project + hosting account (Section 16 → "What the user needs to do") → connect keys → deploy web link → wave 1 (20–30 friends).

---

## 1. The idea in one line

**Discover cafes in Bangalore based on your mood, interests and location** — Google Maps + Zomato-style structured reviews + a personalised recommendation engine, focused entirely on cafes and cafe-like experiences.

The difference from Google/Zomato: we recommend based on **what the person wants to experience** (work, date, board games, gaming, chilling with friends, meeting people…), not just star ratings.

---

## 2. Key decisions (with reasons)

| # | Decision | Reason | Date |
|---|---|---|---|
| D1 | **City: Bangalore only** for launch | Focus; easier to get data and users right in one city | 2026-11-28 |
| D2 | **ALL cafes in Bangalore**, not just gaming/experience cafes | Regular coffee shops, bakery-cafes, chains (Starbucks, Third Wave, Blue Tokai, CCD), local cafes, gaming, board game, pet, book, work, themed — everything. Experience cafes are a highlight, not the limit | 2026-11-28 |
| D3 | Include places that offer **cafe-like experiences** even if their main business is gaming/entertainment (e.g. gaming lounges, pottery studios with cafe) | These are exactly what Google Maps categorises badly | 2026-11-28 |
| D4 | Only users who say **"I have visited"** count towards the experience rating | Trustworthy reviews; reduces fake reviews | 2026-11-28 |
| D5 | Location tracking is **optional**; visit verification is optional | Privacy; explain clearly what data is collected | 2026-11-28 |
| D6 | Recommendations start **rule-based** (weighted formula); collaborative filtering later | No user data on day one | 2026-11-28 |
| D7 | Review form must take **< 30 seconds** (tap chips, not long text) | Long forms = people quit = no data | 2026-11-28 |
| D8 | "Find a place for us" and "Group Decision" are **one feature** (merged) | They were duplicates | 2026-11-28 |
| D9 | Social features (follow, friends' visits) moved to **Phase 3** | Only useful once there are many users | 2026-11-28 |
| D10 | Build **both mobile app (Android + iOS) and web** | User's choice — reach everyone | 2026-11-28 |
| D11 | **Free data first** (OpenStreetMap); user is **willing to pay** for Google Places later when free data isn't enough | Keep costs zero while validating; paid enrichment is approved in principle | 2026-11-28 |
| D12 | OSM `internet_cafe` entries are tagged `cyber_cafe`, **not** `gaming` | Most are xerox/browsing centres; needs manual review before showing | 2026-11-28 |
| D13 | Store accounts registered as **Individual** (not company) | User's choice; can migrate to a company account later | 2026-11-28 |
| D14 | Privacy policy, report content, block users, account deletion are **built in from the first beta** | Required by both stores; user confirmed | 2026-11-28 |
| D15 | Beta distribution: **web link + Play Store closed testing (Android) + TestFlight (iPhone)** — not raw APK files | Works for all phones, auto-updates, closed test counts toward Play's 12-testers/14-days rule | 2026-11-28 |
| D16 | Tech stack: **Expo SDK 58** (React Native, Expo Router, TypeScript) — one codebase for Android, iPhone, web — + **Supabase** backend | One language, cloud builds without a Mac (EAS), free tier fits the beta | 2026-11-28 |
| D17 | Beta login = **Supabase anonymous sign-in** (no phone/email); phone OTP later | Zero friction for friends; no SMS cost; avoids Apple's "Sign in with Apple" rule | 2026-11-28 |
| D18 | v0.1 bundles the cafe list in the app (`app/src/data/cafes.json`); reviews etc. live in Supabase | Simple and fast for 1,311 cafes; move cafes to DB (PostGIS) when Google enrichment / owner edits arrive | 2026-11-28 |
| D20 | Onboarding = **step-by-step, dating-app style** (1–2 questions per screen, progress bar, light vibration on each step). Questions **required** (no "skip"); name optional; location optional (store rule) | Better preference data for recommendations; name/location must stay optional for privacy & store review | 2026-11-28 |
| D21 | **Never show Google reviews or Google photos** in Kivora (no Places API reviews/photos/ratings — plan dropped) | Kivora's own visitor reviews are the product; Google reviews would make the app pointless + cost scales with users | 2026-11-28 |
| D22 | **Google Maps as the map** in the iPhone + Android apps (Maps SDK, free unlimited for mobile map display). Web keeps OpenStreetMap/Leaflet | User's choice; consistent look on both phones; mobile map loads are free | 2026-11-28 |
| D23 | Data sources: OpenStreetMap + **Overture Maps places** (includes Foursquare open data) merged; own hand-verified overrides; own photos (user reviews, our visits, cafe permission) | All free and storable (ODbL / CDLA / Apache 2.0) | 2026-11-28 |
| D24 | App name **Kafio** (was Kivora). "Outora" rejected: existing Indian TM applications in Class 42 + 35. Bundle/package id `app.kafio`, scheme `kafio` | Quick check found no exact Kafio trademark/app (only US "CAFIO" for pet accessories); official IP India search still needed before launch | 2026-11-28 |
| D25 | Every cafe has a category: regular cafes = **"☕ Classic cafe"** (`coffee_shop`), chains (Starbucks, Café Coffee Day, Third Wave…) = **"🏷️ Popular chain"** + Classic cafe; experience types on top | User: Starbucks/CCD are classic/traditional, not gaming | 2026-11-28 |
| D26 | "Quiet corner or buzzing crowd?" **removed from the intro** (answer 'depends on the day') → now a **per-visit filter on Discover** (Any / Quiet corner / In between / Buzzing crowd). Intro step 5 = budget only | User request; vibe changes per outing | 2026-11-28 |
| D27 | Blocking/bans work on the **anonymous account ID** (no phone needed): Block user (hide for me), auto-hide after 3 reports, admin **ban list** (`banned_users` table → banned accounts can browse but not post). Known gap: reinstall = new anonymous ID → **before public launch, require sign-in to post** (method TBD: Google + Apple sign-in free; phone OTP costs per SMS) | Fine for friends beta; ban evasion matters at public scale | 2026-11-28 |
| D28 | **Sign in with Google / Apple** offered as step 2 of the intro ("Create your Kafio account"), with a small "Continue as guest" link. Guests can browse everything; **rating, reviewing, photos and reports need an account** (checked in app + database rules). Replaces anonymous-only posting; closes ban-evasion gap from D27 | User wants accounts up front; Apple rule 5.1.1 rejects apps that force login just to browse; Apple sign-in required wherever Google is offered | 2026-11-28 |
| D29 | Brand look: **very light latte** — near-white cream background (#FDF8F3, not pure white) with faint doodle wallpaper, pale latte → light caramel-peach gradient (#F8DCC0 → #F5C4A1) with dark coffee text on buttons/chips, warm orange-brown (#B15F2E) for links/icons; espresso dark mode; font **Plus Jakarta Sans**; pill buttons, rounded cards. (Violet/pink and mint/sky were tried the same day and rejected.) | User wanted a light coffee colour, modern feel | 2026-11-29 |
| D30 | **Light mode only for now** — app ignores the phone's dark mode (`src/hooks/use-color-scheme*.ts` returns 'light'; app.json `userInterfaceStyle: light`). Dark palette kept in `theme.ts` for later | User's iPhone is in dark mode and they want the whitish-cream look | 2026-11-29 |
| D31 | **Background cafe music, on by default — only after setup** (never during the intro), every app open after that; 🔊/🔇 header toggle (remembered per device). Music is Kafio's **own** — synthesised lo-fi/neo-soul phrases (`data_pipeline/music/make_cafe_music.py`), shuffled into a new order every session, played **gapless** (continuous, no pause between phrases), never a fixed loop. Respects the silent switch, mixes with other apps' audio, pauses in background | User wants light cafe music while browsing, new every time, continuous; own music avoids copyright | 2026-11-29 |
| D19 | Rule: **browse without login**; report + block + account deletion built in from v0.1 (D14) | Store rules (Section 12c) | 2026-11-28 |

---

## 3. Cafe categories

A cafe can have **multiple** categories.

| Key | Category | Examples |
|---|---|---|
| `coffee_shop` | Regular coffee shop / cafe | Local cafes, specialty coffee |
| `chain` | Chain cafe | Starbucks, Third Wave, Blue Tokai, CCD, Chaayos |
| `bakery_cafe` | Bakery / dessert cafe | |
| `tea_cafe` | Tea house / chai cafe | |
| `gaming` | Gaming cafe (PC / console / VR) | |
| `board_game` | Board game cafe | |
| `pet` | Cat / dog / pet cafe | |
| `book` | Book cafe / library cafe | |
| `work` | Work-friendly / co-working cafe | |
| `art` | Art / pottery / painting / DIY cafe | |
| `music` | Music / live performance / open mic cafe | |
| `themed` | Anime / themed cafes | |
| `rooftop` | Rooftop / outdoor / garden cafe | |
| `unique` | Unique experience (escape room cafe, etc.) | |
| `cyber_cafe` | *Internal only* — OSM internet cafes, mostly xerox/browsing centres. Review manually; hide from users by default | |

---

## 4. Features — full list with phases

Legend: `[ ]` not started · `[~]` in progress · `[x]` done

### Phase 1 — MVP (Bangalore)

**F1. Discover nearby cafes**
- [x] Location detection (with permission; manual area search if denied — e.g. "Koramangala", "Indiranagar")
- [x] Map view + list view (web: Leaflet + OSM tiles; iPhone/Android: react-native-maps — Apple Maps on iOS, Google Maps on Android)
- [x] Distance from user
- [~] Categories, average rating, price range, photos — categories + ratings done; price & photos need data (Google Places / owners)
- [~] Open/closed status — **only where data is reliable**, otherwise show "hours unverified" — raw OSM hours shown or "Hours not verified yet"; no open/closed yet
- [~] Filters: — distance, category, mood done; budget/crowd/amenity filters pending data

| Filter | Values |
|---|---|
| Category | See Section 3 |
| Distance | 1 km, 3 km, 5 km, 10 km |
| Budget (for two) | < ₹300, ₹300–600, ₹600–1,000, ₹1,000+ |
| Pricing type | Per person / per hour (gaming) / cover charge (board games) |
| Rating | 3.5+, 4.0+, 4.5+ |
| Crowd | Quiet, moderate, crowded |
| Purpose | Friends, date, solo, work, family, meet new people |
| Amenities | Wi-Fi, charging points, parking, AC, outdoor seating |
| Food | Pure veg, vegan options, non-veg |
| Practical | Pet-friendly, wheelchair access, kid-friendly, open late (after 11 pm) |

**F2. Mood-based discovery ("What are you in the mood for?")**
- [x] Question on home screen: *What kind of experience are you looking for?*
  - Play board games · Play PC/console games · Chill with friends · Work / study · Date · Meet new people · Just good coffee · Read quietly · Something creative · Surprise me
- [x] Results ranked by the recommendation formula (Section 6)

**F3. Structured reviews** (exact questions in Section 7)
- [x] "Have you visited this cafe?" → Yes / No / Want to go
- [x] Core quick questions + category-specific questions
- [x] Optional text + photos (up to 3 photos per review → Supabase Storage `review-photos`) + **Quick rate** (stars + "go again?")

**F4. Cafe personality tags** (auto-generated, rules in Section 8)
- [x] Show tags like 🎲 Great for groups · 💻 Laptop-friendly · ❤️ Date spot · 🔇 Quiet · 📸 Instagrammable (rules from Section 8, shown after 5 reviews)

**F5. Personalised recommendations** (Section 6)
- [x] Onboarding quiz (3–4 taps): interests, usual budget, who you go with, quiet vs lively
- [x] Rule-based weighted score

**F6. Bucket list / favourites**
- [x] Save cafes ("Want to go")
- [x] Mark as visited → prompts review
- [ ] Personal map of visited cafes

**F7. Surprise Me**
- [~] One button → random good match based on preferences, budget, current location, open now — done (preferences + location); "open now" pending hours data

**F8. Add a missing cafe**
- [x] Users can submit a cafe that isn't listed (name, location pin, category) → goes to moderation queue (web form → `cafe_submissions`)
- Needed because "every cafe in Bangalore" can never be 100% from any one data source

### Phase 2

**F9. Group decision ("Find a place for us")**
- [ ] Create a group plan → share link (WhatsApp)
- [ ] Each friend picks preferences (gaming / food / quiet / budget / area)
- [ ] App finds cafes satisfying the most shared preferences, friends vote, top pick wins
- [ ] Bonus: pick a location fair to everyone (midpoint)

**F10. Crowd insights**
- [ ] Users report Quiet / Moderate / Packed with timestamp
- [ ] Show "Reported 20 min ago" — never pretend to be live
- [ ] Later: "Best time to visit" chart by day/hour from historical reports

**F11. Hidden gems**
- [x] Cafes with few reviews but very high visited-user scores (uses Bayesian rating, Section 6) (💎 badge, rule in Section 6)

**F12. Events**
- [ ] Board game nights, gaming tournaments, open mics, pottery workshops, live music
- [ ] Posted by cafe owners (F13) or admins

**F13. Cafe owner dashboard**
- [ ] Claim listing (verify via phone/email)
- [ ] Update hours, prices, menu, photos
- [ ] Inventory: board game list, PC specs, consoles, games available
- [ ] Post events and offers
- [ ] See their review analytics

**F14. Inventory search**
- [ ] "Which cafe has Catan?", "PS5 near me", "Cafe with 240 Hz monitors"

**F15. Expectation vs reality**
- [ ] "Did the photos match reality?", "Worth the price?" shown as a separate badge

**F16. Optional visit verification**
- [ ] Geofence check-in (user is within ~100 m) — opt-in
- [ ] QR code at cafe / cafe-issued visit code
- [ ] Verified reviews get a ✅ badge and slightly higher weight

### Phase 3

- [ ] F17. Collaborative filtering ("People who liked the cafes you visited also liked…")
- [ ] F18. Social: follow people with similar taste, see friends' visits, share recommendations
- [ ] F19. Collections ("Best work cafes in HSR Layout") — user-created and editorial
- [ ] F20. Bookings — gaming PC slots, board game tables, pottery classes (commission-based)
- [ ] F21. Deals / offers for app users
- [ ] F22. Expand to other cities

---

## 5. Data strategy — getting EVERY cafe in Bangalore

This is the **hardest part** of the project. No single source has every cafe with correct categories.

### Sources

| Source | What we get | Cost | Can we store it? | Role |
|---|---|---|---|---|
| **OpenStreetMap (Overpass API)** | Name, location, some hours, some tags (`amenity=cafe`, `amenity=internet_cafe`, `shop=coffee`, `shop=bakery`) | Free | ✅ Yes (ODbL licence — must credit "© OpenStreetMap contributors") | **Base dataset** |
| **Google Places API** | Best coverage, photos, hours, ratings | Paid per request (has monthly free credit) | ❌ Only `place_id` can be stored permanently; lat/lng max 30 days | **Live enrichment at display time** + finding cafes missing from OSM |
| **Manual curation** | Correct experience categories, amenities, pricing type | Our time | ✅ Ours | Tag gaming/board game/pet/etc. cafes properly |
| **Users ("Add a missing cafe")** | New cafes, corrections | Free | ✅ Ours | Fill gaps over time |
| **Cafe owners (Phase 2)** | Hours, menu, prices, inventory, events | Free | ✅ Ours | Keep data fresh |

### Plan
1. Pull all cafe-like places inside Bangalore bounds from OSM (Overpass query on `amenity=cafe`, `amenity=internet_cafe`, `shop=coffee`, `shop=tea`, bakeries with cafe tags, `leisure=amusement_arcade` etc.).
2. De-duplicate (same name within ~50 m).
3. Optionally match each to a Google `place_id` for photos/hours (fetched live, not stored).
4. Manually tag experience categories for the special cafes (gaming, board game, pet, art…) — start with the most popular areas: Koramangala, Indiranagar, HSR, Jayanagar, Whitefield, MG Road/Church Street, JP Nagar, Malleshwaram.
5. Open "Add a missing cafe" to users.

**Estimate:** Bangalore likely has several thousand cafes.

### OSM pull — results (2026-11-28)

Script: `data_pipeline/fetch_osm_cafes.py` → output `data_pipeline/output/osm_cafes.csv` (+ raw JSON).
Area: bounding box S 12.80, W 77.40, N 13.15, E 77.80 (greater Bangalore).
Tags queried: `amenity=cafe`, `amenity=internet_cafe`, `shop=coffee`, `shop=tea`, `cuisine~coffee_shop|coffee|tea`, `leisure=amusement_arcade`.

| Metric | Value |
|---|---|
| Cafes after de-duplication | **1,351** (26 without a name) |
| coffee_shop | 1,224 |
| chain | 304 |
| tea_cafe | 228 |
| bakery_cafe | 42 |
| cyber_cafe (internal) | 16 |
| gaming | 7 (Amoeba, Timezone, Funtura, Rebound, Tridom, Dave & Buster's, League of Extraordinary Gamers) |
| art | 7 |
| book | 2 (Champaca, NGMA Cafe) |
| board_game | 1 (Slice N Dice) |
| pet | 1 (The Pet People Cafe) |

Field coverage: address 21% · area/locality 4% · opening hours 11% · phone 5% · website 9% · wifi 10% · brand 19%.

**What this tells us:**
1. OSM is a good *start* but has **only ~1,350 of an estimated several thousand** cafes.
2. **Experience cafes are almost missing** (1 board game cafe, 1 pet cafe) → must be hand-added / found via Google Places.
3. **Areas, hours, phone are mostly empty** → area can be computed from coordinates (reverse geocoding against locality boundaries); hours/phone need Google Places or owners.
4. Categories are auto-guessed from name keywords — rough; needs manual review.

**Next data steps:**
- [x] Compute `area` (Koramangala, Indiranagar…) from coordinates using OSM locality boundaries (free) — 99% of cafes have an area (nearest OSM locality ≤ 3 km)
- [~] Hand-curate list of experience cafes (gaming, board game, pet, art, book, work) — target 150–300. **Started 2026-11-28**: corrections go in `data_pipeline/category_overrides.csv` (columns: id, name, categories, source_note), then run `python build_app_data.py`. Overture merge (2026-11-28) added 1,742 cafes missing from OSM; still need a hand "additions" list for cafes missing from both.
- [x] ~~Google Places test~~ — dropped (D21). Replaced by **Overture Maps** merge (free, storable): `data_pipeline/overture.py`, run via `build_app_data.py`
- [ ] Load into database once tech stack is chosen

### Rules
- Always show attribution: "© OpenStreetMap contributors" (and Google's attribution when showing Google data).
- Never scrape Zomato/Swiggy/Google pages — against terms of service.

---

## 6. Recommendation engine

### v1 — Rule-based score (Phase 1)

```
Score = 0.30·R + 0.25·P + 0.20·C + 0.15·D + 0.10·A
```

All components normalised to **0–1**.

| Symbol | Meaning | How to compute |
|---|---|---|
| **R** | Rating score | Bayesian average (below) ÷ 5 |
| **P** | Preference match | Overlap between user's onboarding prefs (purpose, quiet/lively, amenities, food) and cafe's personality tags / attributes |
| **C** | Category match | 1 if cafe category matches selected mood/interest, partial if related, 0 otherwise |
| **D** | Distance score | `max(0, 1 − distance_km / max_km)` (max_km = selected radius) |
| **A** | Affordability | 1 if within user budget, decreasing as price moves away from budget |

Note: P and C must not count the same thing twice — **C = category only**, **P = everything else** (vibe, purpose, amenities, food).

Weights are starting values; tune with real data.

### Bayesian rating (prevents one 5★ review beating 200 × 4.6★)

```
R_bayes = (v / (v + m)) · r + (m / (v + m)) · C_avg
```
- `v` = number of visited-user ratings for the cafe
- `r` = cafe's average rating
- `C_avg` = average rating across all cafes
- `m` = minimum reviews to be trusted (start with **m = 10**)

### Hidden gems rule (Phase 2)
`v` between 3 and 15 AND raw average `r ≥ 4.5` AND "would visit again" ≥ 80%.

### v2 — Collaborative filtering (Phase 3)
"Users with similar visit/rating history liked X." Needs real data first (rough target: a few thousand reviews).

---

## 7. Review questionnaire (exact)

**Step 0:** Have you visited this cafe?
- ✅ Yes, I've visited → continue
- ❌ No → (nothing)
- ⭐ Not yet, want to go → added to bucket list

Only **"Yes"** reviews count toward ratings (D4).

**Core questions (all cafes) — tap answers:**
1. Overall experience — ⭐ 1–5
2. Ambience — Poor / Okay / Good / Amazing
3. Staff — Unfriendly / Okay / Friendly
4. Worth the money? — No / Meh / Yes
5. How crowded was it? — Quiet / Moderate / Packed
6. Would you visit again? — Yes / No
7. Who did you go with? — Solo / Friends / Date / Family / Work
8. Good for (multi-select chips) — Working · Dates · Groups · Reading · Meeting people · Quick coffee · Long hangouts
9. (Optional) Did photos match reality? — Yes / No
10. (Optional) Text review + photos

> Target: questions 1–8 are all single taps → under 30 seconds.

**Category-specific (shown only if cafe has that category):**

| Category | Questions |
|---|---|
| Gaming | PC/console quality (1–5) · Internet / ping (Bad / Okay / Great) · Peripherals quality (1–5) · Game library (Small / Decent / Huge) |
| Board game | Number of games (Few / Decent / Huge) · Were games explained? (Yes / No / Didn't need) · Good for groups? (Yes / No) |
| Work | Wi-Fi speed (Slow / Okay / Fast) · Charging points (Few / Enough / Plenty) · OK to sit long? (Yes / No) · Noise level (Quiet / Moderate / Loud) |
| Pet | Animals well cared for? (Yes / No / Not sure) · Hygiene (Poor / Okay / Good) |
| Book | Book collection (Small / Decent / Huge) · Quiet enough to read? (Yes / No) |
| Art / pottery | Instructor quality (1–5) · Materials included? (Yes / No) |
| Music | Performance quality (1–5) · Sound level (Too loud / Good / Too soft) |
| Coffee shop | Coffee quality (1–5) · Food quality (1–5) |

---

## 8. Cafe personality tags (exact rules)

A tag appears when **≥ 5 visited reviews** exist AND **≥ 60%** of them agree.

| Tag | Rule (from review answers) |
|---|---|
| 💻 Laptop-friendly | "Good for: Working" ≥ 60% OR work Wi-Fi = Fast |
| ❤️ Date spot | "Good for: Dates" ≥ 60% |
| 🎲 Great for groups | "Good for: Groups" ≥ 60% |
| 🔇 Quiet | Crowd = Quiet ≥ 60% |
| 🎉 Lively | Crowd = Packed ≥ 60% |
| 💸 Value for money | Worth it = Yes ≥ 70% |
| 🔁 Regulars love it | Visit again = Yes ≥ 85% |
| 📖 Reading nook | "Good for: Reading" ≥ 60% |
| 🤝 Meet new people | "Good for: Meeting people" ≥ 60% |
| 📸 Photos match reality | Photos match = Yes ≥ 80% |
| ☕ Great coffee | Coffee quality avg ≥ 4.3 |
| 🎮 Pro gaming setup | PC quality avg ≥ 4.3 AND ping = Great ≥ 60% |

Before enough reviews exist, show admin-curated tags marked as "Editor's tag".

---

## 9. Tech stack — PROPOSED (not finalised)

| Layer | Proposal | Why | Status |
|---|---|---|---|
| Mobile app | Flutter **or** React Native | One codebase for Android + iOS | ❓ Decide |
| Web (optional first) | Next.js / simple web app | Fastest way to test the idea | ❓ Decide |
| Backend + DB | **Supabase** (Postgres + PostGIS + Auth + Storage) | "Cafes within 3 km" queries via PostGIS; built-in login | Proposed |
| Alternative backend | Python **FastAPI** + Postgres/PostGIS | If we want custom Python logic (recommendations) | Proposed |
| Data pipeline | Python scripts (Overpass → DB) | Lives in this folder | Proposed |
| Maps | Mapbox / Google Maps / OpenStreetMap tiles (Leaflet / MapLibre) | | ❓ Decide |
| Auth | Phone OTP + Google login | Common in India | Proposed |

---

## 10. Database schema — DRAFT

```
users
  id, name, phone, email, created_at
  pref_purposes[]      -- friends, date, solo, work...
  pref_categories[]    -- gaming, board_game, work...
  pref_budget_min, pref_budget_max
  pref_vibe            -- quiet | moderate | lively
  home_area

cafes
  id, name, slug
  location (PostGIS POINT), address, area   -- e.g. Koramangala
  categories[]         -- Section 3 keys
  price_for_two, pricing_type               -- per_person | per_hour | cover_charge
  hourly_rate                               -- for gaming
  amenities[]          -- wifi, charging, parking, ac, outdoor
  food_type            -- pure_veg | veg_nonveg
  pet_friendly, wheelchair_access, kid_friendly
  opening_hours (json), hours_verified (bool)
  phone, website, instagram
  google_place_id      -- for live enrichment only
  osm_id
  source               -- osm | google_match | user | owner | admin
  status               -- active | pending | closed
  claimed_by_owner_id
  created_at, updated_at

reviews
  id, user_id, cafe_id, visited (bool)
  overall (1-5), ambience, staff, worth_money, crowd, visit_again
  went_with, good_for[]
  photos_match (nullable)
  category_answers (json)                   -- category-specific answers
  text, photos[]
  verified_visit (bool), verification_method
  created_at

bucket_list
  user_id, cafe_id, status (want_to_go | visited), created_at

crowd_reports            (Phase 2)
  id, cafe_id, user_id, level, reported_at

personality_tags         (computed / cached)
  cafe_id, tag, source (computed | editor), updated_at

group_plans              (Phase 2)
  id, created_by, share_code, area, created_at
group_members / group_votes

events                   (Phase 2)
  id, cafe_id, title, type, starts_at, ends_at, price, description

cafe_inventory           (Phase 2)
  cafe_id, type (board_game | pc | console | game), name, details (json)

cafe_submissions         (user-added cafes, moderation)
  id, user_id, name, location, categories[], status, created_at
```

---

## 11. Monetisation (later — not for MVP)

- Featured / promoted listings for cafes
- Owner subscription (analytics, events, priority updates)
- Booking commission (gaming slots, workshops, tables)
- Exclusive deals for app users

---

## 12. Validation ideas (before / during build)

- Instagram page or simple website: "Best experience cafes in Bangalore" — check interest
- Talk to 10–15 people who visit cafes often: what's annoying about Google Maps/Zomato for this?
- Talk to 5 cafe owners (especially gaming/board game) — would they keep their listing updated?

---

## 12b. Beta testing plan (proposed 2026-11-28)

**Plan:** User shares the app with **200–300 friends in Bangalore** to try it, review cafes and suggest improvements.

**How to distribute (APK alone leaves out iPhone users):**
| Option | Android | iPhone | Auto-updates | Cost |
|---|---|---|---|---|
| Web app / PWA link | ✅ | ✅ | ✅ instant | Free |
| Play Store closed testing | ✅ | ❌ | ✅ | ₹ ~2,100 one-time ($25) |
| Firebase App Distribution | ✅ | ⚠️ needs Apple dev account | ✅ notifications | Free |
| TestFlight | ❌ | ✅ | ✅ | $99/year Apple account |
| Raw APK file | ✅ (unknown-source warning) | ❌ | ❌ resend every time | Free |

Recommended: **web/PWA link first** (everyone, instant fixes) → Play closed testing / TestFlight once the mobile app is ready.
Note: new personal Play developer accounts must run a closed test with a minimum number of testers for 14 days before publishing publicly — the beta group covers this. Check the current rule when setting up.

**How a friend actually joins (D15):**
- *Android*: Play Console → Testing → Closed testing → add testers' Gmail addresses (or a Google Group) → share opt-in link → friend opens link, taps "Become a tester", installs Kafio from Play Store. Updates arrive automatically.
- *iPhone*: upload build to App Store Connect (via Expo EAS) → TestFlight → create public link → friend installs "TestFlight" app from App Store, opens link, taps Install. Builds expire after 90 days (we upload new ones anyway).
- *Anyone*: web link (e.g. kivora.in) → open in browser → "Add to Home Screen".
- Collect testers' Gmail (Android) via a Google Form shared in the WhatsApp group.

**Rollout:**
1. **Wave 1 — 20–30 close friends**: find bugs and confusing screens.
2. **Wave 2 — all 200–300**: after fixing wave 1 issues.

**Use testers to seed data (solves cold start):**
- Ask each tester to review **5 cafes they've already visited** → 1,000+ reviews.
- Ask them to **add missing cafes** (F8), especially gaming/board game/pet ones.
- "Founding reviewer" badge + leaderboard for most reviews / most cafes added.

**Collect feedback properly:**
- In-app "Send feedback" button (+ screenshot)
- Short survey after 1–2 weeks (Google Form)
- Analytics (Firebase / PostHog) + crash reporting (Crashlytics / Sentry)
- Watch **behaviour, not just opinions** — friends are polite. Key metrics: % who return in week 2, reviews per user, "Surprise Me"/mood usage, recommendation taps.

**Before sending:** simple privacy policy (location, phone, reviews collected — India DPDP Act 2023), a WhatsApp group for testers.

## 12c. App store release checklist (written 2026-11-28 — store rules change often; re-check official policy pages before submitting)

### Accounts & money
- [ ] **Google Play Console** — $25 one-time. Personal or Organization account. Identity verification (PAN/Aadhaar-level ID, address, phone). Organization needs a **D-U-N-S number** (free, takes days–weeks).
- [ ] **Apple Developer Program** — $99/year. Individual (your name shows as seller) or Organization (needs D-U-N-S + registered company).
- [ ] **Android developer verification** — Google is rolling out a requirement that apps on certified Android phones, *including sideloaded APKs*, come from a verified developer (started in some countries in 2026, global after). Affects the APK beta plan → check status before sharing APKs.
- [ ] Decide: register as individual now, or form a company (LLP / Pvt Ltd) first? Company name shows as seller and protects you personally.

### Required by BOTH stores
- [ ] **Privacy policy** on a public URL (what data: location, phone/email, reviews, photos; why; how long; who it's shared with; grievance contact — required under India DPDP Act 2023)
- [ ] **Terms of use** + **community guidelines** for reviews
- [ ] **Account deletion** inside the app AND a web link to request deletion (both stores require this if users can create accounts)
- [ ] **User-generated content rules** (reviews, photos, cafe submissions): report button, block user, content moderation/filtering, published contact for complaints, ability to remove content quickly
- [ ] **Location permission**: ask only "while using the app", explain why on screen before the system prompt; app must still work if denied (manual area search). Avoid background location — it triggers extra review.
- [ ] **Demo login for reviewers** (test phone number + OTP or test account) and review notes
- [ ] **No placeholders / broken screens / crashes**; app must have real content (pre-load Bangalore cafes)
- [ ] **Data attribution**: "© OpenStreetMap contributors" visible; Google logo/attribution where Google data shown
- [ ] Support email + support/website URL
- [ ] Age rating questionnaire (expect a low rating; UGC may raise it)

### Google Play specifics
- [ ] Upload as **Android App Bundle (.aab)**, not APK
- [ ] **Target the latest required Android API level** (Google raises it every August)
- [ ] **Data safety form** (must match privacy policy and actual SDKs — e.g. Firebase/analytics)
- [ ] Content rating (IARC questionnaire), target audience (set 18+ or 13+ to avoid kids-policy rules), ads declaration
- [ ] **Closed testing: at least 12 testers opted in for 14 continuous days** before applying for production (new personal accounts) — our 200–300 beta friends cover this
- [ ] Store listing: app icon 512×512, feature graphic 1024×500, 2–8 phone screenshots, short (80 chars) + full description

### Apple App Store specifics
- [ ] Build with a **current Xcode / iOS SDK** (Apple enforces a minimum each spring). No Mac needed if using **Expo EAS Build** (cloud build + EAS Submit)
- [ ] **App Privacy "nutrition label"** in App Store Connect + privacy manifest for SDKs
- [ ] **If we offer Google login, we must also offer Sign in with Apple** (or an equivalent privacy-focused login) — phone OTP alone avoids this
- [ ] Location purpose string (`NSLocationWhenInUseUsageDescription`) in plain words
- [ ] No App Tracking Transparency prompt needed unless we track users across other apps/ads
- [ ] **Not a "web wrapper"** — app must feel native (Guideline 4.2). React Native is fine
- [ ] Screenshots for 6.9" iPhone (and iPad if supported), description, keywords, support URL
- [ ] Beta via **TestFlight** (up to 10,000 external testers; first build gets a quick review)
- [ ] Review usually takes 1–3 days; expect at least one rejection round — normal

### Common rejection reasons for an app like Kafio
1. No way to report/block abusive reviews → add before submitting
2. Login required just to browse → let people browse cafes without signing up
3. Reviewer can't log in (OTP) → provide test number
4. Location asked at launch with no explanation
5. Missing account deletion
6. Privacy policy doesn't match the data actually collected

## 13. Open questions

- [x] **App name?** → **Kafio** (D24; IP India search pending)
- [x] Mobile first, web first, or both? → **Both** (D10)
- [ ] Which mobile framework (Flutter vs React Native)? Using React Native + Next.js would share code/language between app and web.
- [ ] Supabase vs FastAPI backend?
- [x] Google Places or OSM-only? → **Free OSM first, pay for Google later if needed** (D11)
- [ ] Solo project or team?
- [ ] Target launch date?

### Name shortlist (not checked for trademark / domain / Play Store availability yet)

| Name | Idea behind it |
|---|---|
| **Kaapi Trail** | "Kaapi" = Bangalore's filter coffee; local flavour, trail = discovering places |
| **Adda** | Indian word for a hangout spot where friends gather — matches "experience" focus |
| **CafeHop** | Clear and simple — hopping between cafes |
| **Sip & Seek** | Playful; discovery angle |
| **Mood & Mug** | Mood-based discovery is the core feature |
| **Brewmap** | Map + brew; very clear what it does |
| **Nook** | Short, cosy, "find your nook" tagline |
| **Haunt** | "Find your next haunt" — your regular spot |

Before finalising: check domain (.in / .app), Play Store / App Store, Instagram handle, and Indian trademark search.

### "Kivora" — earlier working name (replaced by Kafio, D24) (checked 2026-11-28, informal check, not legal advice)

| Check | Finding | Risk |
|---|---|---|
| Existing app / company called Kivora | None found (similar: Luvora, Aivora, Kapiva) | Low |
| US trademark | KIVORA, Class 9, Changsha Chumocheng Technology (filed 2025-04-01, reportedly registered 2025-11) — goods list not confirmed | Medium only if launching in the US / goods include software |
| India trademark | KIVORA appl. 8044885, **Class 21 (housewares/glassware)**, not yet registered | Low — different class |
| UK trademark | KIVORA, Class 6 (metal locks), published 2026-08 | None for us |
| Copyright | Names/words can't be copyrighted | None |
| Domains | `kivora.in` → no DNS record (**possibly free**); `kivora.app`, `kivora.co.in`, `getkivora.com` → in use; `kivora.com` → couldn't confirm | Check at a registrar |

**Classes we'd need in India:** 9 (mobile app), 42 (online platform/software), 35 (directory/advertising), optionally 43 (info about cafes).
**Still to do:** official search at IP India public search (tmrsearch.ipindia.gov.in) for classes 9/35/42/43; check Play Store, App Store, Instagram `@kivora`; buy domain; file TM (~₹4,500/class online for individuals/startups).

---

## 13b. App code & how to run (added 2026-11-28)

### Folder layout
```
bangalore-cafe-app/
  PROJECT.md, CLAUDE.md
  data_pipeline/
    fetch_osm_cafes.py     # 1. pull cafes from OpenStreetMap → output/osm_cafes.csv
    build_app_data.py      # 2. add areas, drop cyber cafes/unnamed → app/src/data/cafes.json
  supabase/schema.sql      # run once in Supabase SQL editor
  app/                     # Expo app (Android + iPhone + web)
    src/app/               # screens (Expo Router: every file = a route)
      (tabs)/index.tsx     #   Discover
      (tabs)/map.tsx       #   Map
      (tabs)/saved.tsx     #   Bucket list
      (tabs)/profile.tsx   #   Profile, delete account
      cafe/[id].tsx        #   Cafe page + reviews + report/block
      review/[id].tsx      #   Review form (Section 7)
      onboarding.tsx, preferences.tsx, area.tsx, add-cafe.tsx, feedback.tsx, privacy.tsx
    src/lib/               # logic: recommend.ts (Section 6), tags.ts (Section 8), catalog.ts (Sections 3/7),
                           #        backend.ts (Supabase calls / demo mode), geo.ts, storage.ts
    src/state/app-store.tsx  # app state (prefs, saved, location, reviews)
    src/components/        # UI pieces, cafe card, map (web: Leaflet; native: placeholder)
    .env.example           # Supabase keys go in .env.local
```

### Run locally
```
nvm use 26.13.1            # (Node 18 projects: nvm use 18.16.1)
cd app
npx expo start --web       # opens http://localhost:8081
npx tsc --noEmit; npx expo lint   # checks before calling anything done
npx expo export -p web     # production build → app/dist (static files)
```
Refresh cafe data (needs `pip install overturemaps duckdb requests`):
```
cd data_pipeline
python fetch_osm_cafes.py                       # 1. OpenStreetMap → output/osm_cafes.csv
overturemaps download --bbox=77.40,12.80,77.80,13.15 -f geoparquet -t place -o output/overture_places_blr.parquet   # 2. Overture (~40 MB)
python build_app_data.py                        # 3. merge + overrides → app/src/data/cafes.json
```
Google Maps keys for real builds (not needed for Expo Go): `GOOGLE_MAPS_ANDROID_KEY`, `GOOGLE_MAPS_IOS_KEY` in `app/.env.local` (read by `app/app.config.ts`).

### Demo mode
Without `app/.env.local`, reviews/feedback stay in the browser only and a "Demo mode" banner shows. Fine for solo testing, **not** for friends.

### What the user needs to do before wave 1
1. **Supabase** (free): create project at supabase.com (region: Mumbai `ap-south-1`) → SQL Editor → run `supabase/schema.sql` → Authentication → enable **Anonymous sign-ins** → Project Settings → API → copy URL + publishable key into `app/.env.local` (see `.env.example`).
2. **Hosting** for the web link (free tiers): EAS Hosting (Expo account) *or* Netlify / Vercel / Cloudflare Pages — upload `app/dist`. Single-page app: configure all routes → `index.html`.
3. **Contact email** for privacy policy (`app/src/app/privacy.tsx`, `CONTACT_EMAIL`) — use a dedicated email, not a personal work address.
4. Optional: buy `kivora.in` and point it at the hosting.

### Seed content (team visits) — added 2026-11-29
Real first-hand content from the Kafio team, bundled in the app so the beta isn't empty:
- **Reviews:** `app/src/data/seed-reviews.ts` (shown as "Kafio team"; can't be reported/blocked).
- **Photos:** `app/assets/cafes/*.jpg` (faces cropped/blurred; originals kept in `data_pipeline/photos/<cafe>/`).
- **Prices / verified details:** `data_pipeline/cafe_details.csv` (id, name, price, price_short, source_note) → `python build_app_data.py`.
- [ ] **When Supabase is connected:** insert seed reviews into `reviews` (under a team account) and photos into `review-photos`, then remove them from the bundle.

| Cafe | Added | Details |
|---|---|---|
| Now Boarding Cafe, Jayanagar | 2026-11-29 | 5★, moderate crowd, went with friends, would go again, staff explained rules; ₹100/person/hour (food & drinks extra, + GST); good food, price-friendly; 3 photos of the game shelves |

### Sign-in setup (needs Supabase first) — D28
1. **Supabase → Authentication → Sign In / Providers:** keep "Anonymous sign-ins" ON (guests), turn ON "Allow manual linking" (guest → account keeps data).
2. **Google:** Google Cloud Console → APIs & Services → OAuth consent screen (External, app name Kafio) → Credentials → OAuth client ID → *Web application* → Authorized redirect URI `https://<project>.supabase.co/auth/v1/callback` → copy Client ID + Secret into Supabase → Providers → Google.
3. **Apple** (needs the $99 Apple Developer account): Certificates, IDs & Profiles → App ID `app.kafio` with "Sign in with Apple" → in Supabase → Providers → Apple add Client IDs `app.kafio` and `host.exp.Exponent` (the latter lets it work inside Expo Go). For Apple sign-in on the **website**, also create a Services ID + key (.p8) and paste into Supabase.
4. **Supabase → Authentication → URL Configuration → Redirect URLs:** add `kafio://auth-callback`, `exp://**` (Expo Go testing) and the website URL.
Until this is done the buttons show "Sign-in turns on once the Kafio server is connected" and guests continue.

### Known gaps in v0.1 (to do)
- [x] Native (Android/iOS) map — added 2026-11-28 (react-native-maps). **Before Play Store build: add Google Maps API key** (`androidGoogleMapsApiKey` in app.json plugin; free tier)
- [x] Photos on reviews (code done; works once Supabase is connected — bucket + policies in `schema.sql`; reported reviews hide photos too)
- [ ] Saved list & preferences stored per device only (move to Supabase so they survive reinstall)
- [ ] Budget / price data, open-now, amenity filters (need data)
- [ ] App icon & splash still Expo defaults — need Kafio logo
- [ ] Admin view for reports / cafe submissions (use Supabase dashboard for now)
- [ ] Analytics + crash reporting (Section 12b)
- [ ] Personal map of visited cafes (F6)

## 14. Things considered and left out / postponed

| Item | Status | Why |
|---|---|---|
| Live crowd data ("12 people inside now") | ❌ Dropped | Can't get it reliably; use timestamped user reports instead (F10) |
| Mandatory location tracking | ❌ Dropped | Privacy; made optional (D5) |
| Scraping Zomato / Google | ❌ Dropped | Against their terms; legal risk |
| Long review forms with many text questions | ❌ Dropped | Kills completion rate (D7) |
| Separate "Group Decision" + "Find a place for us" | ❌ Merged into F9 | Duplicate (D8) |
| Social features in MVP | ⏸ Postponed to Phase 3 | Need user base first (D9) |
| Collaborative filtering in MVP | ⏸ Postponed to Phase 3 | Need review data first (D6) |
| Other cities | ⏸ Postponed | Bangalore first (D1) |

---

## 15. Progress log

Add a new entry at the top each time work is done.

| Date | What was done |
|---|---|
| 2026-11-29 | **Levista correction (user):** they are two different places — **Cafe Levista** = small roadside stall at MG Road Metro, **Levista Gourmet Studio** = Levista chain outlet nearby. Merge undone (`merge_cafes.csv` now empty, kept for future use); Gourmet Studio tagged Popular chain + Classic cafe. New `data_pipeline/location_overrides.csv` (id, name, lat, lon, source_note) for exact pins — both Levista pins set from the user's map links. Total 2,997 cafes. |
| 2026-11-29 | **Hand merges:** new `data_pipeline/merge_cafes.csv` (keep_id, drop_id, name, source_note) for duplicates the automatic rules miss. First: "Cafe Levista" (MG Road Metro) + "Levista Gourmet Studio" (53 m away) → one entry **Levista Gourmet Studio, MG Road** with phone + website (District lists it near MG Road Metro). Cafe Levista in EPIP Zone (Whitefield) kept — different outlet. Area labels now assigned after all merges. Total 2,996 cafes. |
| 2026-11-29 | **Duplicate cleanup (user found CCD "Tasker Town" listed twice):** new `dedupe()` step in `build_app_data.py` merges the same cafe appearing twice — (a) same name ≤ 100 m, (b) near-identical name ≤ 30 m, (c) same name + same specific address up to 10 km apart (Overture often has scattered pins), (d) non-chains with shorter addresses ≤ 1.5 km. Chains with vague addresses ("Outer Ring Road") kept as separate outlets. Keeps the richest record, fills gaps. **56 duplicates merged → 2,997 cafes.** Also: central high streets now used as area labels from the cafe's address (MG Road, Brigade Road, Church Street, Lavelle Road, Cunningham Road… — 81 cafes; OSM has no such localities, so they showed e.g. "Tasker Town"). The CCD is now one entry, "MG Road". Kept: Cafe Levista vs Levista Gourmet Studio (may be separate outlets). |
| 2026-11-29 | **Music v2 (user: v1 not good, gaps between tunes, shouldn't play during setup):** new composer — FM electric piano (DX-style Rhodes), neo-soul 9th chords, motif-based melodies with cadences, soft pad, warm bass, lazy brushed snare/kick/hats with swing + human timing, room reverb, tape warmth, light vinyl; 76 BPM, 12 phrases × (8 bars ≈ 25 s + 2 s reverb tail), 5.1 min of music, 3.2 MB. **Gapless engine:** two players alternate; next phrase starts when the current one's tail begins (tail overlaps next downbeat), old player then preloads the following phrase. Music now starts only after onboarding (not on /onboarding, incl. "Retake intro"). Verified in browser: preload/hand-off timeline correct, no music requested during intro, 0 errors; typecheck + lint pass. |
| 2026-11-29 | **Background music (D31):** composed 14 original lo-fi cafe phrases (D major, 84 BPM, ~11 s each, 2.7 min, 1.2 MB MP3) with a Python synth — electric piano chords + melody, bass, brushes, vinyl crackle (`data_pipeline/music/make_cafe_music.py` → `app/assets/music/`). App (`src/lib/music.tsx`, `expo-audio`) shuffles them, reshuffles when done (no repeat at the seam), volume 35%, respects iPhone silent switch, mixes with Spotify etc., pauses in background; web starts on first tap. 🔊/🔇 button in header. Tested in browser: plays, shuffle differs per session, toggle saved, 0 errors; typecheck + lint pass. |
| 2026-11-29 | Text colours warmed: section titles (DISTANCE, TYPE OF CAFE…) now dark coffee brown-black (new `label` token #3B2416, was grey), body text brownish black #2A1A10, helper text warm brown-grey #76604F. |
| 2026-11-29 | User still saw a brown background — their iPhone is in **dark mode**, so the app showed its espresso dark theme. Made the app **light-only (D30)**; verified in a dark-mode browser that it stays whitish cream. |
| 2026-11-29 | Background toned back to **whitish cream** (#FBF3EA) — #F6EBDF read as plain brown to the user. Doodles now **brownish orange** (#D2773A) per user, then made lighter (9% opacity). |
| 2026-11-29 | **Background fix (user couldn't see it on iPhone):** background now a visible lightest latte brown (#F6EBDF; white cards stand out on it); doodles drawn tile-by-tile instead of SVG `<Pattern>` (unreliable on iOS) and made a bit stronger (16%). |
| 2026-11-29 | **Doodle wallpaper (WhatsApp-style):** faint hand-drawn cafe doodles (cup, dice, controller, croissant, book, heart, bean, sparkle, paw, donut, music note, leaf) tiled behind Discover, Saved, Profile and the cafe page (`src/components/doodle-background.tsx`, original SVG line art via `react-native-svg`; 12% opacity light / 6% dark). Tested in browser (0 errors); typecheck + lint pass. |
| 2026-11-29 | **Final palette + font (D29 updated):** very light latte/caramel palette (user preferred light coffee tones over mint) and **Plus Jakarta Sans** font everywhere (`@expo-google-fonts/plus-jakarta-sans`, loaded at startup behind the splash; `fontFor()` maps weight → font file; Apple/Google sign-in buttons keep system font per brand rules). Tested in browser (font confirmed, 0 errors); typecheck + lint pass. |
| 2026-11-29 | **Palette switched to light mint → sky pastel (D29 updated)** after user found violet/pink too strong: dark text on gradient buttons/chips (`onGradient` token), deep teal for links/icons, cool white background, teal-black dark mode. |
| 2026-11-29 | **New look (D29):** replaced the brown coffee palette with electric violet + hot pink gradient (light) and midnight (dark). Gradient pill buttons and selected chips (`expo-linear-gradient`), borderless shadowed cards, bolder type, redesigned cafe cards (emoji tile, price badge, category pills, "New on Kafio" for unreviewed), soft-violet onboarding options + gradient progress bar, tab bar/header in brand colour. Theme tokens in `src/constants/theme.ts` (`primarySoft`, `accent`, `gradient`, `isDark`). Tested in browser light + dark (0 errors); typecheck + lint pass. |
| 2026-11-29 | **Hand-added cafes:** new `data_pipeline/manual_cafes.csv` for cafes missing from both OSM and Overture (skipped automatically if a source later has them; shown as "added by the Kafio team"). First entry: **Boardroom Cafe, Whitefield** (board game cafe, 2nd Floor, Plot 74, Road No 3, EPIP Zone; address from Board Game Cafe Finder/Justdial). Exact pin + Instagram (@boardroomcafe.in) later supplied by user. Confirmed absent from Overture incl. its Meta + Microsoft sources (release 2026-11-18). Total 3,053 cafes; board game 8. |
| 2026-11-29 | **Closed cafes:** new hand list `data_pipeline/closed_cafes.csv` (id, name, source_note) — removed from the app on build. First entry: **Dice N Dine** (Koramangala 5th Block board game cafe; Justdial/Zomato/magicPin/Wanderlog list it as closed; reported by user). Total cafes 3,052; board game cafes 7. |
| 2026-11-29 | **Photo viewer (user report: review photos couldn't be opened):** tapping a photo on the cafe page (top gallery or inside a review) now opens it full screen — swipe between photos, "2 / 3" counter, ✕ to close (`src/components/photo-viewer.tsx`). Tested in browser: opens, counter, closes, 0 console errors. Typecheck + lint pass. |
| 2026-11-29 | **Discover fix (user report):** experience moods (board games, gaming, pets…) ignored the chosen distance and listed every match up to 25 km. Now: matching cafes **within the chosen distance** first, then other nearby cafes; only if there are **no** matches within the distance does it widen to 25 km, with a label saying so (`useDiscover` in `src/hooks/use-ranked.ts`). Typecheck + lint pass. |
| 2026-11-29 | User asked about **Now Boarding Café, HSR Layout** — it was already in the data (Overture: "Now Boarding Café Terminal 2", 993 9th Main Rd) but tagged as a plain coffee shop with area "Sector 7". Added it to `category_overrides.csv` → board game cafe (board game cafes: 8). Pipeline fix: bare OSM locality names ("Sector 7", "5th Phase", ~110 cafes) now get their parent area → "HSR Layout Sector 7", "Yelahanka New Town 5th Phase" (`qualify_area()` in `build_app_data.py`). |
| 2026-11-29 | Added the team's first real review + 3 photos + price for **Now Boarding Cafe** (Jayanagar): seed-review system (`src/data/seed-reviews.ts`), bundled photos (staff member cropped out, background customer blurred), `cafe_details.csv` for verified prices (shown as "₹100/hr" on cards and full text in Info). Tested in browser (0 errors); iOS bundle builds. |
| 2026-11-28 | Added Google + Apple sign-in (D28): intro step 2 "Create your Kafio account" (Apple native button on iPhone, Google OAuth via in-app browser; guest link), sign-in sheet when a guest tries to rate/review, Profile account card (sign in / sign out), guest→account linking keeps data, name prefilled from account. DB rules: reviews/photos/reports require non-anonymous account (`is_permanent_user()`). New: `src/lib/auth.ts`, `src/components/account-buttons.tsx`, `src/app/sign-in.tsx`. Packages: expo-apple-authentication, expo-crypto. User confirmed Apple Maps on iPhone is fine. Tested in browser (0 errors); iOS + Android bundles build. |
| 2026-11-28 | Moved vibe question from intro to a Discover filter (D26). Added admin ban list to `schema.sql` (`banned_users` + `is_banned()` checked on reviews, reports, feedback, cafe submissions, photo uploads) (D27). Tested in browser: 0 errors. |
| 2026-11-28 | Renamed app **Kivora → Kafio** everywhere (screens, privacy policy, bundle id `app.kafio`, scheme, storage keys). Name checks: Outora ✗ (TM filed Cl.42/35), Sipora ~ (TM Cl.32 drinks), Cuppora ✗ (similar 'Cupora' coffee app), Kafio ✓ / Cafevora ✓ / Brewnook ✓ / Kaapi Trail ~ (no exact match). |
| 2026-11-28 | Labels: `coffee_shop` now shown as **"☕ Classic cafe"**, `chain` as **"🏷️ Popular chain"** (now pickable in filters/onboarding, shown on cards). Fixed chain tagging: every chain outlet is chain + classic cafe (Starbucks 60, Café Coffee Day 326, Third Wave 67, Costa 20). All 3,053 cafes have a category. User proposed new name **"Outora"** — found existing Indian TM applications for OUTORA in Class 42 + 35 (appl. 7888750 / 7888749, filed 2026-07-28, individual applicant) → flagged to user before renaming. |
| 2026-11-28 | **Data:** downloaded Overture Maps places for Bangalore (213k places), merged cafe-type entries with OSM (de-dup by name+distance, filters for junk/fast-food/cafeterias/localities, fixed broken 'Café' names, whole-word keyword rules). Result **3,053 cafes** (was 1,311): gaming 13, board game 7, art 8, book 7, pet 5, cowork 3. **App:** Quick rate (2 taps), photos on reviews (up to 3; Supabase Storage), Google Maps + Instagram buttons on cafe page (links only, D21), Google Maps provider for phone map (Android now; iPhone in real builds once key added — Expo Go iPhone falls back to Apple Maps), experience moods now show matching cafes first up to 25 km. Attribution updated (OSM + Overture). Decisions D21–D23. Tested in browser (0 errors); iOS + Android bundles build. |
| 2026-11-28 | User spotted "Now Boarding Cafe" (Jayanagar) tagged as coffee shop — it's a board game cafe. Added `data_pipeline/category_overrides.csv` (hand-verified categories, always win; with source note) + name rule "board" as a word → board_game. Fixed: Now Boarding Cafe, Board 4 Bored ×2. Board game cafes in app: 1 → 4. Many experience cafes are still missing or mislabelled — hand-curation needed (Section 5). |
| 2026-11-28 | Added native map to the phone app (`react-native-maps` 1.29.11, `src/components/cafe-map.tsx`): Apple Maps on iPhone (no key), Google Maps on Android (key needed only for store builds). Web keeps Leaflet. |
| 2026-11-28 | Added "✨ All" option to multi-select preference questions (onboarding: cafe types, company; Preferences page: same). Tap again to clear all. Not added to review "Good for" (would weaken personality tags) or Add-cafe type. |
| 2026-11-28 | User previewed app on iPhone via Expo Go (Expo account `shank115`, logged in on CLI + phone). Rebuilt onboarding as 6 swipe-style steps (welcome → name → cafe interests → company → vibe + budget → location) with progress bar, back button, slide animation and haptics (`expo-haptics`; `src/lib/haptics.ts`). Removed "Skip". Added Profile → "Retake intro questions". Tested in browser: 0 errors. |
| 2026-11-28 | **Built Kivora v0.1 (web beta).** Set up nvm-windows (Node 26 for Kivora, Node 18.16.1 kept for old projects). Created Expo SDK 58 app in `app/`: onboarding quiz, Discover (mood chips, distance/category filters, ranked list, Surprise me), Map (Leaflet/OSM), cafe page (directions, save, "have you visited?", rating summary, personality tags, reviews with report/block), 30-second review form with category questions, bucket list, profile (preferences, add missing cafe, feedback, privacy policy, delete account), area picker. Wrote `supabase/schema.sql` and `data_pipeline/build_app_data.py` (adds area to 99% of cafes, exports 1,311 cafes to the app). Tested in headless browser at phone size: full flow works, 0 console errors; typecheck, lint, expo-doctor (20/20) pass; production web export builds (2.5 MB). Runs in on-device demo mode until Supabase is connected. |
| 2026-11-28 | **Kivora** adopted as working name. Added app store release checklist (Section 12c) for Google Play + Apple App Store. |
| 2026-11-28 | User proposed name **Kivora**. Informal trademark/domain check done (Section 13) — no conflicting app/company found; existing KIVORA marks are in unrelated classes (India Cl.21, UK Cl.6) plus a US Cl.9 mark. Official IP India search still pending. |
| 2026-11-28 | Added beta testing plan (Section 12b): 200–300 Bangalore friends, web link + store testing instead of APK only, two waves, testers seed reviews and missing cafes. |
| 2026-11-28 | Decided: both mobile + web (D10); free OSM data first, paid Google Places later if needed (D11). Wrote `data_pipeline/fetch_osm_cafes.py` and pulled **1,351 Bangalore cafes** from OpenStreetMap into `data_pipeline/output/osm_cafes.csv`. Found experience cafes and hours/phone/area mostly missing in OSM. Fixed category guessing (internet cafes → `cyber_cafe`, D12; word-match for pet). Added name shortlist. |
| 2026-11-28 | Idea finalised and reviewed. Decided Bangalore-only, all cafes (not just gaming). Created project folder `E:\Python\bangalore-cafe-app` and this PROJECT.md with full feature plan, data strategy, recommendation formula, review questions, personality-tag rules, draft schema. No code yet. |
