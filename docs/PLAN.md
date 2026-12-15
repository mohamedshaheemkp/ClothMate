# ClothMate — Plan
_Update checkboxes at the end of every session._

## Done (as of 2026-11-19)
- [x] Phase 0: geometry core + tests (52 Python tests at cleanup merge; currently 68 passed, 1 skipped)
- [x] Python API: validation, scale, homography, API-key, size limit, safe errors
- [x] Photo-points -> garment/body measurement mapping
- [x] Spring Boot skeleton + DB health + /measure forwarding + save to PostgreSQL
- [x] docker compose for PostgreSQL + full 4-tier stack (db, fastapi, backend, web)
- [x] Angular measurement canvas working through Spring proxy (2 tests passing, clean build)
- [x] 14 canonical garment specs + ease defaults (deduplicated pants/trousers)
- [x] Homography hardening (Hartley normalization, convex check, orientation singularity fix)
- [x] Interactive UI upgrades: SVG Blueprint Guide, draggable pins with halo, 1-click card snap
- [x] AI landmark prediction pipeline (`core/landmarks.py`, `POST /v1/predict-landmarks`)
- [x] Phase 2: Accuracy report & ground-truth benchmark table (`docs/accuracy_report.md`, `docs/accuracy_benchmark.csv`)
- [x] Phase 2: Shoulder error resolution (chord vs. arc analysis documented)
- [x] Phase 3: Session history UI tab in Angular connected to `GET /api/sessions`
- [x] Phase 3: Full 4-tier Docker compose containerization (`Dockerfile.fastapi`, `backend-springboot/Dockerfile`, `clothmate-web/Dockerfile`, `docker-compose.yml`)
- [x] Phase 3: Tailor measurement notes (`docs/measurement_notes.md`, `specs/ease_defaults.json`)
- [x] Phase 3: Integration architecture guide (`docs/integration.md`)

## NOW (Next immediate focus — Flat Garment AI + Chatbot)
- [x] F1. Homography stability & plausibility validation (`core/mapping.py`, `core/homography.py`): investigate why slight 4-corner card perspective taper blew up Step B lengths (`120.6 cm`), and add per-dimension plausibility checks + warnings (matching Miro `Values Plausible?`)
- [ ] F2. Card auto-detection & key audit (`feature/auto-card`): visually audit/fix remaining 4 dataset photo keys and improve card detection on cream tiles (`4/8 -> 8/8`); confirm browser `OpenCV.js` vs server upload with leader
- [ ] F3. Real confidence & ZimutailFrontend-compatible API contract (`api/main.py`, `api/schemas.py`): replace hard-coded `confidence=0.88` with computed per-measurement & overall confidence, `cm`/`inch` support, `capture_method` + `model_version`, and low-confidence fallback flag (`< 0.65` -> manual)
- [ ] F4. Body-summary & seller size-chart matching (`specs/`, `core/`): map garment `estimated_body_cm` to `Length / Chest / Waist / Hips / Neck` + confidence `%` and match against seller size ranges with fit preference (`slim` / `regular` / `loose`)
- [ ] C1. Chatbot API design & grounded Q&A (`POST /v1/chat` in FastAPI + Spring proxy `/api/chat`): guide photo/card capture, explain low-confidence/plausibility warnings, and answer sizing/fit questions from `specs/` and saved sessions
- [x] M1. Production hardening & Team Leader Demo Run (verify end-to-end live with active PostgreSQL)
- [ ] M2. Final review of `docs/leader_update.md` before team presentation

## NEXT
- [ ] L1. Security pass: auth (login/roles: customer/tailor/staff), rate limiting, input fuzzing
- [ ] L2. CI/CD automation: GitHub Actions running pytest, mvn test-compile, and ng test
- [ ] L3. A4 sheet as second reference object
- [ ] L4. Deep-learning keypoint integration (e.g. DeepFashion2 weights into `core/landmarks.py`)
- [ ] L5. AI Body Scan (`Front & Side Views` / `/video-measurements` — deferred until after Flat Garment + Chatbot, reusing the F3 response schema)

## Deliverables for the team leader
- [x] Accuracy report (`docs/accuracy_report.md`) & CSV (`docs/accuracy_benchmark.csv`)
- [x] Tailor mapping doc (`docs/measurement_notes.md` & `specs/ease_defaults.json`)
- [x] Integration plan + architecture (`docs/integration.md`)
- [x] Working demo (Angular + Spring Boot + FastAPI + PostgreSQL)
- [x] Progress update note (`docs/leader_update.md`)
