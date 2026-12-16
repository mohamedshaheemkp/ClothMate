# ClothMate Accuracy Report & Ground-Truth Benchmark

**Author:** ClothMate Engineering Team  
**Evaluation Target:** Team Leader & Technical Review Board  
**Status:** Draft Benchmark (6 hand-measured garments, date not recorded)  
**Date:** 2026-12-15  

---

## 1. Executive Summary

ClothMate measures garments from a single overhead 2D photograph using a standard bank card ($8.56\text{ cm} \times 5.40\text{ cm}$) as the scale reference (`method = "scale"` for near-overhead photos, `"homography"` when tilted). This report compares physical notebook tape measurements across **6 garments** against regenerated `measure_garment` outputs.

> **Methodology & Caveats (Important):**
> - **Ground truth source:** Raw notebook measurements for 6 garments (`GARMENT-01` through `GARMENT-06`, measurement date not recorded) saved in [ground_truth_notebook.csv](ground_truth_notebook.csv). `GARMENT-07` and `GARMENT-08` (grey tees) have **no physical tape data** and are excluded from ground-truth scoring.
> - **Hard-coded landmarks:** App values below are regenerated from `measure_garment` (`core/mapping.py`) using the hard-coded pixel landmarks in `tools/test_dataset_auto_measure.py`, **not** fresh independent clicks in the Angular UI.
> - **Card-box sensitivity:** Neither `KNOWN_CARD_BOUNDS` nor `corrected_keys.json` is independently verified across all photos. At card widths of ~180–210 px, a few pixels of card-box error shifts outputs by ~5% (e.g., Blue Polo length error moves from `+0.3 cm` to `+3.7 cm`; White Print improves by `+5.5%` under `corrected_keys` yet remains 5–7% short).
> - **Excluded pending definition:** The 3 tee/shirt `waist` rows (`GARMENT-01` 52.0, `GARMENT-02` 55.0, `GARMENT-06` 54.5 — waist vs. bottom hem) and `GARMENT-05` `inseam` (`17.0` crotch-to-bottom vs app `8.2`) are marked `pending definition` and excluded from statistics.

### Summary Statistics (21 scored rows, `KNOWN_CARD_BOUNDS` baseline)
- **Mean Absolute Error (MAE):** **`2.87 cm`** (`2.23 cm` across 18 rows excluding `GARMENT-06` White Print)
- **Median Absolute Error:** **`1.70 cm`**
- **Max Absolute Error:** **`8.6 cm`** (`Lines Shirt` `sleeve_length`)
- **Pattern:** Chest and waist widths are generally within `~1.5 cm`; vertical/diagonal dimensions (`inseam`, `rise`, `sleeve_length`) and `White Print` scale drive most of the error.

---

## 2. Reference Card Calibration & Resolution Sensitivity

1. **Two-Tone Card Handling:** Dataset photos use a two-tone white-top / dark-blue-bottom bank card ($8.56\text{ cm} \times 5.40\text{ cm}$). Extracting the full outer card boundary is required; isolating only the dark-blue half doubles the `cm/px` scale.
2. **Near-Overhead Scale Stability:** Small card-corner taper on a ~190 px card caused projective homography blow-ups (`+80%` on far hems); near-overhead photos now use `scale_from_card` (`method = "scale"`).
3. **Why A4 Helps:** Because the bank card is small relative to full garments, a 5–10 px card-box shift changes every garment output by several percent. Moving to an A4 sheet reference reduces sensitivity.

---

## 3. Ground Truth Benchmark Table (Notebook Tape vs. App)

All `App (cm)` values are regenerated directly from `measure_garment` (`KNOWN_CARD_BOUNDS` baseline). `Error = App - Tape`.

| Garment ID | Garment | Dimension | Tape (cm) | App (cm) | Error (cm) | Error (%) | `corrected_keys` (cm) | Status |
| :--- | :--- | :--- | :---: | :---: | :---: | :---: | :---: | :--- |
| **GARMENT-01** | Blue Polo (`mens_tshirt`) | `shoulder` | 47.0 | 45.3 | -1.7 | -3.6% | 47.4 | scored |
| **GARMENT-01** | Blue Polo (`mens_tshirt`) | `chest` | 53.0 | 53.1 | +0.1 | +0.2% | 55.6 | scored |
| **GARMENT-01** | Blue Polo (`mens_tshirt`) | `waist` | 52.0 | 51.8 | -0.2 | -0.4% | 54.2 | pending definition |
| **GARMENT-01** | Blue Polo (`mens_tshirt`) | `length` | 72.0 | 72.3 | +0.3 | +0.4% | 75.7 | scored |
| **GARMENT-02** | Lines Shirt (`mens_shirt`) | `shoulder` | 47.0 | 45.5 | -1.5 | -3.2% | — | scored |
| **GARMENT-02** | Lines Shirt (`mens_shirt`) | `chest` | 53.0 | 54.2 | +1.2 | +2.3% | — | scored |
| **GARMENT-02** | Lines Shirt (`mens_shirt`) | `waist` | 55.0 | 51.1 | -3.9 | -7.1% | — | pending definition |
| **GARMENT-02** | Lines Shirt (`mens_shirt`) | `length` | 74.0 | 75.2 | +1.2 | +1.6% | — | scored |
| **GARMENT-02** | Lines Shirt (`mens_shirt`) | `sleeve_length` | 61.0 | 52.4 | -8.6 | -14.1% | — | scored |
| **GARMENT-03** | Black Pant (`mens_trousers`) | `waist` | 47.0 | 47.1 | +0.1 | +0.2% | — | scored |
| **GARMENT-03** | Black Pant (`mens_trousers`) | `rise` | 30.0 | 28.4 | -1.6 | -5.3% | — | scored |
| **GARMENT-03** | Black Pant (`mens_trousers`) | `hip` | 52.0 | 49.0 | -3.0 | -5.8% | — | scored |
| **GARMENT-03** | Black Pant (`mens_trousers`) | `inseam` | 79.0 | 73.3 | -5.7 | -7.2% | — | scored |
| **GARMENT-04** | Line Jeans (`mens_trousers`) | `waist` | 46.0 | 44.6 | -1.4 | -3.0% | — | scored |
| **GARMENT-04** | Line Jeans (`mens_trousers`) | `rise` | 32.0 | 27.0 | -5.0 | -15.6% | — | scored |
| **GARMENT-04** | Line Jeans (`mens_trousers`) | `hip` | 52.0 | 48.6 | -3.4 | -6.5% | — | scored |
| **GARMENT-04** | Line Jeans (`mens_trousers`) | `inseam` | 76.0 | 75.3 | -0.7 | -0.9% | — | scored |
| **GARMENT-05** | Black Trouser / Shorts (`mens_shorts`) | `waist` | 36.0 | 34.8 | -1.2 | -3.3% | — | scored |
| **GARMENT-05** | Black Trouser / Shorts (`mens_shorts`) | `rise` | 38.0 | 36.2 | -1.8 | -4.7% | — | scored |
| **GARMENT-05** | Black Trouser / Shorts (`mens_shorts`) | `inseam` | 17.0 | 8.2 | -8.8 | -51.8% | — | pending definition |
| **GARMENT-05** | Black Trouser / Shorts (`mens_shorts`) | `bottom_opening` | 34.0 | 32.3 | -1.7 | -5.0% | — | scored |
| **GARMENT-06** | White Print Tee (`mens_tshirt`) | `shoulder` | 55.0 | 48.4 | -6.6 | -12.0% | 51.1 | scored |
| **GARMENT-06** | White Print Tee (`mens_tshirt`) | `chest` | 54.5 | 49.2 | -5.3 | -9.7% | 51.9 | scored |
| **GARMENT-06** | White Print Tee (`mens_tshirt`) | `waist` | 54.5 | 49.2 | -5.3 | -9.7% | 51.9 | pending definition |
| **GARMENT-06** | White Print Tee (`mens_tshirt`) | `length` | 74.0 | 65.9 | -8.1 | -10.9% | 69.5 | scored |
| **GARMENT-07** | Grey Tee 113247 (`mens_tshirt`) | `chest`, `length` | — | — | — | — | — | no tape data |
| **GARMENT-08** | Grey Raglan 113307 (`mens_tshirt`) | `chest`, `length` | — | — | — | — | — | no tape data |

---

## 4. Open Diagnostic Findings

1. **`White Print Tee` systematic `-11%` offset:** Shoulder (`-12.0%`), chest (`-9.7%`), and length (`-10.9%`) all under-read proportionally under `KNOWN_CARD_BOUNDS`. Switching to `corrected_keys` improves them by `+5.5%` (`51.1`, `51.9`, `69.5 cm`), indicating card-box calibration error rather than random clicking.
2. **Pin placement & definition gaps:** `Lines Shirt` sleeve (`-8.6 cm`), `Black Pant` inseam (`-5.7 cm`), `Line Jeans` rise (`-5.0 cm`), and `Black Trouser` crotch-to-bottom (`17.0` vs `8.2 cm`) need fresh UI landmark placement and consistent point definitions (`sleeve_end`, `crotch`, `rise`, and tee `waist` vs `hem`).
3. **Shoulder chord vs. curved tape arc:** On flat photos, a straight 2D chord across the front collar under-reads a curved tailoring tape wrapped across the back yoke (`-1.5` to `-1.7 cm` on `Blue Polo` and `Lines Shirt`).
