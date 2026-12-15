# Decisions log (newest at the bottom)
| Date | Decision | Why | By |
|---|---|---|---|
| 2026-10-21 | Manual clicking instead of auto-detection | limited time | user |
| 2026-10-30 | Scrapped Streamlit version; rebuild from scratch | industry-ready stack needed | user |
| 2026-10-30 | Angular first, Spring Boot, PostgreSQL, REST | team leader's choice | team leader |
| 2026-10-30 | Learn-by-typing with explanations (no blind pasting) | must explain code to company | user |
| 2026-11-11 | Photo stays in browser; only points sent | privacy + simpler backend | user/AI |
| 2026-11-11 | Bank card as first scale reference; A4 later | leader's guidance | leader |
| 2026-11-17 | Focus on normal-wear clothes first; innerwear (and its privacy concerns) deferred | Narrow scope for the demo | user |
| 2026-11-17 | Browser-only photo handling stays the default; server upload is an open option for normal wear, pending leader sign-off | Already built; no longer a blocker | user/AI |
| 2026-11-19 | Removed unused Angular scaffold files (app.html, app.css, garment.service.ts) | Nothing referenced them; build and tests still pass | user |
| 2026-11-19 | Deduplicated pants vs. trousers to 14 canonical garment specs | Avoid redundancy and align tests and specs with documentation | user/AI |
| 2026-11-19 | Explained shoulder $-2.2\text{ cm}$ variance as 2D Euclidean chord vs. 3D back-yoke curved tape arc | Geometrically exact pattern chord vs. curved tailoring tape path | user/AI |
| 2026-11-19 | Added `ease_cm` insertion to `MeasurementStore.save` | Fulfill PostgreSQL database schema contract | user/AI |
| 2026-11-19 | Added Session History view in Angular connected to `/api/sessions` | Allow reviewing persisted measurements across user runs | user/AI |
| 2026-11-19 | Full 4-tier Docker compose containerization (`fastapi`, `backend`, `web`, `db`) | One-command industry-ready deployment (`docker compose up`) | user/AI |
| 2026-12-03 | Known issue: `docs/measurement_notes.md` line 39 (`*Status:*`) still lists deleted `mens_pants.json`/`womens_pants.json` | Preserved verbatim during Batch 2 move; will refresh in Batch 5 docs pass | user/AI |
| 2026-12-05 | Batch 3a: Deleted unused Phase 0 `core/geometry.py` & `core/units.py` (+ 7 tests) | Nothing in `api/`, `core/`, or `tools/` imported them; `docs/LEARNING_LOG.md` updated to `core/homography.py` | user/AI |
| 2026-12-05 | Batch 3c: Merged 9 unique assertions into split test files, removed `tests/test_api.py` & `tests/test_homography_mapping.py` | Preserved all distinct assertions (64 passed before delete, 52 passed after) without losing coverage | user/AI |
| 2026-12-05 | Known issue (3b): `dress` branches in `core/landmarks.py` and `garment-guide.component.ts` never run | `specs/womens_dress.json` has `"category": "top"`; kept untouched during cleanup | user/AI |
| 2026-12-05 | Known issue (3d): `tools/test_dataset_auto_measure.py:238` passes `str` (`spec_id`) to `predict_landmarks` | `core/landmarks.py` expects a `spec: dict` (`AttributeError` for any image not in the hardcoded list); kept untouched | user/AI |
| 2026-12-05 | Kept on purpose (3e): empty `app.routes.ts`, unused `provideRouter`, redundant `standalone: true` in `measure.component.ts` | `ng test` cannot run on this machine, and the planned login phase needs the Angular router | user |
| 2026-12-05 | Known issue (Batch 4): `requirements.txt` contains `pip freeze` leftovers (`iniconfig`, `pluggy`, `Pygments`, `opentelemetry-api`, `colorama`) | Removed only `pillow` and `opencv-python-headless` to `requirements-tools.txt`; left remaining lines untouched to avoid breaking transitive dependencies | user/AI |
| 2026-12-06 | Phase 1 card detector prototype committed as honest baseline (1/8 on dataset, blue polo only). Failure causes: faint white-on-cream card edge breaks Canny contours; garment mask hole-fill swallows cards near sleeves / between pant legs. Browser (OpenCV.js) vs backend upload still undecided - needs leader sign-off. | Establish an honest, tested baseline before running the throwaway GarmentIQ segmentation trial | user/AI |
| 2026-12-12 | Prioritize Flat Garment AI measurement + Chatbot API (`F1–F4`, `C1`) now; defer AI Body Scan (`L5` / `/video-measurements`) until later. Design FastAPI contract to align with `ZimutailFrontend` and Miro `customer sizing` flow (confidence gate, plausibility checks, `capture_method` + `version`, `cm`/`inch`, size-chart matching) even without frontend repo access. | Team frontend (`ZimutailFrontend`) already defines the UI/flow contract; flat-garment core already exists in ClothMate | user/AI |
| 2026-12-14 | Switched from learning mode to professional delivery mode | User owns Zimutail AI Measurement module and presents to team; end-to-end delivery over step-by-step teaching | user |
| 2026-12-15 | Added nullable `size_basis`, `size_letter`, `size_number` columns to `measurement_session` (persisted only when `size.status == "ok"`) | Persist recommended size for valid body estimates while leaving out-of-range/old rows null; `db/schema.sql` only runs on empty `pgdata` volumes so existing DB volumes require `ALTER TABLE ... ADD COLUMN IF NOT EXISTS` | user/AI |
