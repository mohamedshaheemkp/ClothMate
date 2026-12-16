# HANDOFF — the baton between Claude and Antigravity
_Rewrite this ENTIRE file at the end of every session._

**Last session:** 2026-12-14 by Antigravity
**Last known good state:** 2026-12-15 (`feature/auto-card`; `68 passed, 1 skipped, 1 warning in 1.30s` in Docker `pytest`; `5 passed in 0.65s` in OpenCV `tests/test_card_detect.py`; 4-tier Docker Compose stack at `http://localhost:4200`)

## Repo state
- **Active branch:** `feature/auto-card` (`main` untouched at `6c17534`, `cleanup` merged into `main`).
- **Environment on this machine:**
  - **Docker Desktop:** Must be running for Docker `pytest`, GarmentIQ trial, and 4-tier stack.
  - **Host PATH:** No local Python `venv/`, Java, Node, or Maven on PATH — use Docker containers for tests/builds.

## Done in this session (2026-12-14)
1. **Scale-based measurement method (`core/mapping.py`, `api/main.py`):**
   - Added `scale_from_card` and switched near-overhead photos (`tilt <= 1.15` and `disagreement < 0.10`) to `method = "scale"`, keeping homography + `F1` guard for tilted/inconsistent cards. Removed hard-coded `result["method"] = "homography"` in `api/main.py`.
   - Step B (`run_step_ab.py` with `corrected_keys.json`): eliminated the `+80%` blow-up (`IMG_20261016_113307.jpg` length `120.6 -> 75.3 cm`); all 4 verified t-shirts run `scale` (`tilt` `1.007–1.041`, `disagreement` `0.000–0.035`), landing `~1.2–7.8 cm` above CSV `tape_cm` due to smaller verified card pixel sizes vs `KNOWN_CARD_BOUNDS` and approximate hardcoded landmarks.
2. **F3 API contract & honest confidence (`core/mapping.py`, `api/schemas.py`, `api/main.py`):**
   - Added `unit` (`"cm"`), `capture_method` (`"photo_garment_flat"`), `points_source` (`"user_confirmed" | "suggested"`), `model_version` (`"clothmate-0.2"`), `confidence`, and `fallback_to_manual` (`confidence < 0.60`).
   - Confidence starts at `1.0` and subtracts `-0.2` (`disagreement > 5%`), `-0.1` (`tilt > 1.15`), `-0.15` (`cm_per_px > 0.08`), `-0.15` (`extent > 70 cm` with card); caps at `0.5` when `points_source == "suggested"`.
3. **Angular UI updates (`clothmate-web/src/app/measure.component.ts`):**
   - Renamed `Auto-Detect Points` to `Suggest Points` with `"Drag pins to adjust"` hint, added explicit `Confirm points` button so `points_source` stays `"suggested"` until confirmed, added `cm`/`inch` toggle (`cm / 2.54`), and displayed confidence + fallback warning.
   - Rebuilt `fastapi` and `web` containers and verified live `POST http://localhost:4200/api/measure` -> PostgreSQL session saved, `method: "scale"`, `confidence: 0.85`.
4. **GrabCut segmentation prototype (`tools/segment_garment.py`):**
   - Float32 LAB `L *= 0.35` down-weighting + border/card `GC_BGD` + largest component.
   - 4-tee `KNOWN_CARD_BOUNDS` coverage: `IMG_20261016_113247.jpg` `31.1%` (clean), `IMG_20261016_113307.jpg` `48.3%` (shadow leak), `blue polo.jpg` `45.0%` (shadow leak with `KNOWN_CARD_BOUNDS`; `34.6%` clean with `corrected_keys`), `white print.jpg` `38.0%` (minor black-letter edge notches).
5. **Switched to professional delivery mode (`45c3ff1`):** Updated `AGENTS.md`, `GEMINI.md`, `.agent/workflows/end-session.md`, `docs/CLAUDE_STARTER.md`, `docs/DECISIONS.md`; kept `docs/LEARNING_LOG.md` as archive.

## Verified test & live results (2026-12-14)
- **Standard Docker `pytest` (`clothmate-fastapi:latest`):** `68 passed, 1 skipped, 1 warning in 1.30s` (up from `52 passed` on `main` `6c17534`: `+7` in `tests/test_mapping.py` for `F1`/scale/confidence, `+7` in `tests/test_sizing.py`, `+1` in `tests/test_api_measure.py`, `+1` in `tests/test_landmarks.py`; the `1 skipped` is `tests/test_card_detect.py` via `pytest.importorskip("cv2")` since OpenCV is excluded from the API container).
- **OpenCV tests (`clothmate-garmentiq-trial:latest`):** `5 passed in 0.65s` (`tests/test_card_detect.py`).
- **4-tier Docker Compose status:** `clothmate-web` (`4200`), `clothmate-backend` (`8080`), `clothmate-fastapi` (`8000`), and `clothmate-db` (`5432`, `healthy`) are `Up`.

## Half-finished / open items
- **Accuracy docs aligned (pending 4 convention clarifications):** Saved raw notebook tape readings for 6 garments (date not recorded; `GARMENT-07/08` have no tape data) in `docs/ground_truth_notebook.csv`, regenerated `docs/accuracy_benchmark.csv` (`21` scored rows: MAE `2.87 cm`, median `1.70 cm`, max `8.6 cm`), and aligned `docs/accuracy_report.md` and `docs/leader_update.md`. Still pending user answers: tee/shirt `waist` vs hem, trouser `inseam` (`17.0` vs `8.2`), `rise` definition, and length/shoulder/inseam conventions.
- **GrabCut fallback/hybrid (`tools/segment_garment.py`):** `IMG_20261016_113307.jpg` and `white print.jpg` show where colour-weighted GrabCut leaks or notches dark ink; user-drawn box hint or full-brightness hybrid when chroma variance is low is the next fallback.
- **`F2` (`tools/card_detect_prototype.py`):** 4 non-t-shirt photos (`lines shirt`, `black pant`, `line jeans`, `black trouser`) have no verified key in `corrected_keys.json`; browser vs server upload awaits team leader sign-off.
- **`F3` remainder:** Per-measurement confidence (if needed beyond overall confidence). Next roadmap items: **`F4`** (body summary + seller size-chart matching) and **`C1`** (`POST /v1/chat`).

## NEXT STEP (one thing, concrete)
1. Decide GrabCut next step on the 4 t-shirts (user-box hint fallback vs chroma-variance hybrid), or move to **`F4`** / **`C1`** in [PLAN.md](PLAN.md) after confirming the `leader_update.md` vs `accuracy_report.md` tape-measurement question.

## How to resume (commands)
1. Check branch & status: `git status; git log --oneline -5`
2. Run standard Python tests in Docker: `docker run --rm -v "${PWD}:/app" -w /app clothmate-fastapi:latest sh -c "pip install -q --timeout 15 -r requirements-dev.txt && python -m pytest -q"`
3. Start/verify 4-tier live stack: `docker compose up -d && Invoke-RestMethod http://localhost:4200/api/health`
