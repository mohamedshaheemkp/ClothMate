# HANDOFF — the baton between Claude and Antigravity
_Rewrite this ENTIRE file at the end of every session._

**Last session:** 2026-12-05 by Antigravity
**Last known good state:** 2026-12-05 (commit `1be0347` on branch `cleanup` — Batch 3a & 3c committed, `52 passed` in Docker pytest)

## Repo state
- **Active branch:** `cleanup` (at `1be0347` before logging commit; `pre-cleanup` tag is at `18b9dd5`; `main` is untouched at `8f50761`).
- **Cleanup rules still active:** Work ONLY on `cleanup`, never commit to `main`, never push, stage by explicit path only (no `git add -A`), never delete a test without explicit approval by exact test name.
- **Recent commits on `cleanup`:**
  - `1be0347` — `test(cleanup): batch 3c - merge unique assertions, remove overlapping test files`
  - `13060b0` — `chore(cleanup): batch 3a - remove unused Phase 0 geometry and units modules`
  - `783bbe2` — `docs: handoff 2026-12-03`
  - `efc89a5` — `chore(cleanup): batch 2 - move notes, request example and old plan into docs/`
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
- **Batch 3 (Done — 2026-12-05):**
  - **3a (`13060b0`):** Deleted `core/geometry.py`, `core/units.py`, `tests/test_geometry.py`, `tests/test_units.py` (-7 tests -> `55 passed`); updated `docs/LEARNING_LOG.md` reference to `core/homography.py`.
  - **3c (`1be0347`):** Merged 9 unique assertions into `tests/test_api_basic.py` (+2), `tests/test_api_measure.py` (+2), and `tests/test_mapping.py` (+5) (`64 passed`), then removed `tests/test_api.py` (-4) and `tests/test_homography_mapping.py` (-8) -> `52 passed` (`62 - 7 + 9 - 12 = 52`).
  - **3b, 3d, 3e:** Logged only (no code changes) in `docs/DECISIONS.md` and `Found, not fixed` below.
- **Batch 4 (Requirements split):** Next up (verify `cv2`/`PIL`/`tkinter` usage with `git grep` first, ask before editing `Dockerfile.fastapi`).
- **Batch 5 (Docs refresh):** Not started (align 14 specs & 52 test count across docs, update `docs/measurement_notes.md` status line, add `docs/leader_update.md` benchmark note, create root `README.md`, finalize `docs/HANDOFF.md` & `docs/LEARNING_LOG.md`).

## Found, not fixed (out of scope for repo cleanup)
- Hardcoded secrets in `docker-compose.yml` / `application.properties` (move to `.env` later)
- Hard-coded `confidence=0.88` in `api/main.py`
- A4 reference dropdown, scale-sanity check, and label overlap in `garment-guide.component.ts`
- Auto-detect accuracy or any change to measurement math
- **3b:** `dress` branches in `core/landmarks.py` and `clothmate-web/src/app/garment-guide.component.ts` never run because `specs/womens_dress.json` has `"category": "top"`.
- **3d:** `tools/test_dataset_auto_measure.py:238` passes a `str` (`spec_id`) to `predict_landmarks`, which expects a spec `dict` (`AttributeError` for any image not in the hardcoded list).
- **3e:** `clothmate-web/src/app/app.routes.ts` is empty and `provideRouter` is unused; `standalone: true` in `measure.component.ts` is redundant. Kept on purpose: `ng test` cannot run on this machine, and the planned login phase needs the router.
- Stale `*Status:*` line in `docs/measurement_notes.md:39` (refresh in Batch 5)

## NEXT STEP (one thing, concrete)
1. Start **Batch 4 (Requirements split)** after user approval: verify `cv2`/`PIL`/`tkinter` usage with `git grep`, propose split `requirements.txt` + `requirements-tools.txt`, and check `Dockerfile.fastapi`.
2. Then finish **Batch 5 (Docs refresh)**.

## Open questions
- None blocking Batch 4; waiting for user `"approved"` to begin Batch 4 evidence check.

## New concepts learned
- Pending Batch 5 update to `docs/LEARNING_LOG.md`: `git mv` rename tracking vs delete+add, assertion-by-assertion test audits before removing overlapping test files, and LF vs CRLF diff checks (`git diff --stat`) on Windows.

## How to resume (commands)
1. Confirm branch and clean working tree: `git status; git log --oneline -5`
2. Run Python tests in Docker: `docker run --rm -v "${PWD}:/app" -w /app python:3.12-slim sh -c "pip install -q -r requirements.txt -r requirements-dev.txt && python -m pytest -q"`
3. Rebuild and verify stack: `docker compose up -d --build; docker ps`
4. Verify health endpoints: `http://localhost:8000/health` (`garments: 14`) and `http://localhost:8080/api/health` (`status: ok`)
