# ClothMate

Measure garments from a single overhead photo. A bank card (`8.56 x 5.40 cm`) in the photo sets the scale, homography corrects camera tilt, and `14` garment specs (`6` men's, `8` women's) map flat dimensions to estimated body measurements.

## Architecture (4 tiers)

```text
Angular + Nginx (:4200)  -->  Spring Boot (:8080)  -->  Python FastAPI (:8000)
  (photo stays in browser)      (API gateway + DB)       (homography + specs)
                                        |
                                        v
                                PostgreSQL 16 (:5432)
```

- **Privacy rule:** Photos stay in the browser's HTML5 Canvas and are never uploaded. Only `(x, y)` click coordinates go to the backend.

## Run the stack (one command)

```powershell
Copy-Item .env.example .env   # once; fill in local values
docker compose up -d --build
```

| Service | Port / URL | Role |
|---|---|---|
| Angular + Nginx | http://localhost:4200 | Measurement canvas & Session History UI |
| Spring Boot | http://localhost:8080/api/health | Gateway & PostgreSQL persistence |
| Python FastAPI | http://localhost:8000/health | Homography math & `14` garment specs |
| PostgreSQL 16 | `localhost:5432` | Session & measurement storage |

## Run tests (Docker)

```powershell
docker run --rm -v "${PWD}:/app" -w /app python:3.12-slim sh -c "pip install -q -r requirements.txt -r requirements-dev.txt && python -m pytest -q"
```

Expected: `68 passed, 1 skipped` (the 1 skipped test is the OpenCV card-detector suite `tests/test_card_detect.py`, which runs in the OpenCV container). Local `tools/` scripts require `pip install -r requirements-tools.txt` and `tkinter`.

## Known limits
- Ease values (`specs/ease_defaults.json`) are drafts, not tailor-approved.
- No login or user roles yet (`DEMO_USER` is hardcoded).
- Normal-wear garments only (no innerwear or back-view/video scans).
- Scale is sensitive to card size and position (use A4 for large garments, once the dropdown exists).
- Auto-detect uses geometric bounding-box priors (`api/main.py` / `core/landmarks.py`), not a trained ML model.

## Docs
- [docs/run_demo.md](docs/run_demo.md) — demo steps and troubleshooting
- [docs/integration.md](docs/integration.md) — implemented APIs and security checklist
- [docs/HANDOFF.md](docs/HANDOFF.md) — current session state and next steps
