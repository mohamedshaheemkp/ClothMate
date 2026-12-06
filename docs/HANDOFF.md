# HANDOFF — the baton between Claude and Antigravity
_Rewrite this ENTIRE file at the end of every session._

**Last session:** 2026-12-06 by Antigravity
**Last known good state:** 2026-12-06 (Phase 1 `1/8` baseline @ `20037ce` intact; `52 passed, 1 skipped, 1 warning` in standard Docker `pytest`; GarmentIQ throwaway trial completed outside repo)
- **Trial pointer (`..\clothmate-trials\garmentiq\TRIAL_REPORT.md`):**
  1. Default GarmentIQ (`20.68 s/img` CPU, `3.26 GB` container): `3/8` classes right (`EXIF=3` made 4 t-shirts upside-down), `8/8` clean BiRefNet masks (card excluded), `3/8` usable landmarks (pixels only, missing trousers thigh/knee/inner-hem).
  2. With EXIF-aligned BiRefNet mask in `card_detect_prototype.py`: numeric score stays `1/8` (`1/7` excl. `white print.jpg`), **4/8 visual hits** (all 4 t-shirts), `4/8` still return no candidate.
  3. Answer-key audit (`..\clothmate-trials\garmentiq\key_audit\`): **ASSUMPTION** — `KNOWN_CARD_BOUNDS` looks shifted/oversized on 3 t-shirts (`113247` `~76 px`, `white print` `~71 px`, `113307` `~19 px` + oversized) while `blue polo` aligns (`IoU 0.899`).
  4. **EXIF bug:** `garmentiq` calls `PIL.Image.open()` without `exif_transpose()`, rotating masks 180° relative to `cv2.imread()` on `EXIF=3` photos.
  5. **Open questions for leader:** licensing/trademark, browser vs server privacy, landmark spec gaps, scale source.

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
1. **GarmentIQ throwaway trial completed outside repo (`..\clothmate-trials\garmentiq\TRIAL_REPORT.md`):**
   - Built isolated Docker image (`clothmate-garmentiq-trial:latest`, `3.26 GB`), benchmarked 8 dataset photos, inventoried landmarks vs all 14 `specs/*.json`, tested EXIF-aligned BiRefNet masks with `tools/card_detect_prototype.py`, and generated full-res key-audit overlays in `..\clothmate-trials\garmentiq\key_audit\`.
   - Zero changes to `api/`, `core/`, `clothmate-web/`, `backend-springboot/`, `specs/`, or `KNOWN_CARD_BOUNDS`.

## Half-finished (exact place I stopped)
- Trial report (`TRIAL_REPORT.md`) and full-res `key_audit/` overlays are ready for user & team-leader review.

## NEXT STEP (one thing, concrete)
1. User visually inspects `..\clothmate-trials\garmentiq\key_audit\*_key_audit.jpg` to confirm the 3 suspected `KNOWN_CARD_BOUNDS` entries (`113247`, `113307`, `white print`), and leader decides browser (`OpenCV.js`) vs server upload + GarmentIQ licensing before Phase 2.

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
- `KNOWN_CARD_BOUNDS` in `tools/test_dataset_auto_measure.py:23-35` is suspected shifted/oversized on `white print.jpg` (`~71 px`), `IMG_20261016_113247.jpg` (`~76 px`), and `IMG_20261016_113307.jpg` (`~19 px` + oversized) (`ASSUMPTION` pending user review of `key_audit/`)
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
