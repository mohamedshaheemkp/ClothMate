# Run the full demo (4 parts)

You only need **Docker Desktop**.

## 1. Start the full 4-tier stack
From the repo root:
```powershell
docker compose up -d --build
```
Check all 4 services:
- **Angular UI:** http://localhost:4200
- **Spring Boot health:** http://localhost:8080/api/health (`{"status":"ok",...}`)
- **FastAPI health:** http://localhost:8000/health (`{"status":"ok","garments":14}`)
- **PostgreSQL:** `localhost:5432` (internal DB `clothmate`)

Running `tools/` locally: `pip install -r requirements-tools.txt` (`measure_photo.py` also needs `tkinter`).

## 2. Demo flow
1. Open http://localhost:4200.
2. Choose a garment (`14` types: 6 men's, 8 women's) and load a photo (stays in browser).
3. Click the 4 card corners (top-left, top-right, bottom-right, bottom-left; the LONG edge is "top") or use 1-click card snap.
4. Click each garment point using the blueprint guide (or try Auto-Predict and adjust pins), then click Calculate.
5. Check results and open the **Session History** tab (stored via `/api/sessions` in PostgreSQL).

## 3. Photo tips for a good demo
Garment flat on a plain contrasting surface, card next to it (not on it), camera straight above, whole garment and card visible, high resolution.

## 4. If something fails
- **Docker build or startup fails:** Ensure Docker Desktop is running, then run `docker compose up -d --build --force-recreate` and `docker ps`.
- **UI cannot reach backend:** Check `clothmate-backend` is up and http://localhost:8080/api/health responds.
- **502 "not reachable" or "misconfigured":** `clothmate-fastapi` is down, or `CLOTHMATE_API_KEY` differs between Spring Boot and FastAPI.
- **Spring Boot cannot connect to DB:** Verify `clothmate-db` shows `(healthy)` in `docker ps`.
- **422 validation errors:** Messages explain the issue (wrong corner order, points too close, missing required points, etc.).
