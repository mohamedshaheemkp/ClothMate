# Project Update: ClothMate (Tasks 1, 2 & 3)

**Date:** December 2026  
**Status:** In Progress — Hand-measured on 6 garments (date not recorded); fresh UI pin re-validation in progress  
**Branch:** `feature/auto-card` (merging to `main` via PR)

> **Benchmark Scope Note:** Raw physical tape measurements are recorded for **6 garments** (`GARMENT-01` through `GARMENT-06`, date not recorded) in [ground_truth_notebook.csv](ground_truth_notebook.csv). `GARMENT-07` and `GARMENT-08` (grey tees) have no tape readings. App values in [accuracy_report.md](accuracy_report.md) come from `measure_garment` with hard-coded landmarks (`tools/test_dataset_auto_measure.py`) and unverified `KNOWN_CARD_BOUNDS` card boxes, not fresh independent UI clicks.

---

## 1. Executive Summary

Three assigned tasks are in active development and verified with working software:

1. **Task 1 (Accuracy & Multi-Garment Testing):**
   - Hand-measured ground truth collected across **6 garments** (polo, lines shirt, white print tee, black pant, line jeans, black shorts/trouser; date not recorded).
   - Across 21 scored dimensions (`KNOWN_CARD_BOUNDS` baseline): **MAE = `2.87 cm`**, **median = `1.70 cm`**, **max = `8.6 cm`**. Chest and waist widths are generally within `~1.5 cm`, while vertical/diagonal dimensions (`inseam`, `rise`, `sleeve_length`) and `White Print Tee` card scale (`~11%` low) highlight pin-definition and card-resolution sensitivity.
   - Replaced fragile tiny-card homography on near-overhead photos with `scale_from_card` (`method = "scale"`), keeping homography + projective guard for tilted cards.
   - Fresh independent UI re-measurement (and A4 reference support) is the next validation step.

2. **Task 2 (14 Garment Types, Tailor Mapping & Size Recommendation):**
   - Created **14 complete garment specifications** in JSON covering men's and women's clothing, plus draft ready-to-wear size charts (`specs/size_charts.json`, `core/sizing.py`).
   - Reverse-engineered tailoring body measurements from flat garment dimensions using a configurable **Ease Table** (`specs/ease_defaults.json`):
     $$\text{Estimated Body Dimension} = (\text{Flat Measurement} \times 2) - \text{Ease Allowance}$$
   - Added confidence scoring (`fallback_to_manual < 0.60`), `points_source` gating (`Confirm points`), and body-to-size recommendation (`S/M/L` and `34/36/38`).

3. **Task 3 (Enterprise 4-Tier Architecture):**
   - Running 4-tier Docker Compose stack (`68 passed, 1 skipped` in `pytest`):
     $$\text{Angular Canvas UI} \xrightarrow{\text{Nginx Proxy}} \text{Spring Boot Gateway (8080)} \xrightarrow{\text{X-API-Key}} \text{FastAPI Engine (8000)} \longrightarrow \text{PostgreSQL 16 (5432)}$$
   - **Zero-Trust Photo Privacy:** Garment photographs are loaded directly into local browser memory via HTML5 Canvas and are **never uploaded** to the servers. Only $(x, y)$ coordinate numbers are transmitted.

---

## 2. Accuracy Benchmark Summary (6 Hand-Measured Garments)

See [accuracy_report.md](accuracy_report.md) and [accuracy_benchmark.csv](accuracy_benchmark.csv) for all 21 scored rows (and the 4 rows excluded as `pending definition`).

| Garment | Spec | Key Width Result (App vs Tape) | Key Length / Vertical Result (App vs Tape) | Main Observation |
| :--- | :--- | :--- | :--- | :--- |
| **GARMENT-01** Blue Polo | `mens_tshirt` | Chest `53.1` vs `53.0` (`+0.1 cm`) | Length `72.3` vs `72.0` (`+0.3 cm`) | `corrected_keys` shifts +4.7% (`55.6` / `75.7 cm`) |
| **GARMENT-02** Lines Shirt | `mens_shirt` | Chest `54.2` vs `53.0` (`+1.2 cm`) | Length `75.2` vs `74.0` (`+1.2 cm`), Sleeve `52.4` vs `61.0` (`-8.6 cm`) | `sleeve_end` pin placement gap |
| **GARMENT-03** Black Pant | `mens_trousers` | Waist `47.1` vs `47.0` (`+0.1 cm`), Hip `49.0` vs `52.0` (`-3.0 cm`) | Rise `28.4` vs `30.0` (`-1.6 cm`), Inseam `73.3` vs `79.0` (`-5.7 cm`) | Pin placement / crotch definition |
| **GARMENT-04** Line Jeans | `mens_trousers` | Waist `44.6` vs `46.0` (`-1.4 cm`), Hip `48.6` vs `52.0` (`-3.4 cm`) | Rise `27.0` vs `32.0` (`-5.0 cm`), Inseam `75.3` vs `76.0` (`-0.7 cm`) | Rise pin placement |
| **GARMENT-05** Black Trouser (Shorts) | `mens_shorts` | Waist `34.8` vs `36.0` (`-1.2 cm`), Bottom `32.3` vs `34.0` (`-1.7 cm`) | Rise `36.2` vs `38.0` (`-1.8 cm`) | `17.0` inseam excluded (`pending definition`) |
| **GARMENT-06** White Print Tee | `mens_tshirt` | Chest `49.2` vs `54.5` (`-5.3 cm`) | Length `65.9` vs `74.0` (`-8.1 cm`) | Card box scale (~11% low; `51.9` / `69.5` with `corrected_keys`) |

---

## 3. Garment Catalog & Sizing Profiles (Task 2)

| Gender | Garment Type | Spec File | Ease Profile | Key Measurements |
| :--- | :--- | :--- | :--- | :--- |
| **Men** | T-Shirt / Polo | `mens_tshirt.json` | `knit_top` | Chest, Length, Shoulder |
| **Men** | Formal / Casual Shirt | `mens_shirt.json` | `woven_shirt` | Chest, Waist, Length, Shoulder, Sleeve |
| **Men** | Traditional Kurta | `mens_kurta.json` | `kurta` | Chest, Waist, Hip, Length, Shoulder |
| **Men** | Jacket / Blazer | `mens_jacket.json` | `jacket` | Chest, Waist, Length, Shoulder, Sleeve |
| **Men** | Trousers / Jeans | `mens_trousers.json` | `trousers` | Waist, Hip, Thigh, Inseam, Outseam |
| **Men** | Shorts | `mens_shorts.json` | `trousers` | Waist, Hip, Inseam, Outseam |
| **Women** | Top / Tee | `womens_top.json` | `womens_top` | Bust, Waist, Length, Shoulder |
| **Women** | Kurti / Kameez | `womens_kurti.json` | `womens_kurti` | Bust, Waist, Hip, Length, Shoulder, Slit |
| **Women** | Saree Blouse | `womens_blouse.json` | `blouse` | Bust, Underbust/Waist, Length, Shoulder |
| **Women** | One-Piece Dress | `womens_dress.json` | `womens_dress` | Bust, Waist, Hip, Total Length |
| **Women** | Skirt | `womens_skirt.json` | `skirt` | Waist, Hip, Total Length |
| **Women** | Trousers / Salwar / Palazzo | `womens_trousers.json` | `trousers` | Waist, Hip, Thigh, Total Length |
| **Women** | Leggings / Churidar | `womens_leggings.json` | `leggings` | Waist, Hip, Thigh, Length *(Negative Ease)* |
| **Women** | Shorts | `womens_shorts.json` | `trousers` | Waist, Hip, Outseam |

---

## 4. Responses to Team Leader Questions

1. **Which backend writes to PostgreSQL, and which frontend?**
   - **Answer:** **Spring Boot** handles all database writes and session storage in PostgreSQL using parameterised JDBC. The frontend is **Angular** using a standalone Canvas component. FastAPI remains a pure, stateless mathematical service.
2. **Who approves the ease and size chart values?**
   - **Answer:** Draft ease values (`specs/ease_defaults.json`) and draft size charts (`specs/size_charts.json`) are centralized in `specs/` and ready for final sign-off by our master tailor or seller/sizing lead.
3. **Garments/photos for testing, and how to handle innerwear photos?**
   - **Answer:** Solved at the architectural level. Because the Angular canvas processes images locally in the browser and sends only numeric pixel coordinates, **no customer photos (including sensitive innerwear) are ever uploaded, transmitted, or stored on company servers**.
4. **Accuracy target:**
   - **Answer:** Across 6 hand-measured garments (21 scored rows using `KNOWN_CARD_BOUNDS` and hardcoded landmarks), width accuracy is typically within `~1.5 cm` and overall draft **MAE is `2.87 cm`** (`1.70 cm` median). Re-validating with fresh UI clicks and an A4 reference is planned to close vertical pin and card-scale gaps.
5. **OK to replace Streamlit with this API + frontend component?**
   - **Answer:** Yes. The Angular + Spring Boot solution is faster, modular, supports standard session persistence, and is enterprise-ready.
6. **Length convention:**
   - **Answer:** We standardized on the **neck-shoulder point (high-point shoulder)** straight down to the hem, as this point is consistently visible on 2D flat garments.
