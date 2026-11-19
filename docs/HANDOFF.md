# HANDOFF — the baton between Claude and Antigravity
_Rewrite this ENTIRE file at the end of every session._

**Last session:** 2026-11-19 by Antigravity
**Last known good state:** 2026-11-19 (all results verified with terminal runs)

## Repo state
- Branch: main
- Last commit: fb106b8 ("fix: update request.json to current mens_tshirt hem points")
- Uncommitted changes staged/in-progress:
  - Spec cleanup: removed `specs/mens_pants.json` and `specs/womens_pants.json`. Updated `mens_trousers.json` and `womens_trousers.json` to canonical 14 specs.
  - Repaired `tools/measure_photo.py` with modern imports.
  - Added visual blueprint guide: `clothmate-web/src/app/garment-guide.component.ts`.
  - Added draggable pins with halo interaction in `clothmate-web/src/app/measure.component.ts`.
  - Added 1-Click Card Snapper with horizontal/vertical orientation detection in `clothmate-web/src/app/card-detector.service.ts`.
  - Added Landmark Prediction Pipeline: `core/landmarks.py`, `POST /v1/predict-landmarks` in FastAPI, proxy in Spring Boot, and `[ 🤖 Auto-Detect Points ]` in UI.
- Python tests: 62 passed (`python -m pytest`, venv active, in 0.78s)
- Angular tests: 2 passed (`npx ng test --no-watch` in `clothmate-web/`, in 2.68s)
- Angular build: `npm run build` completes with 0 errors (main bundle 312.87 kB)

## Done this session
- Deduplicated pants vs. trousers: removed `specs/mens_pants.json` and `specs/womens_pants.json` via `git rm`. Catalog unified to 14 canonical specs across specs, tests, and documentation.
- Repaired `tools/measure_photo.py`: resolved broken legacy imports (`check_card_corners`, `load_spec`) to modern `check_reference_corners`, `load_all_specs`, and `REFERENCE_OBJECTS`. Verified CLI `--help` runs cleanly.
- Updated `docs/leader_update.md`: softened overclaims to truthfully state $-2.2\text{ cm}$ shoulder error on blue polo and noted ongoing 10-garment benchmark.
- Implemented Phase A (Visual Blueprint Guide): created `garment-guide.component.ts` rendering animated blueprint diagrams for card calibration and garment categories (tops, bottoms, dresses).
- Implemented Phase B (Draggable Pins): added Euclidean distance hit-testing and dragging with golden halo highlight to `measure.component.ts`.
- Implemented Phase C (1-Click Card Snapper): created `card-detector.service.ts` using localized ROI edge/contrast analysis and automatic vertical/horizontal orientation alignment. Solved the vanishing line singularity / homography explosion bug.
- Implemented Phase D (Landmark Prediction Pipeline): created `core/landmarks.py`, schemas in `api/schemas.py`, endpoint `POST /v1/predict-landmarks` in FastAPI, backend proxy in Spring Boot `MeasureController.java`, unit tests in `tests/test_landmarks.py` (3 passed), and connected UI button.

## Half-finished (exact place I stopped)
- Ready to run automatic detection and measurement benchmark on real garment photos in `dataset/images/`.
- Ready to proceed to Option 1 Phase 2 (Prove Accuracy: 10+ garments benchmark table) and Phase 3 (Product Polish).

## NEXT STEP (one thing, concrete)
- Test automatic detection and print measurement results on images in `dataset/` (e.g. `dataset/images/Shirt/lines shirt.jpg` and others).
- Survey the dataset for 10+ garments to establish the accuracy benchmark table against physical tape measurements (Phase 2).

## How to resume (commands)
1. `docker compose up -d` (requires Docker Desktop running)
2. Python FastAPI: `CLOTHMATE_ENV=dev .\venv\Scripts\python -m uvicorn api.main:app --host 127.0.0.1 --port 8000`
3. Spring Boot: `cd backend-springboot; .\mvnw spring-boot:run`
4. Angular frontend: `cd clothmate-web; npm start`
5. Python tests: `.\venv\Scripts\python -m pytest`
6. Angular tests: `cd clothmate-web; npx ng test --no-watch`

## Open questions / blockers
- Real dataset images test: verify landmark bounding box detection and homography measurement accuracy on varied garments.
- Docker desktop service: user must launch Docker Desktop if database persistence or Spring Boot end-to-end integration is run.

## New concepts the user met (also add to LEARNING_LOG.md)
- Vanishing Line Singularity in Homography: if card orientation (landscape vs portrait) is transposed, the projective denominator $(h_{31}x + h_{32}y + h_{33}) \to 0$, causing computed distances to explode (e.g., $842\text{ cm}$). Automatic card aspect detection fixes this.
- Canvas ROI Flood/Contrast Search: fast client-side localization of high-contrast rectangular cards without heavy WASM dependencies.
- Normalized Landmark Prior Mapping: using category bounding boxes and normalized ratios to auto-seed initial garment landmark pins.
