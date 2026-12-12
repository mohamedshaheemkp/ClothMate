# HANDOFF — the baton between Claude and Antigravity
_Rewrite this ENTIRE file at the end of every session._

**Last session:** 2026-12-12 by Antigravity
**Last known good state:** 2026-12-12 (`F1` & `M1` complete; `57 passed, 1 skipped, 1 warning` in standard Docker `pytest`; `5 passed, 1 warning` in OpenCV `tests/test_card_detect.py`; full 4-tier Docker Compose stack rebuilt & verified live at `http://localhost:4200`)

## Repo state
- **Active branch:** `feature/auto-card` (branched from `6c17534`, pushed to `origin/feature/auto-card`; `main` untouched at `6c17534`).
- **Environment on this machine:**
  - **Docker Desktop:** Must be running for Docker `pytest`, GarmentIQ trial, and 4-tier stack.
  - **Host PATH:** No local Python `venv/`, Java, Node, or Maven on PATH — use Docker containers for tests/builds.

## Done in this session (2026-12-12)
1. **Verified GarmentIQ trial Steps A, B, C (`..\clothmate-trials\garmentiq\`):**
   - Wrote `/out/corrected_keys.json` for the 4 visually verified `t-shirt/*.jpg` photos (`red ok`, `green` old key wrong/shifted on 3 and slightly offset on `blue polo.jpg`); left the other 4 photos unverified/unscored (`4/4` on verified photos, `4/8` overall).
   - Step B confirmed `KNOWN_CARD_BOUNDS` in `tools/test_dataset_auto_measure.py` reproduces `docs/accuracy_benchmark.csv` (`True`), and revealed that 2–6 px taper noise on 4-corner red boxes caused `IMG_20261016_113307.jpg` length to jump `67.0 -> 120.6 cm` (`vec[2] = 0.5849` projective blow-up). `KNOWN_CARD_BOUNDS` in the repo was NOT modified.
2. **Aligned `docs/PLAN.md` & `docs/DECISIONS.md` with team Miro `customer sizing` flow and `ZimutailFrontend` UI:**
   - Prioritized **Flat Garment AI + Chatbot (`F1–F4`, `C1`)** in **NOW**; deferred **AI Body Scan (`L5` / `/video-measurements`)** to **NEXT**.
3. **Completed `F1` (Homography stability & plausibility validation):**
   - Added `apply_homography_with_w` in `core/homography.py` and projective `w`-ratio (`[0.80, 1.25]`) + vanishing-line flip checks in `core/mapping.py`.
   - Added table-driven `PLAUSIBLE_FLAT_CM` + `SPEC_PLAUSIBLE_OVERRIDES` warnings in `core/mapping.py` (catches `120.6 cm` t-shirt length while allowing dresses/kurtas/shorts).
4. **Fixed live demo bugs & verified `M1` (`docker compose up -d --build`):**
   - Added `restart: unless-stopped` to `db` in `docker-compose.yml` (fixes post-restart `"Measurement failed"` DB disconnect).
   - Replaced flood-fill `snapCardAt` with multi-channel edge-perimeter card snap in `clothmate-web/src/app/card-detector.service.ts` (handles two-tone cards; `IoU 0.63–0.96` across 8 photos in Python prototype).
   - Removed silent `autoScanCard` misfires on upload, added 4-sided red card outline in `measure.component.ts`, and improved error messages + missing-card guard.
   - Added browser-side `estimateGarmentBbox` (4-corner linear lighting-plane subtraction + clamped Otsu + central component) and wired it into `Auto-Detect Points`.
   - Added missing landmark entries for `womens_skirt`, `womens_blouse`, `mens_kurta`, `womens_kurti`, and `womens_dress` in `core/landmarks.py`, adjusted short-sleeve torso ratio (`0.27`), and replaced hardcoded `0.88` confidence in `api/main.py` with `0.78` (`bbox_prior`) vs `0.45` (`geometric_prior`).

## Verified test & live results
- **Standard Docker `pytest` (`clothmate-fastapi:latest`):** `57 passed, 1 skipped, 1 warning in 2.03s` (covers `tests/test_mapping.py` + `tests/test_landmarks.py` across all 14 specs).
- **OpenCV tests (`clothmate-garmentiq-trial:latest`):** `5 passed, 1 warning in 0.83s` (`tests/test_card_detect.py`).
- **Live 4-tier stack (`http://localhost:4200`):** `clothmate-web` (`ng build` `4.8s`), `clothmate-backend`, `clothmate-fastapi`, and `clothmate-db` (`healthy`) all running; `GET /` -> `200`, `GET /api/health` -> `{"sessions":4,"status":"ok"}`, `POST /api/predict-landmarks` -> `bbox_prior` (`0.78`), `POST /api/measure` -> saved session to PostgreSQL.
- **Note:** `ng test` (Vitest) and `mvn test` were not run separately outside `npm run build` and `mvn clean package -DskipTests`.

## Half-finished / open items
- **`F2` (`tools/card_detect_prototype.py`):** 4 non-t-shirt photos (`lines shirt`, `black pant`, `line jeans`, `black trouser`) still return no candidate in the Python prototype and have no verified key in `corrected_keys.json`; browser vs server photo-upload architecture still awaits team leader sign-off.
- **`F3` (`ZimutailFrontend` contract):** `api/main.py` `/v1/predict-landmarks` now returns real `0.78` / `0.45` confidence, but `POST /v1/measure` still needs `cm`/`inch`, `capture_method`, `model_version`, and `fallback_to_manual` (`< 0.65`) fields.
- **Still in `Found, not fixed` from earlier sessions:** secrets in `docker-compose.yml` / `application.properties`, no A4 dropdown, label overlap in `garment-guide.component.ts`, `StarletteDeprecationWarning` in `pytest`, `pip-freeze` leftovers in `requirements.txt`, `womens_dress.json` `"category": "top"`, `tools/test_dataset_auto_measure.py:238` (`str` vs `dict`), and `KNOWN_CARD_BOUNDS` in `tools/test_dataset_auto_measure.py` left untouched for the 3 t-shirt entries.

## NEXT STEP (one thing, concrete)
1. Finish **F3** in [PLAN.md](PLAN.md) (`cm`/`inch`, `capture_method`, `model_version`, `fallback_to_manual` in `api/schemas.py` and `api/main.py`) and then move to **F4** (customer body summary + seller size-chart matching) and **C1** (`POST /v1/chat`).

## How to resume (commands)
1. Check branch & status: `git status; git log --oneline -5`
2. Run standard Python tests in Docker: `docker run --rm -v "${PWD}:/app" -w /app clothmate-fastapi:latest sh -c "pip install -q --timeout 15 -r requirements-dev.txt && python -m pytest -q"`
3. Start/verify 4-tier live stack: `docker compose up -d && Invoke-RestMethod http://localhost:4200/api/health`
