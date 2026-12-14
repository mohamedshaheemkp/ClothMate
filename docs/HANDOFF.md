# HANDOFF — the baton between Claude and Antigravity
_Rewrite this ENTIRE file at the end of every session._

**Last session:** 2026-12-14 by Antigravity
**Last known good state:** 2026-12-14 (`F1` & `M1` complete @ `9fecd90`; `57 passed, 1 skipped, 1 warning in 1.53s` in standard Docker `pytest`; `5 passed, 1 warning in 0.82s` in OpenCV `tests/test_card_detect.py`; all 4 Docker Compose services Up at `http://localhost:4200`)

## Repo state
- **Active branch:** `feature/auto-card` (branched from `6c17534`, synced with `origin/feature/auto-card` before this handoff commit; `main` untouched at `6c17534`).
- **Environment on this machine:**
  - **Docker Desktop:** Must be running for Docker `pytest`, GarmentIQ trial, and 4-tier stack.
  - **Host PATH:** No local Python `venv/`, Java, Node, or Maven on PATH — use Docker containers for tests/builds.

## Done in this session (2026-12-14)
1. **Verified GarmentIQ trial Steps A, B, C (`..\clothmate-trials\garmentiq\run_step_ab.py`, `run_step_c.py`):**
   - **Step A (`/out/corrected_keys.json`):** Saved visually verified red-box corners (rounded to whole pixels) for all 4 `t-shirt/*.jpg` photos (`IMG_20261016_113247.jpg`, `IMG_20261016_113307.jpg`, `blue polo.jpg`, `white print.jpg`); left `KNOWN_CARD_BOUNDS` in the repo untouched.
   - **Step B (accuracy benchmark check):** Old `KNOWN_CARD_BOUNDS` reproduces `docs/accuracy_benchmark.csv` `app_cm` values (`True`). With `corrected_keys.json` 4-corner homography, raw `measure_garment` values shifted by `-2.2%` to `+80.0%` (`IMG_20261016_113307.jpg` length `67.0 -> 120.6 cm`, `blue polo.jpg` chest `53.6 -> 66.3 cm`, `hip_at_hem` `51.8 -> 69.3 cm`) — proving the old CSV numbers do not hold under tiny real-card perspective taper. (This directly motivated `F1`'s projective guard & plausibility warnings already merged at `0c02964`.)
   - **Step C (re-score against `/out/corrected_keys.json`):** `4/4` PASS (`IoU 0.993–0.996`, `err 0.31–0.42 px`) on verified t-shirts; **`4/8` overall** (`Shirt/lines shirt.jpg`, `pants/black pant.jpg`, `pants/line jeans.jpg`, `trousers/black trouser.jpg` still have no verified key and fail with `no valid card candidate found`).
2. **Confirmed current `feature/auto-card` (`9fecd90`) state & ran fresh checks:**
   - `F1` (homography `w`-ratio guard + `PLAUSIBLE_FLAT_CM` bounds in `core/homography.py` & `core/mapping.py`) and `M1` (4-tier Compose stack + edge-perimeter snap + `estimateGarmentBbox` + missing spec landmarks) are already in place and passing.
3. **Decision:** 2026-12-14: switched from learning mode to professional delivery mode.

## Verified test & live results (2026-12-14)
- **Standard Docker `pytest` (`clothmate-fastapi:latest`):** `57 passed, 1 skipped, 1 warning in 1.53s` (covers `tests/test_mapping.py` + `tests/test_landmarks.py` + API tests across all 14 specs).
- **OpenCV tests (`clothmate-garmentiq-trial:latest`):** `5 passed, 1 warning in 0.82s` (`tests/test_card_detect.py`).
- **4-tier Docker Compose status (`docker compose ps`):** `clothmate-web` (`4200`), `clothmate-backend` (`8080`), `clothmate-fastapi` (`8000`), and `clothmate-db` (`5432`, `healthy`) are all `Up`.
- **Note:** `ng test` (Vitest) and `mvn test` were not run in this session.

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
