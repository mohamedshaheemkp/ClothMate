# HANDOFF — the baton between Claude and Antigravity
_Rewrite this ENTIRE file at the end of every session._

**Last session:** 2026-12-05 by Antigravity
**Last known good state:** 2026-12-05 (Repo cleanup Batches 1–5 complete on branch `cleanup`, `52 passed` in Docker pytest, `clothmate-fastapi` `322MB`, 4-tier Docker Compose stack healthy)

## Repo state
- **Active branch:** `cleanup` (NOT merged, NOT pushed). `main` = `origin/main` = `8f50761`. Tag `pre-cleanup` = `18b9dd5`.
- **Untracked files in repo root (left alone for user):** `clothmate_visual_plan.html`, `leader_visual_overview.md`.
- **Commits on `cleanup`:**
  - `docs(cleanup): batch 5b - root README and handoff` (this commit)
  - `997e066` — `docs(cleanup): batch 5a - fix counts, run guide, measurement notes, integration`
  - `bac31c9` — `docs: handoff 2026-12-05`
  - `378e6fe` — `chore(cleanup): batch 4 - split tool-only dependencies out of API requirements`
  - `00810ab` — `docs(cleanup): log batch 3b, 3d, 3e findings in DECISIONS and HANDOFF`
  - `1be0347` — `test(cleanup): batch 3c - merge unique assertions, remove overlapping test files`
  - `13060b0` — `chore(cleanup): batch 3a - remove unused Phase 0 geometry and units modules`
  - `783bbe2` — `docs: handoff 2026-12-03`
  - `efc89a5` — `chore(cleanup): batch 2 - move notes, request example and old plan into docs/`
  - `dd96392` — `chore(cleanup): batch 1 - remove stray notes, trim empty pom tags, stub web README`
  - `14d41e4` — `docs: record cleanup baseline (62 tests, 14 garments)`
  - `18b9dd5` — `fix(build): align Java 21 and Node 24 so docker compose builds`
- **Environment on this machine:**
  - **Docker Desktop:** Running (`docker compose up -d --build` for the 4-tier stack; `python:3.12-slim` for pytest).
  - **Host PATH:** No local Python `venv/`, Java, Node, or Maven on PATH — do not run `npm install`, `pip install`, or `mvn` on the host.

## Cleanup baseline vs. Final cleanup numbers
| Metric | Baseline (`18b9dd5`) | Final (`cleanup` Batch 5) | Notes |
|---|---|---|---|
| Python pytest (Docker) | `62 passed, 1 warning` | `52 passed, 1 warning` | `-7` unused Phase 0 `geometry`/`units`, `-3` net merged overlapping tests |
| Garment specs | `14` (`6` men's, `8` women's) | `14` (`6` men's, `8` women's) | Verified via `/health` (`garments: 14`) |
| `clothmate-fastapi` image | `887MB` (`222MB` content) | `322MB` (`75.9MB` content) | Removed `pillow`, `opencv-python-headless`, `libgl1`, `libglib2.0-0` |
| Stack containers | `4 / 4` Up (`db` healthy) | `4 / 4` Up (`db` healthy) | Ports `:4200`, `:8080`, `:8000`, `:5432` |

## Done across recent sessions
1. **Batch 1 (`dd96392`):** Deleted stray files (`prompt.md`, `flow.md`, `chat-understanding.txt`, `run guide.txt`), trimmed empty tags in `backend-springboot/pom.xml`, stubbed `clothmate-web/README.md`.
2. **Batch 2 (`efc89a5`):** Moved `docs/measurement_notes.md`, `docs/examples/request.json`, and `docs/archive/VISUAL_PLAN.md` (with `> ARCHIVED` banner); updated `docs/PLAN.md` live links.
3. **Batch 3 (`13060b0`, `1be0347`, `00810ab`):** Removed unused Phase 0 `core/geometry.py` & `core/units.py` (+7 tests); merged 9 unique assertions into `test_api_basic.py`, `test_api_measure.py`, and `test_mapping.py` before removing `test_api.py` & `test_homography_mapping.py`; logged 3b/3d/3e in `docs/DECISIONS.md`.
4. **Batch 4 (`378e6fe`):** Split tool-only deps (`pillow`, `opencv-python-headless`) into `requirements-tools.txt`, removed `libgl1`/`libglib2.0-0` from `Dockerfile.fastapi`, updated `AGENTS.md` & `docs/run_demo.md`.
5. **Batch 5 (`997e066`, `batch 5b`):** Refreshed `docs/measurement_notes.md`, `docs/PLAN.md`, `docs/PROJECT_CONTEXT.md`, `docs/run_demo.md`, `docs/integration.md`, `docs/accuracy_report.md` (scope note), `docs/leader_update.md` (scope note), `docs/LEARNING_LOG.md`, and created root `README.md`.

## Half-finished (exact place I stopped)
- **Repo cleanup is finished on branch `cleanup`.** Ready for user to merge `cleanup -> main`, push to `origin/main`, and start `feature/auto-card`.

## Feature plan after cleanup (`feature/auto-card` — needs user approval before coding)
- **UX flow:** `Manual | Auto` toggle. Auto = (1) detect card, (2) user confirms/drags corners (gate), (3) find garment outline & place points, (4) user adjusts.
- **Phase 1:** Python + OpenCV card detector, scored on the 8 dataset photos (answer key = `KNOWN_CARD_BOUNDS` in `tools/test_dataset_auto_measure.py`).
- **Phase 2:** App wiring; browser (`OpenCV.js`) vs backend upload still undecided (leader sign-off needed).
- **Phase 3:** Garment outline (GrabCut with user box first), landmarks from shape.
- **Small items:** Scale-sanity check, A4 reference dropdown.
- **Why auto currently fails:** `clothmate-web/src/app/card-detector.service.ts` uses colour similarity + axis-aligned bounding box (two-tone card gets half height, blue polo confuses it, tilt breaks it); `autoScanCard` probes 4 fixed spots. `core/landmarks.py` places pins at fixed image fractions and does not look at the garment.

## Found, not fixed (out of scope for repo cleanup)
- Secrets in `docker-compose.yml` and `application.properties` (move to `.env` later)
- `confidence=0.88` hard-coded constant in `api/main.py`
- No A4 reference dropdown
- No scale-sanity check (wrong polo calibration gave `162 cm` length)
- Label overlap in garment guide (`clothmate-web/src/app/garment-guide.component.ts`)
- Wrong demo session (`sessions=1`) saved in PostgreSQL DB
- `StarletteDeprecationWarning` (`httpx` with `starlette.testclient`) in `pytest`
- `pip-freeze` leftovers in `requirements.txt` (`iniconfig`, `pluggy`, `Pygments`, `opentelemetry-api`, `colorama`)
- Dress branches never run (`core/landmarks.py` & `garment-guide.component.ts`; `specs/womens_dress.json` has `"category": "top"`)
- `tools/test_dataset_auto_measure.py:238` passes `str` (`spec_id`) to `predict_landmarks`, which expects a spec `dict` (`AttributeError` on unknown images)
- Empty `app.routes.ts` / unused `provideRouter` / redundant `standalone: true` in `measure.component.ts` (kept intentionally: `ng test` cannot run locally and login phase needs router)
- `docs/accuracy_report.md` uses hand-placed landmarks and fixed card boxes (measures geometry maths, not auto-detect)

## Needs user decision
- **Accuracy docs contradiction:** `docs/leader_update.md` says `"Validated on one garment"` (`blue polo`), while `docs/accuracy_report.md` lists 8 garments (`GARMENT-01`..`GARMENT-08`). User must confirm whether garments `02–08` were really tape-measured before updating wording.
- **Untracked files in repo root:** Decide whether to keep, move, or delete `clothmate_visual_plan.html` and `leader_visual_overview.md`.
- **Next feature (`feature/auto-card`):** Approve the Phase 1–3 plan above before coding after merging `cleanup -> main`.

## New concepts learned
- Added to `docs/LEARNING_LOG.md`: `git branch` + `git tag` safety net, dead-code evidence with `git grep`, merge-before-delete for overlapping tests, dependency split (`requirements.txt` vs `requirements-tools.txt`), and Docker image size reduction (`887MB` → `322MB`).

## How to resume (commands)
1. Confirm branch and working tree: `git status; git log --oneline -5`
2. Run Python tests in Docker: `docker run --rm -v "${PWD}:/app" -w /app python:3.12-slim sh -c "pip install -q -r requirements.txt -r requirements-dev.txt && python -m pytest -q"`
3. Rebuild and verify stack: `docker compose up -d --build; docker ps`
4. Verify health endpoints: `http://localhost:8000/health` (`garments: 14`) and `http://localhost:8080/api/health` (`status: ok`)
