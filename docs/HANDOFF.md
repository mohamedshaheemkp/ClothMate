# HANDOFF — the baton between Claude and Antigravity
_Rewrite this ENTIRE file at the end of every session._

**Last session:** 2026-12-06 by Antigravity
**Last known good state:** 2026-12-05 (commit `6c17534` — `Merge cleanup: remove dead code, split dependencies, refresh docs`; `52 passed` in standard Docker `pytest`)

## Repo state
- **Active branch:** `feature/auto-card` (branched from `6c17534`; NOT pushed).
- **Untracked WIP files (Phase 1 prototype, not committed yet):**
  - `tools/card_detect_prototype.py`
  - `tests/test_card_detect.py`
  - (Debug images written to gitignored `dataset/debug/*_card_debug.jpg`.)
- **Recent commits before this handoff:**
  - `6c17534` — `Merge cleanup: remove dead code, split dependencies, refresh docs`
  - `7ac94f5` — `docs(cleanup): batch 5b - root README and handoff`
  - `997e066` — `docs(cleanup): batch 5a - fix counts, run guide, measurement notes, integration`
- **Environment on this machine:**
  - **Docker Desktop:** **STOPPED** at handoff time (`open //./pipe/dockerDesktopLinuxEngine: The system cannot find the file specified` after server restart). Start Docker Desktop before running pytest or dataset benchmarks.
  - **Host PATH:** No local Python `venv/`, Java, Node, or Maven on PATH — do not run `npm install`, `pip install`, or `mvn` on the host.

## Cleanup summary (already merged to `main` in `6c17534`)
- `52 passed` in standard Docker `pytest` (down from `62` baseline by `-7` unused Phase 0 `geometry`/`units` and `-3` net merged overlapping tests).
- `14` garment specs (`6` men's, `8` women's).
- `clothmate-fastapi` image: `322MB` (`75.9MB` content), down from `887MB` (`222MB` content).
- 4-tier Docker Compose stack ports: `:4200` (Angular/Nginx), `:8080` (Spring Boot), `:8000` (FastAPI), `:5432` (PostgreSQL).

## Done in this session (`feature/auto-card` Phase 1 WIP)
1. **Verified branch & baseline:** Confirmed `feature/auto-card` at `6c17534` and `52 passed` in Docker `pytest`.
2. **Phase 1 Step 1 (proposal approved):** Proposed edge-based card detector (`cv2` + `numpy`) and pass threshold `IoU >= 0.75` and `Mean Corner Error <= 20.0 px`; user approved.
3. **Phase 1 Step 2 (prototype + tests created, initial run completed before Docker stopped):**
   - Created `tools/card_detect_prototype.py` (no `api/`, `core/`, Angular, or Spring files touched).
   - Created `tests/test_card_detect.py` with `pytest.importorskip("cv2")` and 5 synthetic tests (two-tone, tilted/rotated, blue garment + pocket nearby, vertical card long-edge ordering, blank image low confidence).
   - Standard `pytest` (`requirements.txt` + `requirements-dev.txt`): `52 passed, 1 skipped, 1 warning in 1.35s`.
   - Synthetic OpenCV tests (`requirements-tools.txt` + `requirements-dev.txt`): `5 passed in 0.94s`.
   - 8-photo dataset benchmark (`python -m tools.card_detect_prototype`): **`1/8 passed`**:
     - `t-shirt/blue polo.jpg`: `Conf 0.97`, `IoU 0.899`, `Err 6.2 px` (**PASS**).
     - Other 7 photos (`lines shirt.jpg`, `black pant.jpg`, `line jeans.jpg`, `IMG_20261016_113247.jpg`, `IMG_20261016_113307.jpg`, `white print.jpg`, `black trouser.jpg`): `Conf 0.00`, `IoU 0.000`, `Err inf` (**FAIL** — `no valid card candidate found (click manually)`).
   - Visual inspection of `dataset/debug/*.jpg` showed why the 7 failed:
     1. Faint white-on-cream tile edge on the card's top half leaves small Canny gaps, preventing closed contour detection.
     2. `estimate_garment_mask` fills outer contours (`cv2.FILLED`) with `15x15` close, swallowing cards near sleeves (`lines shirt.jpg`) or between pant legs (`black pant.jpg`).
     3. Ground-truth note: in `dataset/debug/white print_card_debug.jpg`, `KNOWN_CARD_BOUNDS["white print.jpg"]` `(570, 280, 220, 140)` in `tools/test_dataset_auto_measure.py` is shifted upward above the physical card.

## Half-finished (exact place I stopped)
- **Phase 1 (`feature/auto-card`):** Stopped after the initial `1/8` dataset run because Docker Desktop stopped after a server restart, and waiting for user choice between:
  - **Option A:** Keep the honest `1/8` baseline prototype as-is, log results + browser (`OpenCV.js`) vs backend-upload question in `docs/DECISIONS.md`, and commit `feat(auto-card): phase 1 - card detector prototype and evaluation`.
  - **Option B:** Make one targeted fix to `tools/card_detect_prototype.py` (fix garment-mask hole-fill + add adaptive/edge-bridging for faint white-on-cream card borders), re-run the Docker tests & 8-photo benchmark once Docker Desktop is running, then log `docs/DECISIONS.md` and commit Phase 1.

## Feature plan (`feature/auto-card` — after Phase 1 is committed and approved)
- **UX flow:** `Manual | Auto` toggle. Auto = (1) detect card, (2) user confirms/drags corners (gate), (3) find garment outline & place points, (4) user adjusts.
- **Phase 2:** App wiring; browser (`OpenCV.js`) vs backend upload still undecided (leader sign-off needed).
- **Phase 3:** Garment outline (GrabCut with user box first), landmarks from shape.
- **Small items:** Scale-sanity check, A4 reference dropdown.
- **Why current UI auto fails:** `clothmate-web/src/app/card-detector.service.ts` uses colour similarity + axis-aligned bounding box (two-tone card gets half height, blue polo confuses it, tilt breaks it); `autoScanCard` probes 4 fixed spots. `core/landmarks.py` places pins at fixed image fractions and does not look at the garment.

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

## Needs user decision
- **Phase 1 Step 2:** Start Docker Desktop and choose **Option A** (commit honest `1/8` baseline) or **Option B** (one targeted detector improvement + re-run before committing Phase 1).
- **Phase 2 architecture:** Browser (`OpenCV.js`) vs backend photo upload for auto-detect (needs team leader sign-off).
- **Accuracy docs contradiction:** `docs/leader_update.md` says `"Validated on one garment"` (`blue polo`), while `docs/accuracy_report.md` lists 8 garments (`GARMENT-01`..`GARMENT-08`). Confirm whether garments `02–08` were really tape-measured.

## How to resume (commands)
1. Start **Docker Desktop**, then check branch & status: `git status; git log --oneline -5`
2. Run standard Python tests in Docker: `docker run --rm -v "${PWD}:/app" -w /app python:3.12-slim sh -c "pip install -q -r requirements.txt -r requirements-dev.txt && python -m pytest -q"`
3. Run Phase 1 synthetic tests + dataset benchmark in Docker: `docker run --rm -v "${PWD}:/app" -w /app python:3.12-slim sh -c "pip install -q -r requirements-tools.txt -r requirements-dev.txt && python -m pytest -q tests/test_card_detect.py && python -m tools.card_detect_prototype"`
