# HANDOFF — the baton between Claude and Antigravity
_Rewrite this ENTIRE file at the end of every session._

**Last session:** 2026-12-03 by Antigravity
**Last known good state:** 2026-12-03 (commit `efc89a5` on branch `cleanup` — Batch 2 verified; Batch 3 investigated read-only with no code changes)

## Repo state
- **Active branch:** `cleanup` (at `efc89a5` before this handoff commit; `pre-cleanup` tag is at `18b9dd5`; `main` is untouched at `8f50761`).
- **Cleanup rules still active:** Work ONLY on `cleanup`, never commit to `main`, never push, stage by explicit path only (no `git add -A`), never delete a test without explicit approval by exact test name.
- **Recent commits on `cleanup`:**
  - `efc89a5` — `chore(cleanup): batch 2 - move notes, request example and old plan into docs/`
  - `dd96392` — `chore(cleanup): batch 1 - remove stray notes, trim empty pom tags, stub web README`
  - `14d41e4` — `docs: record cleanup baseline (62 tests, 14 garments)`
  - `18b9dd5` — `fix(build): align Java 21 and Node 24 so docker compose builds`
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
1. **Session 2026-12-03 (Repo Cleanup — Step 0, Batch 1, Batch 2, and Batch 3 Investigation):**
   - **Step 0 (`14d41e4`):** Recorded baseline (`62 passed, 1 warning in 1.14s`, 4 containers Up, both health endpoints OK) after user committed Java 21 / Node 24 build alignment (`18b9dd5`) and moved `pre-cleanup` tag there.
   - **Batch 1 (`dd96392`):** Removed stray root files (`prompt.md`, `flow.md`, `chat-understanding.txt`, `run guide.txt`) via `git rm`, replaced `clothmate-web/README.md` with a 5-line stub (no broken link), trimmed 15 lines of empty metadata tags in `backend-springboot/pom.xml` (`<java.version>21</java.version>` and dependencies untouched). Verified: `62 passed, 1 warning in 1.57s`, `docker compose up -d --build` (`BUILD SUCCESS`), 4 containers Up, both health URLs OK.
   - **Batch 2 (`efc89a5`):** Moved `"Measurement notes"` → `docs/measurement_notes.md`, `request.json` → `docs/examples/request.json`, and `VISUAL_PLAN.md` → `docs/archive/VISUAL_PLAN.md` (prepended blockquote `> ARCHIVED - outdated: says 58 tests and 16 specs; see docs/HANDOFF.md for current state.` + blank line) via `git mv`; updated the 2 live links in `docs/PLAN.md`; logged stale `*Status:*` line 39 of `docs/measurement_notes.md` in `docs/DECISIONS.md` for Batch 5. Verified: `62 passed, 1 warning in 1.13s`, `docker compose up -d --build`, 4 containers Up, both health URLs OK.
   - **Batch 3 (read-only investigation only — zero files modified):** Completed `git grep` checks and assertion-by-assertion comparison for 3a–3e.

## Half-finished (exact place I stopped)
- **Batch 3 (Dead Code & Tests):** Read-only evidence is gathered; awaiting user decisions before applying any edits/deletions:
  - **3a (`core/geometry.py`, `core/units.py`):** Confirmed via `git grep` that nothing in `api/`, `core/`, `tools/`, or Angular imports them — only `tests/test_geometry.py` (4 tests) and `tests/test_units.py` (3 tests) do.
  - **3b (Unused dress paths):** Confirmed `specs/womens_dress.json` has `"category": "top"`, so `core/landmarks.py` lines `50` & `87` (`elif category == "dress":`) and `clothmate-web/src/app/garment-guide.component.ts` lines `345-348`, `382`, `397` (`isDressCategory`, `dressLandmarks`) never execute. (Do NOT edit; log in `docs/DECISIONS.md` during Batch 3.)
  - **3c (Overlapping tests — assertion audit):**
    - `tests/test_api.py` (4 tests) vs `test_api_basic.py` + `test_api_measure.py` + `test_api_security.py` (15 tests): `test_api.py` has **4 assertions not in the split files**: `len(GET /v1/garments) >= 14`, `GET /v1/garments/mens_tshirt == 200`, `POST /v1/measure` missing top-level `card`/`points` → `422`, and negative `card.top_left.x = -5` → `422`.
    - `tests/test_homography_mapping.py` (8 tests) vs `test_mapping.py` + `test_compute_homography.py` (14 tests): `test_homography_mapping.py` has **5 distinct validation tests not in `test_mapping.py`**: `test_wrong_corner_order_is_rejected` (bow-tie `[0,2,1,3]`), `test_missing_required_point_is_rejected`, `test_unknown_point_is_rejected`, `test_two_points_on_top_of_each_other_are_rejected`, and `test_tiny_reference_is_rejected`. Only 3 tests overlap (`test_homography_recovers_known_mapping`, `test_tshirt_numbers_survive_tilt`, `test_every_spec_loads_and_names_are_consistent`).
  - **3d (`tools/test_dataset_auto_measure.py`):** Line `238` fallback calls `predict_landmarks(spec_id, w, h)` passing a `str` where `core/landmarks.py:11` expects `spec: dict` (report/log only; do not fix in Batch 3).
  - **3e (Angular):** `clothmate-web/src/app/app.routes.ts` (`routes = []`) and `app.config.ts` (`provideRouter(routes)`) have 0 active routes and no `<router-outlet>`; all other imports in `clothmate-web/src/app/*.ts` are used; `standalone: true` appears only in `clothmate-web/src/app/measure.component.ts:67`.
- **Batch 4 (Requirements split):** Not started (verify `cv2`/`PIL`/`tkinter` usage with `git grep` first, ask before editing `Dockerfile.fastapi`).
- **Batch 5 (Docs refresh):** Not started (align 14 specs & test count across docs, update `docs/measurement_notes.md` status line, add `docs/leader_update.md` benchmark note, create root `README.md`, finalize `docs/HANDOFF.md` & `docs/LEARNING_LOG.md`).

## Found, not fixed (out of scope for repo cleanup)
- Hardcoded secrets in `docker-compose.yml` / `application.properties` (move to `.env` later)
- Hard-coded `confidence=0.88` in `api/main.py`
- A4 reference dropdown, scale-sanity check, and label overlap in `garment-guide.component.ts`
- Auto-detect accuracy or any change to measurement math
- `tools/test_dataset_auto_measure.py:238` fallback `predict_landmarks(spec_id, w, h)` type bug
- Unused `dress` branches in `core/landmarks.py` and `garment-guide.component.ts` (`womens_dress.json` has `"category": "top"`)
- Stale `*Status:*` line in `docs/measurement_notes.md:39` (refresh in Batch 5)

## NEXT STEP (one thing, concrete)
1. Get user approval on the **Batch 3** decisions (**3a**, **3c**, **3e** below), log **3b** & **3d** in `docs/DECISIONS.md`, run the Docker `pytest` + `docker compose up -d --build` + health checks, and commit `chore(cleanup): batch 3 - ...` on `cleanup`.
2. Then proceed to **Batch 4** (evidence first) and **Batch 5**.

## Open questions
- **3a:** Keep `core/geometry.py`, `core/units.py`, `tests/test_geometry.py`, and `tests/test_units.py` as Phase 0 teaching examples, or delete them (-7 tests)?
- **3c:** Keep `tests/test_api.py` and `tests/test_homography_mapping.py` as-is, OR copy their missing distinct assertions into `test_api_basic.py`/`test_api_measure.py` and `test_mapping.py` first and then delete the overlapping tests with explicit per-test approval?
- **3e:** Remove `standalone: true` in `clothmate-web/src/app/measure.component.ts:67` (and/or unused router wiring), or leave Angular files unchanged?

## New concepts learned
- Pending Batch 5 update to `docs/LEARNING_LOG.md`: `git mv` rename tracking vs delete+add, assertion-by-assertion test audits before removing overlapping test files, and LF vs CRLF diff checks (`git diff --stat`) on Windows.

## How to resume (commands)
1. Confirm branch and clean working tree: `git status; git log --oneline -5`
2. Run Python tests in Docker: `docker run --rm -v "${PWD}:/app" -w /app python:3.12-slim sh -c "pip install -q -r requirements.txt -r requirements-dev.txt && python -m pytest -q"`
3. Rebuild and verify stack: `docker compose up -d --build; docker ps`
4. Verify health endpoints: `http://localhost:8000/health` (`garments: 14`) and `http://localhost:8080/api/health` (`status: ok`)
