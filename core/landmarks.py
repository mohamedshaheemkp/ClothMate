"""Garment landmark prediction pipeline.

Provides anatomical landmark estimation based on garment category and bounding geometry.
Can be plugged directly into deep-learning keypoint detectors (e.g. DeepFashion2 / YOLO-pose)
without changing API or frontend contracts.
"""
from typing import Optional


def predict_landmarks(
    spec: dict,
    image_width: float,
    image_height: float,
    card_corners: Optional[list[tuple[float, float]]] = None,
    garment_bbox: Optional[dict[str, float]] = None,
) -> dict[str, tuple[float, float]]:
    """Predict landmark coordinates (x, y) for a garment spec in image pixel coordinates.

    Returns:
        dict mapping landmark name -> (x, y) in original photo pixels.
    """
    category = spec.get("category", "top").lower()
    points_spec = {p["name"]: p for p in spec["points"]}

    # 1. Determine garment bounding geometry
    if garment_bbox:
        x_min = garment_bbox["x_min"]
        y_min = garment_bbox["y_min"]
        x_max = garment_bbox["x_max"]
        y_max = garment_bbox["y_max"]
    else:
        # Default flat-garment placement heuristics
        # Garments typically occupy 65-80% of frame centered in overhead photos
        center_x_ratio = 0.50
        if card_corners and len(card_corners) == 4:
            card_cx = sum(p[0] for p in card_corners) / 4.0
            # If card is clearly to the left, slightly bias center rightward
            if card_cx < image_width * 0.35:
                center_x_ratio = 0.54
            elif card_cx > image_width * 0.65:
                center_x_ratio = 0.46

        if category == "bottom":
            # Trousers / pants: narrower width profile
            span_w = image_width * 0.42
            x_min = (image_width * center_x_ratio) - (span_w / 2.0)
            x_max = (image_width * center_x_ratio) + (span_w / 2.0)
            y_min = image_height * 0.10
            y_max = image_height * 0.92
        elif category == "dress":
            span_w = image_width * 0.55
            x_min = (image_width * center_x_ratio) - (span_w / 2.0)
            x_max = (image_width * center_x_ratio) + (span_w / 2.0)
            y_min = image_height * 0.08
            y_max = image_height * 0.92
        else:
            # Tops (shirts, t-shirts, kurtas, jackets) with sleeves extended
            span_w = image_width * 0.72
            x_min = (image_width * center_x_ratio) - (span_w / 2.0)
            x_max = (image_width * center_x_ratio) + (span_w / 2.0)
            y_min = image_height * 0.12
            y_max = image_height * 0.88

    w = max(10.0, x_max - x_min)
    h = max(10.0, y_max - y_min)
    cx = (x_min + x_max) / 2.0

    landmarks: dict[str, tuple[float, float]] = {}

    # 2. Geometric landmark mapping per category
    if category == "bottom":
        # Pants / Trousers / Shorts
        ratios = {
            "waist_left": (cx - 0.22 * w, y_min + 0.02 * h),
            "waistband_center": (cx, y_min + 0.01 * h),
            "waist_right": (cx + 0.22 * w, y_min + 0.02 * h),
            "crotch": (cx, y_min + 0.32 * h),
            "hip_left": (cx - 0.24 * w, y_min + 0.28 * h),
            "hip_right": (cx + 0.24 * w, y_min + 0.28 * h),
            "thigh_outer": (cx - 0.24 * w, y_min + 0.40 * h),
            "thigh_inner": (cx - 0.05 * w, y_min + 0.40 * h),
            "knee_outer": (cx - 0.22 * w, y_min + 0.65 * h),
            "knee_inner": (cx - 0.06 * w, y_min + 0.65 * h),
            "hem_outer": (cx - 0.20 * w, y_min + 0.98 * h),
            "hem_inner": (cx - 0.07 * w, y_min + 0.98 * h),
            "hem_left": (cx - 0.30 * w, y_min + 0.98 * h),
            "hem_center": (cx, y_min + 0.99 * h),
            "hem_right": (cx + 0.30 * w, y_min + 0.98 * h),
        }
    elif category == "dress":
        ratios = {
            "neck_shoulder": (cx - 0.08 * w, y_min + 0.02 * h),
            "shoulder_left": (cx - 0.22 * w, y_min + 0.06 * h),
            "shoulder_right": (cx + 0.22 * w, y_min + 0.06 * h),
            "bust_left": (cx - 0.18 * w, y_min + 0.22 * h),
            "bust_right": (cx + 0.18 * w, y_min + 0.22 * h),
            "waist_left": (cx - 0.16 * w, y_min + 0.40 * h),
            "waist_right": (cx + 0.16 * w, y_min + 0.40 * h),
            "hem_left": (cx - 0.35 * w, y_min + 0.98 * h),
            "hem_center": (cx, y_min + 0.99 * h),
            "hem_right": (cx + 0.35 * w, y_min + 0.98 * h),
        }
    else:
        # Tops: short-sleeve tees/tops span less horizontal width than long-sleeve shirts/kurtas
        short_sleeve_ids = {"mens_tshirt", "womens_top", "womens_blouse"}
        torso_half_w = (0.27 if spec.get("id") in short_sleeve_ids else 0.20) * w
        ratios = {
            "neck_shoulder": (cx - 0.06 * w, y_min + 0.03 * h),
            "shoulder_left": (cx - torso_half_w * 1.15, y_min + 0.07 * h),
            "shoulder_right": (cx + torso_half_w * 1.15, y_min + 0.07 * h),
            "chest_left": (cx - torso_half_w * 1.05, y_min + 0.28 * h),
            "chest_right": (cx + torso_half_w * 1.05, y_min + 0.28 * h),
            "waist_left": (cx - torso_half_w * 0.95, y_min + 0.55 * h),
            "waist_right": (cx + torso_half_w * 0.95, y_min + 0.55 * h),
            "hip_left": (cx - torso_half_w * 1.05, y_min + 0.72 * h),
            "hip_right": (cx + torso_half_w * 1.05, y_min + 0.72 * h),
            "hem_left": (cx - torso_half_w * 1.02, y_min + 0.97 * h),
            "hem_center": (cx, y_min + 0.99 * h),
            "hem_right": (cx + torso_half_w * 1.02, y_min + 0.97 * h),
            "sleeve_end": (x_min + 0.02 * w, y_min + 0.38 * h),
            "shoulder_mid": (cx - torso_half_w * 0.65, y_min + 0.05 * h),
            "hem_below_shoulder_mid": (cx - torso_half_w * 0.65, y_min + 0.96 * h),
            "neck_front_lowest": (cx, y_min + 0.22 * h),
            "arm_a": (cx - torso_half_w * 1.05, y_min + 0.20 * h),
            "arm_b": (cx - torso_half_w * 1.05, y_min + 0.36 * h),
        }

    for name in points_spec:
        if name in ratios:
            rx, ry = ratios[name]
            landmarks[name] = (round(rx, 1), round(ry, 1))
        else:
            # Fallback for specialized points: center of torso
            landmarks[name] = (round(cx, 1), round(y_min + 0.5 * h, 1))

    return landmarks
