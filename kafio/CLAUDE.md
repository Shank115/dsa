# CLAUDE.md

Project: an app to discover **all cafes in Bangalore** (not only gaming/experience cafes) with mood-based discovery, structured reviews and personalised recommendations.

**Read `PROJECT.md` first** — it is the single source of truth: decisions, features and phases, data strategy, recommendation formula, review questions, schema, open questions, and progress log.

Rules for working on this project:
- After any meaningful work or decision, update `PROJECT.md`: tick feature checkboxes, add to the Decisions table, update Quick Status, and add a dated entry at the top of the Progress Log.
- Don't change a decision in the Decisions table without the user agreeing; record the change with a new date.
- App code is in `app/` (Expo SDK 58) — follow `app/AGENTS.md` (check versioned Expo docs, use `npx expo install`, run `npx tsc --noEmit` + `npx expo lint` before declaring done). Node via nvm-windows: Kafio uses Node 26 (`C:\nvm4w\nodejs`); user's older projects use 18.16.1.
- Data: OpenStreetMap + Overture Maps (merged in `data_pipeline/build_app_data.py`; credit both in the app). **Never show Google reviews/photos/ratings (D21)** — only free Google Maps links and the Google map itself on phones. Never scrape Zomato/Swiggy/Google.
- Categories: every cafe gets one; regular cafes = "Classic cafe", chains = "Popular chain" + Classic cafe (D25). Hand fixes go in `data_pipeline/category_overrides.csv`. Permanently closed places go in `data_pipeline/closed_cafes.csv` (removed on build). Cafes missing from both sources go in `data_pipeline/manual_cafes.csv`. Duplicates the automatic `dedupe()` misses go in `data_pipeline/merge_cafes.csv`. Exact pin fixes go in `data_pipeline/location_overrides.csv`.
