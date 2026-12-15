# Integration Guide

## What is implemented (current 4-tier Docker Compose stack)

Run everything with `docker compose up -d --build`:

```
Angular + Nginx (:4200)  -->  Spring Boot (:8080)  -->  FastAPI (:8000)
  - photo stays in browser      - RestClient proxy        - stateless math
  - sends (x, y) JSON only      - JdbcTemplate store      - 14 garment specs + specs/size_charts.json
                                - DEMO_USER (no login)    - scale/homography + core/sizing.py
                                        |
                                        v
                                PostgreSQL 16 (:5432)
```

Implemented endpoints:
- **Spring Boot (`:8080`):** `GET /api/health`, `GET /api/garments`, `GET /api/garments/{id}`, `POST /api/measure`, `POST /api/predict-landmarks`, `GET /api/sessions` (proxied from Angular via Nginx `/api/`).
- **FastAPI (`:8000`):** `GET /health`, `GET /v1/garments`, `GET /v1/garments/{id}`, `POST /v1/measure`, `POST /v1/predict-landmarks`.
- **Implementation notes:** Spring Boot uses `RestClient` + `JdbcTemplate` (`MeasurementStore`) with `DEMO_USER` (no login/RBAC yet). The Angular UI shows measurement results inline alongside a Session History tab (not a modal popup).

Why this shape:
- Streamlit is not used: Angular renders the interactive canvas; FastAPI handles only measurement maths.
- Photos never leave the browser: no upload risk or storage of private images (important for innerwear later).
- Only Spring Boot writes to PostgreSQL (one writer, parameterised JDBC).

## API contract (FastAPI `:8000`)

- `GET /health` -> `{"status": "ok", "garments": 14}`
- `GET /v1/garments` -> list of `14` garment types (`6` men's, `8` women's).
- `GET /v1/garments/{id}` -> ordered `points` (name + instruction + required flag).
- `POST /v1/predict-landmarks` -> geometric prior point suggestions for a `garment_id` and image size.
- `POST /v1/measure`:
```json
{
  "garment_id": "mens_tshirt",
  "fit": "regular",
  "reference": "card",
  "user_role": "customer",
  "card":   {"top_left": {"x":100,"y":100}, "top_right": {"x":400,"y":100},
             "bottom_right": {"x":400,"y":289}, "bottom_left": {"x":100,"y":289}},
  "points": {"shoulder_left": {"x":500,"y":300}, "...": {"x":0,"y":0}}
}
```
Coordinates are in ORIGINAL photo pixels (not the shrunk canvas size).
The card's "top" edge is its LONG edge. Errors come back as HTTP 422 with a readable message.
Response: `measurements[]` (`flat_cm`, `garment_circumference_cm`, `ease_cm`, `estimated_body_cm`), `size` (`basis`, `basis_body_cm`, `basis_inches`, `letter`, `number`, `status`, `alt_letter`, `alt_number`, `chart_status`), `confidence`, `fallback_to_manual`, `points_source`, `method`, `warnings[]`.
- **Note on `specs/size_charts.json`:** Size chart values are **drafts** (typical Indian ready-to-wear body sizes in inches), like `specs/ease_defaults.json`. Neither has been signed off by a tailor or seller, and the Miro flow expects the seller's own size chart.

## Frontend click screen (original design sketch, not the implemented code)

> **Note:** Below is the original React integration sketch kept as reference; the implemented frontend is Angular (`clothmate-web/src/app/measure.component.ts`).

```jsx
// Convert a click on the shrunk canvas into ORIGINAL photo pixels
function toImagePixels(evt, canvas, img) {
  const r = canvas.getBoundingClientRect();
  return {
    x: (evt.clientX - r.left) * (img.naturalWidth  / r.width),
    y: (evt.clientY - r.top)  * (img.naturalHeight / r.height),
  };
}
// Flow: step 0-3 = card corners (TL, TR, BR, BL), then one click per garment point
// in the order returned by GET /v1/garments/{id}; "Skip" for points with required:false.
// Then: fetch('/api/measure', {method:'POST', headers:{'Content-Type':'application/json'},
//        body: JSON.stringify({garment_id, fit, reference, card, points})})
```
Call your website backend (same origin), never FastAPI directly from the browser, so `CLOTHMATE_API_KEY` never reaches the browser.

## Spring Boot proxy (original design sketch, not the implemented code)

> **Note:** Below is the original WebFlux/JPA design sketch kept as reference; the implemented backend in `backend-springboot/` uses blocking `RestClient`, `JdbcTemplate`, and `DEMO_USER` (no Spring Security `Authentication` yet).

```java
@RestController @RequestMapping("/api")
class MeasureController {
  private final WebClient client; // baseUrl = measurement service, header X-API-Key from env/secret store
  MeasureController(WebClient.Builder b, @Value("${clothmate.url}") String url,
                    @Value("${clothmate.key}") String key) {
    this.client = b.baseUrl(url).defaultHeader("X-API-Key", key).build();
  }
  @PostMapping("/measure")
  Mono<String> measure(@RequestBody String body, Authentication auth) {
    return client.post().uri("/v1/measure").contentType(MediaType.APPLICATION_JSON)
        .bodyValue(body).retrieve().bodyToMono(String.class)
        .doOnNext(json -> repository.saveSession(auth.getName(), json)); // PostgreSQL via JPA
  }
}
```

## Security checklist (what is in the code vs. what you still must do)

In the code now: strict input validation (types, ranges, NaN/inf rejected, unknown fields rejected), garment ids restricted to `[a-z0-9_]`, 100 KB body limit, API-key check with constant-time compare, CORS closed unless configured, no internal errors leaked, security headers, no photos handled, Docker Compose multi-container packaging (`clothmate-fastapi` 322MB).

Still to do before production: HTTPS only, rate limiting at the gateway, real login (JWT/roles) instead of `DEMO_USER`, secrets moved out of `docker-compose.yml` / `application.properties` into `.env` or a secret vault, proxy-level body limit (the header check alone can be bypassed with chunked requests), CI running `pytest` + build checks, dependency scanning, data-retention and privacy policy, ease values signed off by a tailor.
