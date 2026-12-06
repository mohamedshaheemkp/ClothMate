# HANDOFF — the baton between Claude and Antigravity
_Rewrite this ENTIRE file at the end of every session._

**Last session:** 2026-12-06 by Antigravity
**Last known good state:** 2026-12-06 (Phase 1 card detector prototype baseline committed on `feature/auto-card`; `52 passed, 1 skipped, 1 warning` in standard Docker `pytest`; `5 passed` synthetic OpenCV tests; `1/8` on dataset)

## Repo state
- **Active branch:** `feature/auto-card` (branched from `6c17534`; NOT pushed).
- **Recent commits before this handoff:**
  - `da59cbe` — `docs: handoff 2026-12-06`
  - `6c17534` — `Merge cleanup: remove dead code, split dependencies, refresh docs`
  - `7ac94f5` — `docs(cleanup): batch 5b - root README and handoff`
- **Environment on this machine:**
  - **Docker Desktop:** Must be running for Docker pytest, GarmentIQ trial, and 4-tier stack checks.
  - **Host PATH:** No local Python `venv/`, Java, Node, or Maven on PATH — do not run `npm install`, `pip install`, or `mvn` on the host.

## Verified baseline & Phase 1 test results
- **Standard Docker `pytest` (no `cv2`):** `52 passed, 1 skipped, 1 warning` (confirmed by user & tool run `1.35s`; `tests/test_card_detect.py` skips cleanly via `pytest.importorskip("cv2")`).
- **Synthetic OpenCV tests (`tests/test_card_detect.py` with `requirements-tools.txt`):** `5 passed in 0.94s`.
- **8-photo dataset benchmark (`python -m tools.card_detect_prototype`, threshold `IoU >= 0.75` and `Mean Corner Error <= 20.0 px`):** **`1/8 passed`**:
  - `t-shirt/blue polo.jpg`: `Conf 0.97`, `IoU 0.899`, `Err 6.2 px` (**PASS**).
  - Other 7 photos (`lines shirt.jpg`, `black pant.jpg`, `line jeans.jpg`, `IMG_20261016_113247.jpg`, `IMG_20261016_113307.jpg`, `white print.jpg`, `black trouser.jpg`): `Conf 0.00`, `IoU 0.000`, `Err inf` (**FAIL** — `no valid card candidate found (click manually)`).

## Done in this session
1. **Phase 1 Option A committed (`feat(auto-card): phase 1 - card detector prototype and evaluation (1/8 baseline)`):**
   - Committed `tools/card_detect_prototype.py` and `tests/test_card_detect.py` (no changes to `api/`, `core/`, `clothmate-web/`, or `backend-springboot/`).
   - Logged baseline `1/8` results, root failure causes (faint white-on-cream card edge breaking Canny contours; `estimate_garment_mask` hole-fill swallowing cards near sleeves / between pant legs), and the browser (`OpenCV.js`) vs backend upload open question in `docs/DECISIONS.md`.

## Half-finished (exact place I stopped)
- **Next up: Step 2 of the GarmentIQ throwaway trial** (outside the repo at `..\clothmate-trials\garmentiq`) to test whether GarmentIQ's BiRefNet garment mask improves our card detector and evaluate GarmentIQ's classification + DeepFashion2 landmarks honestly for the team leader.

## NEXT STEP (one thing, concrete)
1. Run **Step 2**: create `..\clothmate-trials\garmentiq` (outside `Clothmate/`), build its Docker image (`python:3.12-slim` + CPU-only `torch` + `garmentiq` + `opencv-python-headless`), mount `dataset/images` read-only at `/data`, and download `hrnet.pth`, `tiny_vit_inditex_finetuned.pt`, and BiRefNet `model.safetensors` into `/out/models`.

## Found, not fixed (out of scope for Phase 1)
- Secrets in `docker-compose.yml` and `application.properties` (move to `.env` later)
- `confidence=0.88` hard-coded constant in `api/main.py`
- No A4 reference dropdown
- No scale-sanity check (wrong polo calibration gave `162 cm` length)
- Label overlap in garment guide (`clothmate-web/src/app/garment-guide.component.ts`)
- Wrong demo session (`sessions=1` / `2`) saved in PostgreSQL DB
- `StarletteDeprecationWarning` (`httpx` with `starlette.testclient`) in `pytest`
- `pip-freeze` leftovers in `requirements.txt` (`iniconfig`, `pluggy`, `Pygments`, `opentelemetry-api`, `colorama`)
- Dress branches never run (`core/landmarks.py` & `garment-guide.component.ts`; `specs/womens_dress.json` has `"category": "top"`)
- `tools/test_dataset_auto_measure.py:238` passes `str` (`spec_id`) to `predict_landmarks`, which expects a spec `dict` (`AttributeError` on unknown images)
- `KNOWN_CARD_BOUNDS["white print.jpg"]` `(570, 280, 220, 140)` in `tools/test_dataset_auto_measure.py:34` is shifted upward above the physical card
- Empty `app.routes.ts` / unused `provideRouter` / redundant `standalone: true` in `measure.component.ts` (kept intentionally: `ng test` cannot run locally and login phase needs router)
- `docs/accuracy_report.md` uses hand-placed landmarks and fixed card boxes (measures geometry maths, not auto-detect)

## Open questions
- **Phase 2 architecture:** Browser (`OpenCV.js`) vs backend photo upload for auto-detect (needs team leader sign-off).
- **Accuracy docs contradiction:** `docs/leader_update.md` says `"Validated on one garment"` (`blue polo`), while `docs/accuracy_report.md` lists 8 garments (`GARMENT-01`..`GARMENT-08`). Confirm whether garments `02–08` were really tape-measured.

## New concepts learned
- `pytest.importorskip("cv2")` — cleanly skips tool-only OpenCV tests in minimal API test containers while still running them when `requirements-tools.txt` is installed (`tests/test_card_detect.py`).
- Polygon IoU + mean corner error — objective pixel-level scoring for card corner detection against a ground-truth box (`tools/card_detect_prototype.py`).

## How to resume (commands)
1. Check branch & status: `git status; git log --oneline -3`
2. Run standard Python tests in Docker: `docker run --rm -v "${PWD}:/app" -w /app python:3.12-slim sh -c "pip install -q -r requirements.txt -r requirements-dev.txt && python -m pytest -q"`
3. Run Phase 1 synthetic tests + dataset benchmark in Docker: `docker run --rm -v "${PWD}:/app" -w /app python:3.12-slim sh -c "pip install -q -r requirements-tools.txt -r requirements-dev.txt && python -m pytest -q tests/test_card_detect.py && python -m tools.card_detect_prototype"`
