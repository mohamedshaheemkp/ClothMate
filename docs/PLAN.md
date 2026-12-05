# ClothMate — Plan
_Update checkboxes at the end of every session._

## Done (as of 2026-11-19)
- [x] Phase 0: geometry core + tests (52 Python tests passing after cleanup test merge)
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

## NOW (Next immediate focus)
- [ ] M1. Production hardening & Team Leader Demo Run (verify end-to-end live with active PostgreSQL)
- [ ] M2. Final review of `docs/leader_update.md` before team presentation

## NEXT
- [ ] L1. Security pass: auth (login/roles: customer/tailor/staff), rate limiting, input fuzzing
- [ ] L2. CI/CD automation: GitHub Actions running pytest, mvn test-compile, and ng test
- [ ] L3. A4 sheet as second reference object
- [ ] L4. Deep-learning keypoint integration (e.g. DeepFashion2 weights into `core/landmarks.py`)
- [ ] L5. Live video body scan (future phase)

## Deliverables for the team leader
- [x] Accuracy report (`docs/accuracy_report.md`) & CSV (`docs/accuracy_benchmark.csv`)
- [x] Tailor mapping doc (`docs/measurement_notes.md` & `specs/ease_defaults.json`)
- [x] Integration plan + architecture (`docs/integration.md`)
- [x] Working demo (Angular + Spring Boot + FastAPI + PostgreSQL)
- [x] Progress update note (`docs/leader_update.md`)
