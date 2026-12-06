"""Edge-based bank card detector prototype (Phase 1 evaluation).

Detects an ISO ID-1 bank card (8.56 x 5.40 cm, aspect ratio ~1.585) by outline
edges rather than colour so two-tone cards, tilted cards, and blue garments do
not split or confuse the detector.

Run against dataset/images/ inside Docker:
    python -m tools.card_detect_prototype
"""
from dataclasses import dataclass
import math
from pathlib import Path
from typing import Optional

import cv2
import numpy as np

from tools.test_dataset_auto_measure import KNOWN_CARD_BOUNDS

CARD_ASPECT = 8.56 / 5.40  # ~1.585
ASPECT_TOLERANCE = 0.28
MIN_AREA_FRACTION = 0.0012
MAX_AREA_FRACTION = 0.08
MIN_RECTANGULARITY = 0.80
CONFIDENCE_MANUAL_THRESHOLD = 0.50

PASS_IOU_THRESHOLD = 0.75
PASS_CORNER_ERR_THRESHOLD = 20.0


@dataclass
class CardDetection:
    corners: Optional[list[tuple[float, float]]]  # [TL, TR, BR, BL], long edge = top
    confidence: float
    reason: str
    candidates_checked: int = 0


def order_card_corners(pts: np.ndarray) -> list[tuple[float, float]]:
    """Order 4 points clockwise as [TL, TR, BR, BL] with the LONG edge on top."""
    pts_arr = np.asarray(pts, dtype=np.float64).reshape(4, 2)
    cx, cy = pts_arr.mean(axis=0)
    angles = np.arctan2(pts_arr[:, 1] - cy, pts_arr[:, 0] - cx)
    ring = pts_arr[np.argsort(angles)]  # clockwise in image coords (y-down)

    # Rotate ring so index 0 is top-left (smallest x + y)
    tl_idx = int(np.argmin(ring[:, 0] + ring[:, 1]))
    ring = np.roll(ring, -tl_idx, axis=0)

    # Ensure top edge (0 -> 1) is the LONG edge to match core/mapping.py
    top_len = math.hypot(ring[1][0] - ring[0][0], ring[1][1] - ring[0][1])
    left_len = math.hypot(ring[3][0] - ring[0][0], ring[3][1] - ring[0][1])
    if left_len > top_len:
        # Rotate clockwise or counter-clockwise so a long edge becomes top,
        # picking the orientation whose top-left has smaller y.
        cand_a = np.roll(ring, 1, axis=0)   # previous BL -> TL, TL -> TR
        cand_b = np.roll(ring, -1, axis=0)  # previous TR -> TL, BR -> TR
        ring = cand_a if (cand_a[0][1] + cand_a[1][1]) <= (cand_b[0][1] + cand_b[1][1]) else cand_b

    return [(float(p[0]), float(p[1])) for p in ring]


def _corner_angles_ok(ring: list[tuple[float, float]], min_deg: float = 62.0, max_deg: float = 118.0) -> tuple[bool, float]:
    """Return (all_within_bounds, angle_score_0_to_1)."""
    devs = []
    for i in range(4):
        p_prev = np.array(ring[(i - 1) % 4])
        p_curr = np.array(ring[i])
        p_next = np.array(ring[(i + 1) % 4])
        v1 = p_prev - p_curr
        v2 = p_next - p_curr
        n1 = float(np.linalg.norm(v1))
        n2 = float(np.linalg.norm(v2))
        if n1 < 1e-6 or n2 < 1e-6:
            return False, 0.0
        cos_a = float(np.clip(np.dot(v1, v2) / (n1 * n2), -1.0, 1.0))
        deg = math.degrees(math.acos(cos_a))
        if deg < min_deg or deg > max_deg:
            return False, 0.0
        devs.append(abs(deg - 90.0))
    mean_dev = sum(devs) / 4.0
    return True, max(0.0, 1.0 - mean_dev / 28.0)


def estimate_garment_mask(img_bgr: np.ndarray) -> np.ndarray:
    """Estimate large contiguous foreground garment region from border colour distance."""
    h, w = img_bgr.shape[:2]
    lab = cv2.cvtColor(cv2.GaussianBlur(img_bgr, (9, 9), 0), cv2.COLOR_BGR2LAB).astype(np.float32)

    border = max(8, int(min(h, w) * 0.04))
    border_pixels = np.concatenate([
        lab[:border, :, :].reshape(-1, 3),
        lab[-border:, :, :].reshape(-1, 3),
        lab[:, :border, :].reshape(-1, 3),
        lab[:, -border:, :].reshape(-1, 3),
    ], axis=0)
    bg_lab = np.median(border_pixels, axis=0)

    dist = np.linalg.norm(lab - bg_lab, axis=2)
    mask = (dist > 18.0).astype(np.uint8) * 255
    kernel = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (15, 15))
    mask = cv2.morphologyEx(mask, cv2.MORPH_CLOSE, kernel)

    num_labels, labels, stats, _ = cv2.connectedComponentsWithStats(mask, connectivity=8)
    garment_mask = np.zeros((h, w), dtype=np.uint8)
    img_area = float(h * w)
    for idx in range(1, num_labels):
        area = float(stats[idx, cv2.CC_STAT_AREA])
        # A garment occupies a large portion of the frame (> 6%), unlike a small card
        if 0.06 * img_area <= area <= 0.80 * img_area:
            garment_mask[labels == idx] = 255

    # Fill interior holes (e.g., bright prints or pockets inside the garment)
    contours, _ = cv2.findContours(garment_mask, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
    filled = np.zeros_like(garment_mask)
    cv2.drawContours(filled, contours, -1, 255, thickness=cv2.FILLED)
    return filled


def _build_edge_maps(work_bgr: np.ndarray) -> list[np.ndarray]:
    """Build multi-cue edge maps (grayscale + Lab chroma) without colour-class assumptions."""
    blurred = cv2.bilateralFilter(work_bgr, 7, 45, 45)
    gray = cv2.cvtColor(blurred, cv2.COLOR_BGR2GRAY)
    clahe = cv2.createCLAHE(clipLimit=2.0, tileGridSize=(8, 8)).apply(gray)

    lab = cv2.cvtColor(blurred, cv2.COLOR_BGR2LAB)
    l_ch, a_ch, b_ch = cv2.split(lab)

    k3 = cv2.getStructuringElement(cv2.MORPH_RECT, (3, 3))
    k5 = cv2.getStructuringElement(cv2.MORPH_RECT, (5, 5))

    edges_low = cv2.Canny(clahe, 25, 85)
    edges_mid = cv2.Canny(gray, 45, 135)
    edges_lab = cv2.max(
        cv2.Canny(l_ch, 35, 110),
        cv2.max(cv2.Canny(a_ch, 20, 70), cv2.Canny(b_ch, 20, 70)),
    )

    maps = [
        cv2.morphologyEx(edges_low, cv2.MORPH_CLOSE, k3),
        cv2.morphologyEx(edges_mid, cv2.MORPH_CLOSE, k3),
        cv2.morphologyEx(edges_lab, cv2.MORPH_CLOSE, k5),
    ]
    return maps


def _edge_support_ratio(edge_map: np.ndarray, ring: list[tuple[float, float]]) -> float:
    """Fraction of pixels along the 4 edges supported by nearby edge pixels."""
    dilated = cv2.dilate(edge_map, np.ones((5, 5), dtype=np.uint8), iterations=1)
    h, w = dilated.shape[:2]
    hits = 0
    total = 0
    for i in range(4):
        p1 = ring[i]
        p2 = ring[(i + 1) % 4]
        steps = max(10, int(math.hypot(p2[0] - p1[0], p2[1] - p1[1]) / 2))
        xs = np.linspace(p1[0], p2[0], steps)
        ys = np.linspace(p1[1], p2[1], steps)
        for x, y in zip(xs, ys):
            xi = int(round(x))
            yi = int(round(y))
            if 0 <= xi < w and 0 <= yi < h:
                total += 1
                if dilated[yi, xi] > 0:
                    hits += 1
    return hits / max(1, total)


def detect_card(img_bgr: np.ndarray) -> CardDetection:
    """Detect the 8.56 x 5.40 cm bank card in an image using outline edges and shape scoring."""
    if img_bgr is None or img_bgr.size == 0:
        return CardDetection(corners=None, confidence=0.0, reason="empty image")

    orig_h, orig_w = img_bgr.shape[:2]
    max_dim = max(orig_h, orig_w)
    scale = 1200.0 / max_dim if max_dim > 1200 else 1.0
    if scale < 1.0:
        work = cv2.resize(img_bgr, (int(round(orig_w * scale)), int(round(orig_h * scale))), interpolation=cv2.INTER_AREA)
    else:
        work = img_bgr

    wh, ww = work.shape[:2]
    work_area = float(wh * ww)
    garment_mask = estimate_garment_mask(work)
    edge_maps = _build_edge_maps(work)
    combined_edges = edge_maps[0]
    for em in edge_maps[1:]:
        combined_edges = cv2.max(combined_edges, em)

    candidates: list[tuple[float, list[tuple[float, float]], tuple[float, float]]] = []
    checked = 0

    for edge_map in edge_maps:
        contours, _ = cv2.findContours(edge_map, cv2.RETR_LIST, cv2.CHAIN_APPROX_SIMPLE)
        for cnt in contours:
            area = float(cv2.contourArea(cnt))
            if area < MIN_AREA_FRACTION * work_area or area > MAX_AREA_FRACTION * work_area:
                continue

            peri = cv2.arcLength(cnt, True)
            if peri < 40.0:
                continue

            rect = cv2.minAreaRect(cnt)
            rw, rh = rect[1]
            rect_area = float(rw * rh)
            if rect_area <= 0.0:
                continue
            rectangularity = area / rect_area
            if rectangularity < MIN_RECTANGULARITY:
                continue

            quad = None
            for eps in (0.02, 0.035, 0.05):
                approx = cv2.approxPolyDP(cnt, eps * peri, True)
                if len(approx) == 4 and cv2.isContourConvex(approx):
                    quad = approx.reshape(4, 2)
                    break

            # Real bank cards have rounded corners, which can produce 5-8 polygon vertices
            if quad is None and rectangularity >= 0.87:
                for eps in (0.02, 0.03):
                    approx = cv2.approxPolyDP(cnt, eps * peri, True)
                    if 5 <= len(approx) <= 8 and cv2.isContourConvex(approx):
                        quad = cv2.boxPoints(rect)
                        break

            if quad is None:
                continue

            checked += 1
            ring = order_card_corners(quad)
            top = math.hypot(ring[1][0] - ring[0][0], ring[1][1] - ring[0][1])
            bottom = math.hypot(ring[2][0] - ring[3][0], ring[2][1] - ring[3][1])
            left = math.hypot(ring[3][0] - ring[0][0], ring[3][1] - ring[0][1])
            right = math.hypot(ring[2][0] - ring[1][0], ring[2][1] - ring[1][1])

            if min(top, bottom, left, right) < 16.0:
                continue

            avg_w = (top + bottom) / 2.0
            avg_h = (left + right) / 2.0
            aspect = avg_w / max(1e-6, avg_h)
            if abs(aspect - CARD_ASPECT) > ASPECT_TOLERANCE:
                continue

            sym_w = min(top, bottom) / max(top, bottom)
            sym_h = min(left, right) / max(left, right)
            if sym_w < 0.78 or sym_h < 0.78:
                continue

            angles_ok, angle_score = _corner_angles_ok(ring)
            if not angles_ok:
                continue

            # Reject candidates lying inside the main garment silhouette
            cx = float(sum(p[0] for p in ring) / 4.0)
            cy = float(sum(p[1] for p in ring) / 4.0)
            cxi = int(np.clip(round(cx), 0, ww - 1))
            cyi = int(np.clip(round(cy), 0, wh - 1))
            if garment_mask[cyi, cxi] > 0:
                continue

            aspect_score = max(0.0, 1.0 - abs(aspect - CARD_ASPECT) / ASPECT_TOLERANCE)
            rect_score = min(1.0, rectangularity)
            edge_score = _edge_support_ratio(combined_edges, ring)

            # Combined shape + edge score in [0, 1]
            score = (0.35 * aspect_score) + (0.25 * rect_score) + (0.20 * angle_score) + (0.20 * edge_score)
            candidates.append((score, ring, (cx, cy)))

    if not candidates:
        return CardDetection(
            corners=None,
            confidence=0.0,
            reason="no valid card candidate found (click manually)",
            candidates_checked=checked,
        )

    candidates.sort(key=lambda item: item[0], reverse=True)
    best_score, best_ring, _ = candidates[0]
    scaled_corners = [(x / scale, y / scale) for (x, y) in best_ring]
    confidence = round(float(np.clip(best_score, 0.0, 1.0)), 3)
    reason = "ok" if confidence >= CONFIDENCE_MANUAL_THRESHOLD else "low confidence (click manually)"
    return CardDetection(
        corners=scaled_corners,
        confidence=confidence,
        reason=reason,
        candidates_checked=checked,
    )


def bounds_to_corners(bounds: tuple[float, float, float, float]) -> list[tuple[float, float]]:
    """Convert (x, y, w, h) ground-truth box to [TL, TR, BR, BL] corners."""
    x, y, w, h = bounds
    return [(x, y), (x + w, y), (x + w, y + h), (x, y + h)]


def compute_iou_and_corner_error(
    pred_corners: list[tuple[float, float]],
    gt_corners: list[tuple[float, float]],
) -> tuple[float, float]:
    """Return (polygon_iou, mean_corner_error_px)."""
    p = np.asarray(pred_corners, dtype=np.float32).reshape(4, 2)
    g = np.asarray(gt_corners, dtype=np.float32).reshape(4, 2)

    area_p = float(cv2.contourArea(p))
    area_g = float(cv2.contourArea(g))
    inter_area, _ = cv2.intersectConvexConvex(p, g)
    union_area = area_p + area_g - float(inter_area)
    iou = float(inter_area) / union_area if union_area > 1e-6 else 0.0

    # Card is symmetric up to a 180-degree rotation in a static overhead photo
    err_direct = float(np.mean(np.linalg.norm(p - g, axis=1)))
    err_flipped = float(np.mean(np.linalg.norm(np.roll(p, 2, axis=0) - g, axis=1)))
    return iou, min(err_direct, err_flipped)


def _draw_debug(
    img_bgr: np.ndarray,
    gt_corners: list[tuple[float, float]],
    det: CardDetection,
    iou: float,
    corner_err: float,
    passed: bool,
    out_path: Path,
) -> None:
    vis = img_bgr.copy()
    gt_poly = np.asarray(gt_corners, dtype=np.int32).reshape((-1, 1, 2))
    cv2.polylines(vis, [gt_poly], True, (0, 255, 0), 3)

    if det.corners is not None:
        color = (255, 220, 0) if passed else (0, 0, 255)
        pred_poly = np.asarray(det.corners, dtype=np.int32).reshape((-1, 1, 2))
        cv2.polylines(vis, [pred_poly], True, color, 3)
        for idx, (cx, cy) in enumerate(det.corners):
            cv2.circle(vis, (int(cx), int(cy)), 7, color, -1)
            cv2.putText(vis, str(idx + 1), (int(cx) + 8, int(cy) - 8), cv2.FONT_HERSHEY_SIMPLEX, 0.8, color, 2)

    label = f"conf={det.confidence:.2f} IoU={iou:.2f} err={corner_err:.1f}px ({'PASS' if passed else 'FAIL'})"
    cv2.putText(vis, label, (30, 55), cv2.FONT_HERSHEY_SIMPLEX, 1.1, (0, 255, 255), 3)
    out_path.parent.mkdir(parents=True, exist_ok=True)
    cv2.imwrite(str(out_path), vis)


def evaluate_dataset(dataset_dir: Path = Path("dataset/images"), debug_dir: Path = Path("dataset/debug")) -> int:
    """Run card detector across all dataset images and print per-photo metrics."""
    image_paths = sorted(dataset_dir.rglob("*.jpg"))
    if not image_paths:
        print("No images found in dataset/images/")
        return 1

    print("=" * 96)
    print(f"{'Photo':<32} {'Conf':>6} {'IoU':>7} {'Err(px)':>9} {'Status':<8} {'Notes'}")
    print("-" * 96)

    passes = 0
    for photo_path in image_paths:
        img = cv2.imread(str(photo_path))
        if img is None:
            print(f"{photo_path.name:<32} {'-':>6} {'-':>7} {'-':>9} {'FAIL':<8} unreadable image")
            continue

        gt_bounds = KNOWN_CARD_BOUNDS.get(photo_path.name)
        if gt_bounds is None:
            print(f"{photo_path.name:<32} {'-':>6} {'-':>7} {'-':>9} {'SKIP':<8} no ground truth")
            continue

        gt_corners = bounds_to_corners(gt_bounds)
        det = detect_card(img)
        if det.corners is not None:
            iou, err = compute_iou_and_corner_error(det.corners, gt_corners)
            passed = iou >= PASS_IOU_THRESHOLD and err <= PASS_CORNER_ERR_THRESHOLD
        else:
            iou, err, passed = 0.0, float("inf"), False

        if passed:
            passes += 1

        rel_name = f"{photo_path.parent.name}/{photo_path.name}"
        err_str = f"{err:9.1f}" if math.isfinite(err) else "      inf"
        status = "PASS" if passed else "FAIL"
        print(f"{rel_name:<32} {det.confidence:6.2f} {iou:7.3f} {err_str} {status:<8} {det.reason}")

        _draw_debug(img, gt_corners, det, iou, err, passed, debug_dir / f"{photo_path.stem}_card_debug.jpg")

    print("-" * 96)
    print(
        f"Summary: {passes}/{len(image_paths)} passed "
        f"(threshold: IoU >= {PASS_IOU_THRESHOLD:.2f} and Mean Corner Error <= {PASS_CORNER_ERR_THRESHOLD:.1f} px)"
    )
    print("=" * 96)
    return 0


if __name__ == "__main__":
    raise SystemExit(evaluate_dataset())
