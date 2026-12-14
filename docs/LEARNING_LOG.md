# Learning log — things I must be able to explain to the company
Format: concept — one-line plain explanation — where it is in the code

- Homography — maps a tilted photo plane to a flat real-world plane using 4 known points — core/homography.py
- Hartley normalization — rescales points before computing homography so the math is stable — core
- REST API — frontend asks backend using URLs + JSON — Spring controllers
- Ground Truth Validation — testing software measurements against a physical tape measure before training ML models — testing/accuracy
- Keypoint Detection — ML task predicting exact coordinates of landmark points (shoulders, collar, hem) — future CV pipeline
- TestBed — Angular testing utility that creates an isolated mock browser environment to instantiate components without a real browser — clothmate-web/src/app/app.spec.ts
- `toBeTruthy()` on `querySelector` results — a missing DOM element returns null, so the assertion fails; verifies element actually rendered — clothmate-web/src/app/app.spec.ts
- `git grep` before deleting — search tracked files for symbol/file references first before deleting code — shell
- `ng build` vs `ng test` — tests only compile what specs import; build compiles whole application with full production checks — clothmate-web
- `git rm` — removes files from filesystem and stages the deletion in one command — shell
- Hand-calculated expected values — using reference pixel density (e.g. 20 px/cm) to calculate exact expected outputs before testing the full stack — verification
- Dynamic SVG Blueprint — interactive vector diagram that syncs with measurement step state to visually show users exact landmark locations — clothmate-web/src/app/garment-guide.component.ts
- Homography Vanishing Line Singularity — when reference points are too small or clicked with perspective taper, the projective denominator approaches zero far from the target, causing measurements to explode — core/homography.py
- Canvas Hit-Testing & Drag-and-Drop — using Euclidean distance math on mouse events to detect clicks on existing pins and dynamically reposition landmarks — clothmate-web/src/app/measure.component.ts
- Orientation-Invariant Card Snapper — localized ROI contrast extraction that identifies card bounds and automatically maps the 8.56 cm long edge regardless of horizontal or vertical card placement — clothmate-web/src/app/card-detector.service.ts
- Geometric Landmark Priors — anatomical keypoint prediction pipeline estimating coordinates across garment categories, serving as an architectural bridge for future deep learning models — core/landmarks.py
- 2D Euclidean Chord vs. 3D Surface Arc — why a straight 2D vector across a garment collar measures 2.2 cm less than a flexible tailoring tape wrapped across the curved 3D back yoke — docs/accuracy_report.md
- Multi-Stage Docker Builds — compiling TypeScript and Java in heavyweight build containers (Node/Maven) and copying only compiled binaries to tiny production runtime containers (Nginx/JRE) to keep image sizes small and secure — Dockerfile.fastapi, backend-springboot/Dockerfile, clothmate-web/Dockerfile
- Nginx Reverse Proxy — routing frontend client calls to `/api/` directly to backend services within an internal Docker network, avoiding browser CORS blocks and hiding internal microservice topology — clothmate-web/nginx.conf, docker-compose.yml
- `git branch` + `git tag` safety net — isolating risky cleanups on a branch (`cleanup`) with a tag (`pre-cleanup`) so `main` stays untouched and any batch can be reverted cleanly — git
- Dead-code evidence with `git grep` — proving a module or dependency has zero callers across `api/`, `core/`, and `tests/` before deleting or moving it — shell
- Merge-before-delete for overlapping tests — auditing assertions one by one and copying unique checks into the kept test file before removing redundant test files — tests/
- Dependency split (`requirements.txt` vs `requirements-tools.txt`) — keeping CLI/OpenCV/Pillow libraries out of the API container so production stays minimal — requirements.txt, requirements-tools.txt
- Docker image size optimization — dropping unused Python packages and OS libs (`libgl1`, `libglib2.0-0`) shrank `clothmate-fastapi` from `887MB` (`222MB` content) to `322MB` (`75.9MB` content) — Dockerfile.fastapi
- Projective w-ratio & vanishing-line guard — checking the homogeneous divisor `w` at every garment point relative to the reference card so noisy corner clicks cannot silently stretch (`120.6 cm`) or flip measurements across the vanishing line — core/homography.py, core/mapping.py
- Table-driven garment plausibility bounds — storing expected flat min/max cm ranges per dimension (with per-spec overrides for dresses, kurtas, and shorts) so unusual values warn instead of silently saving — core/mapping.py
- Edge-perimeter card snap — scoring multi-channel border gradients around all 4 sides of a card box instead of single-color flood fill so two-tone cards (white top + dark blue bottom) snap cleanly without bleeding into floor tiles — clothmate-web/src/app/card-detector.service.ts
- Lighting-plane subtraction + Otsu segmentation — fitting a 3-parameter plane `(a + b*x + c*y)` to border pixels before thresholding so uneven floor shadows do not swallow the garment bounding box — clothmate-web/src/app/card-detector.service.ts
- Direct card-edge scale vs. homography — averaging `ref_w / ((top+bottom)/2)` and `ref_h / ((left+right)/2)` for near-overhead photos avoids amplifying 2–3 px card corner jitter across a large garment, falling back to homography only when tilted (`tilt > 1.15`) or inconsistent (`disagreement >= 0.10`) — core/mapping.py
- Honest measurement confidence & fallback gate — starting at `1.0` and deducting for card disagreement, tilt, low resolution, and large-garment risk, while capping untouched `suggested` pins at `0.5` so `confidence < 0.60` sets `fallback_to_manual: true` — core/mapping.py, api/schemas.py
- GrabCut foreground/background segmentation — iterative Gaussian Mixture Model segmentation seeded with known background pixels (photo borders + reference card) followed by keeping the largest connected component to isolate the garment silhouette — tools/segment_garment.py
- LAB L-channel down-weighting — converting BGR to CIELAB and scaling down brightness (`L *= 0.35`) while keeping chroma (`a`, `b`) stops floor shadows from matching coloured garments in GrabCut — tools/segment_garment.py

## Questions I should be able to answer
1. Why does the bank card give scale? What goes wrong if the card is tilted?
2. Why Spring between Angular and Python? Why not call Python directly?
3. Why is the API key checked? Where is it stored?
4. Why can accuracy be off by 2 cm (shoulder)? What are the error sources?
5. What is a Docker volume and why does the DB need one?
