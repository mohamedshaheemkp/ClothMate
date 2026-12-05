# HANDOFF — the baton between Claude and Antigravity
_Rewrite this ENTIRE file at the end of every session._

**Last session:** 2026-12-05 by Antigravity
**Last known good state:** 2026-12-05 (commit `378e6fe` on branch `cleanup` — Batch 4 committed, `52 passed` in Docker pytest, `clothmate-fastapi` image `322MB`, Batch 5 Step 1 evidence gathered)

## Repo state
- **Active branch:** `cleanup` (NOT merged, NOT pushed). `main` = `origin/main` = `8f50761`. Tag `pre-cleanup` = `18b9dd5`.
- **Cleanup rules still active:** Work ONLY on `cleanup`, never commit to `main`, never push, stage by explicit path only (no `git add -A`), never delete a test without explicit approval by exact test name.
- **Commits on `cleanup` so far:**
  - `378e6fe` — `chore(cleanup): batch 4 - split tool-only dependencies out of API requirements`
  - `00810ab` — `docs(cleanup): log batch 3b, 3d, 3e findings in DECISIONS and HANDOFF`
  - `1be0347` — `test(cleanup): batch 3c - merge unique assertions, remove overlapping test files`
  - `13060b0` — `chore(cleanup): batch 3a - remove unused Phase 0 geometry and units modules`
  - `783bbe2` — `docs: handoff 2026-12-03`
  - `efc89a5` — `chore(cleanup): batch 2 - move notes, request example and old plan into docs/`
  - `dd96392` — `chore(cleanup): batch 1 - remove stray notes, trim empty pom tags, stub web README`
  - `14d41e4` — `docs: record cleanup baseline (62 tests, 14 garments)`
  - `18b9dd5` — `fix(build): align Java 21 and Node 24 so docker compose builds`
- **Untracked files in repo root (leave alone until user decides):** `clothmate_visual_plan.html`, `leader_visual_overview.md`.
- **Current verified state:**
  - Python tests: `52 passed` (was `62`; `-7` geometry/units in Batch 3a, `-3` net overlapping tests after assertion merge in Batch 3c).
  - Garment specs: `14` (`6` men's, `8` women's).
  - FastAPI image (`clothmate-fastapi`): `322MB` disk / `75.9MB` content (was `887MB` / `222MB` content); `import cv2` fails with `ModuleNotFoundError`.
  - 4-tier Docker Compose stack (`docker compose up -d --build`): 4 ports (`4200` Angular/Nginx, `8080` Spring Boot, `8000` FastAPI, `5432` PostgreSQL).
- **Environment on this machine:**
  - **Docker Desktop:** Running. All checks run via Docker (`python:3.12-slim` for pytest; `docker compose up -d --build` for the 4-tier stack).
  - **Host PATH:** No local Python `venv/`, Java, Node, or Maven on PATH — do not run `npm install`, `pip install`, or `mvn` on the host.

## Cleanup baseline
- **Branch / tag:** `cleanup` at `18b9dd5` (`pre-cleanup` tag) — recorded 2026-12-03
- **Python pytest (Docker `python:3.12-slim`):** `62 passed, 1 warning in 1.14s`
- **Docker Compose stack (`docker compose up -d --build`):** 4 containers Up (`clothmate-backend`, `clothmate-fastapi`, `clothmate-web`, `clothmate-db`)
- **FastAPI health (`http://localhost:8000/health`):** `{"status":"ok","garments":14}`
- **Spring Boot health (`http://localhost:8080/api/health`):** `{"sessions":1,"status":"ok"}`

## Done across recent sessions
1. **Batches 1–4 complete (`14d41e4`..`378e6fe`):**
   - **Batch 1 (`dd96392`):** Removed stray root files (`prompt.md`, `flow.md`, `chat-understanding.txt`, `run guide.txt`), stubbed `clothmate-web/README.md`, trimmed empty placeholder XML tags in `backend-springboot/pom.xml`.
   - **Batch 2 (`efc89a5`):** Moved `"Measurement notes"` → `docs/measurement_notes.md`, `request.json` → `docs/examples/request.json`, `VISUAL_PLAN.md` → `docs/archive/VISUAL_PLAN.md` (with `> ARCHIVED` banner), updated live links in `docs/PLAN.md`.
   - **Batch 3 (`13060b0`, `1be0347`, `00810ab`):** Removed unused Phase 0 `core/geometry.py` & `core/units.py` (+7 tests → `55 passed`); merged 9 unique assertions into `test_api_basic.py`, `test_api_measure.py`, `test_mapping.py` (`64 passed`), then removed `test_api.py` & `test_homography_mapping.py` (`52 passed`); logged 3b/3d/3e in `docs/DECISIONS.md`.
   - **Batch 4 (`378e6fe`):** Split `pillow` and `opencv-python-headless` out of `requirements.txt` into `requirements-tools.txt`, removed `libgl1`/`libglib2.0-0` apt install from `Dockerfile.fastapi` (image `887MB` → `322MB`), updated `AGENTS.md` & `docs/run_demo.md` with `requirements-tools.txt` note, logged `pip freeze` leftovers in `docs/DECISIONS.md`.
2. **Batch 5 Step 1 (read-only evidence gathered, zero files edited yet):**
   - Ran `git grep` for stale counts/paths, audited `clothmate_visual_plan.html` & `leader_visual_overview.md`, and listed all outdated sentences in `docs/run_demo.md` and `docs/integration.md`.

## Half-finished (exact place I stopped)
- **Batch 5 (Docs refresh):** Step 1 read-only evidence is done; awaiting user `"approved"` to execute Step 2 (`docs/measurement_notes.md`, `docs/PLAN.md`, `docs/PROJECT_CONTEXT.md`, `docs/run_demo.md`, `docs/integration.md`, `docs/accuracy_report.md`, `docs/leader_update.md`, root `README.md`, `docs/LEARNING_LOG.md`, final `docs/HANDOFF.md`) in two commits (`batch 5a` and `batch 5b`).
- **After Batch 5:** User plans to merge `cleanup -> main` and push, then start branch `feature/auto-card`.

## Feature plan after cleanup (`feature/auto-card` — needs user approval before coding)
- **UX flow:** `Manual | Auto` toggle. Auto = (1) detect card, (2) user confirms/drags corners (gate), (3) find garment outline & place points, (4) user adjusts.
- **Phase 1:** Python + OpenCV card detector, scored on the 8 dataset photos (answer key = `KNOWN_CARD_BOUNDS` in `tools/test_dataset_auto_measure.py`).
- **Phase 2:** App wiring; browser (`OpenCV.js`) vs backend upload still undecided (needs team leader sign-off).
- **Phase 3:** Garment outline (GrabCut with user box first), landmarks from shape.
- **Small items:** Scale-sanity check, A4 reference dropdown.
- **Why auto currently fails:** `clothmate-web/src/app/card-detector.service.ts` uses colour similarity + axis-aligned bounding box (two-tone card gets half height, blue polo confuses it, camera tilt breaks it); `autoScanCard` probes 4 fixed spots. `core/landmarks.py` places pins at fixed image fractions and does not look at the garment.

## Found, not fixed (out of scope for repo cleanup)
- Hardcoded secrets in `docker-compose.yml` / `application.properties` (move to `.env` later)
- Hard-coded `confidence=0.88` constant in `api/main.py`
- No A4 reference dropdown
- No scale-sanity check (wrong polo calibration gave `162 cm` length)
- Label overlap in garment guide (`clothmate-web/src/app/garment-guide.component.ts`)
- Wrong demo session (`sessions=1`) saved in PostgreSQL DB
- `StarletteDeprecationWarning` (`httpx` with `starlette.testclient`) in `pytest`
- `pip-freeze` leftovers in `requirements.txt` (`iniconfig`, `pluggy`, `Pygments`, `opentelemetry-api`, `colorama`)
- Dress branches never run (`core/landmarks.py` & `garment-guide.component.ts`; `specs/womens_dress.json` has `"category": "top"`)
- `tools/test_dataset_auto_measure.py:238` passes `str` (`spec_id`) to `predict_landmarks`, which expects a spec `dict` (`AttributeError` on unknown images)
- Empty `app.routes.ts` / unused `provideRouter` / redundant `standalone: true` in `measure.component.ts` (kept on purpose: `ng test` cannot run on this machine and planned login phase needs router)
- `docs/accuracy_report.md` uses hand-placed landmarks and fixed card positions (measures geometry maths, not auto-detect)
- Docs say `"Validated on one garment"` (`docs/leader_update.md`) vs 8-garment report (`docs/accuracy_report.md`) — user must confirm whether garments `02–08` were really tape-measured
- Stale `*Status:*` line in `docs/measurement_notes.md:39` (to be fixed in Batch 5 Step 2)

## NEXT STEP (one thing, concrete)
1. Get user `"approved"` (and decision on the two untracked root files + whether garments `02–08` were tape-measured), then execute **Batch 5 Step 2** (`docs(cleanup): batch 5a` and `docs(cleanup): batch 5b`).
2. User merges `cleanup -> main`, pushes, and begins `feature/auto-card` (after approving the feature plan).

## Open questions
- Confirm **Batch 5 Step 2** approval to edit the docs, add root `README.md`, and finalize `docs/LEARNING_LOG.md` & `docs/HANDOFF.md`.
- Decide what to do with the two untracked files (`clothmate_visual_plan.html`, `leader_visual_overview.md`): delete, move to `docs/archive/`, or keep leaving untracked?
- Confirm whether garments `02–08` in `docs/accuracy_report.md` were physically tape-measured.

## New concepts learned
- Pending Batch 5 update to `docs/LEARNING_LOG.md`: `git branch` + tag as a safety net, dead-code evidence with `git grep`, merge-before-delete for overlapping tests, splitting runtime vs tool dependencies, and multi-stage/runtime Docker image size reduction (`887MB` → `322MB`).

## How to resume (commands)
1. Confirm branch and working tree: `git status; git log --oneline -5`
2. Run Python tests in Docker: `docker run --rm -v "${PWD}:/app" -w /app python:3.12-slim sh -c "pip install -q -r requirements.txt -r requirements-dev.txt && python -m pytest -q"`
3. Rebuild and verify stack: `docker compose up -d --build; docker ps`
4. Verify health endpoints: `http://localhost:8000/health` (`garments: 14`) and `http://localhost:8080/api/health` (`status: ok`)
