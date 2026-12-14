"""Turn clicked points into garment and tailor (body) measurements."""
import math

from core.homography import apply_homography_with_w, compute_homography

# Real size in cm of the reference object. The "top" edge (top_left ->
# top_right) is always the LONG edge.
REFERENCE_OBJECTS = {
    "card": (8.56, 5.40),   # ISO bank card
    "a4": (29.7, 21.0),     # A4 sheet, landscape
}

MIN_SIDE_PX = 20          # reference corners closer than this are rejected
MIN_VALUE_CM = 0.5        # two points almost on top of each other
MAX_VALUE_CM = 300.0
LOW_RES_CM_PER_PX = 0.08  # coarser than this: a 3 px click error ~ 0.24 cm
TILT_WARN_RATIO = 1.15
LARGE_GARMENT_CM = 70.0
PERSPECTIVE_MIN_W_RATIO = 0.80  # warn if w drops <80% of card's w across garment
PERSPECTIVE_MAX_W_RATIO = 1.25  # warn if w rises >125% of card's w across garment

# Plausible flat garment dimensions in cm (used to warn on unusual scale/clicks).
PLAUSIBLE_FLAT_CM = {
    "shoulder": (25.0, 70.0),
    "chest": (30.0, 85.0),
    "bust": (30.0, 85.0),
    "waist": (22.0, 85.0),
    "above_waist": (22.0, 80.0),
    "hip": (30.0, 90.0),
    "hip_at_hem": (30.0, 90.0),
    "hem_sweep": (30.0, 140.0),
    "length": (40.0, 100.0),
    "blouse_length": (25.0, 65.0),
    "front_neck_depth": (5.0, 35.0),
    "sleeve_length": (10.0, 85.0),
    "arm_round": (10.0, 40.0),
    "thigh": (15.0, 55.0),
    "knee": (12.0, 45.0),
    "bottom_opening": (10.0, 55.0),
    "outseam": (30.0, 130.0),
    "inseam": (45.0, 105.0),
    "rise": (15.0, 50.0),
}

SPEC_PLAUSIBLE_OVERRIDES = {
    "mens_tshirt": {"length": (40.0, 95.0)},
    "mens_shirt": {"length": (40.0, 95.0)},
    "mens_jacket": {"length": (40.0, 95.0)},
    "womens_top": {"length": (35.0, 95.0)},
    "mens_kurta": {"length": (60.0, 165.0)},
    "womens_kurti": {"length": (55.0, 165.0)},
    "womens_dress": {"length": (60.0, 165.0)},
    "womens_skirt": {"length": (30.0, 130.0)},
    "mens_shorts": {"outseam": (20.0, 70.0), "inseam": (4.0, 40.0)},
    "womens_shorts": {"outseam": (20.0, 70.0), "inseam": (4.0, 40.0)},
}


def _plausible_range(spec_id, meas_name):
    """Return (min_cm, max_cm) plausible flat range for a measurement, or None."""
    overrides = SPEC_PLAUSIBLE_OVERRIDES.get(spec_id, {})
    return overrides.get(meas_name, PLAUSIBLE_FLAT_CM.get(meas_name))


def _dist(a, b):
    return math.dist(a, b)


def check_reference_corners(corners, ref_w_cm, ref_h_cm):
    """corners: [top_left, top_right, bottom_right, bottom_left] in pixels.
    Raises ValueError if they cannot be the 4 corners of the reference.
    Returns (top, bottom, left, right) side lengths in pixels."""
    if len(corners) != 4:
        raise ValueError("Exactly 4 reference corners are required")
    for x, y in corners:
        if not (math.isfinite(x) and math.isfinite(y)):
            raise ValueError("Reference corners must be finite numbers")

    tl, tr, br, bl = corners
    top, bottom = _dist(tl, tr), _dist(bl, br)
    left, right = _dist(tl, bl), _dist(tr, br)
    if min(top, bottom, left, right) < MIN_SIDE_PX:
        raise ValueError("Reference corners are too close together")

    # Convex quadrilateral: cross products of consecutive edges share a sign.
    signs = []
    ring = [tl, tr, br, bl]
    for i in range(4):
        a, b, c = ring[i], ring[(i + 1) % 4], ring[(i + 2) % 4]
        cross = (b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0])
        signs.append(cross)
    if not (all(s > 0 for s in signs) or all(s < 0 for s in signs)):
        raise ValueError(
            "Reference corners are in the wrong order. Click: top-left, "
            "top-right, bottom-right, bottom-left")

    expected = ref_w_cm / ref_h_cm
    seen = ((top + bottom) / 2) / ((left + right) / 2)
    if not (expected * 0.6 <= seen <= expected * 1.6):
        raise ValueError(
            "Reference corners do not match the reference shape. Check the "
            "click order and that the long edge is the 'top' edge")
    return top, bottom, left, right


def scale_from_card(top, bottom, left, right, ref_w, ref_h):
    """cm per pixel from the card's own edges (no perspective maths)."""
    from_w = ref_w / ((top + bottom) / 2)
    from_h = ref_h / ((left + right) / 2)
    disagreement = abs(from_w - from_h) / max(from_w, from_h)
    return (from_w + from_h) / 2, disagreement


def measure_garment(spec, ease_table, card_corners_px, points_px,
                    fit="regular", reference="card",
                    points_source="user_confirmed"):
    """
    spec:            one garment spec (dict from specs/*.json)
    card_corners_px: [top_left, top_right, bottom_right, bottom_left] (x, y)
    points_px:       {point_name: (x, y)} in the same pixel coordinates
    Returns a dict with measurements, warnings and the scale.
    """
    if reference not in REFERENCE_OBJECTS:
        raise ValueError("Unknown reference object")
    if fit not in ("slim", "regular", "loose"):
        raise ValueError("Unknown fit")
    if points_source not in ("user_confirmed", "suggested"):
        raise ValueError("Unknown points_source")
    ref_w, ref_h = REFERENCE_OBJECTS[reference]

    # --- check the points match the spec -------------------------------
    known = {p["name"]: p for p in spec["points"]}
    unknown = sorted(set(points_px) - set(known))
    if unknown:
        raise ValueError(f"Unknown points for {spec['id']}: {unknown}")
    missing = sorted(n for n, p in known.items()
                     if p.get("required", True) and n not in points_px)
    if missing:
        raise ValueError(f"Missing points for {spec['id']}: {missing}")

    top, bottom, left, right = check_reference_corners(card_corners_px, ref_w, ref_h)

    # --- pixels -> centimetres on the table surface ----------------------
    tilt = max(max(top, bottom) / min(top, bottom),
               max(left, right) / min(left, right))
    s, disagreement = scale_from_card(top, bottom, left, right, ref_w, ref_h)

    warnings = []
    if disagreement >= 0.10:
        warnings.append("Card corners look wrong, re-check them.")

    if tilt <= TILT_WARN_RATIO and disagreement < 0.10:
        method = "scale"
        cm_points = {n: (x * s, y * s) for n, (x, y) in points_px.items()}
    else:
        method = "homography"
        plane_corners = [(0.0, 0.0), (ref_w, 0.0), (ref_w, ref_h), (0.0, ref_h)]
        h = compute_homography(card_corners_px, plane_corners)
        w_card = [apply_homography_with_w(h, xy)[1] for xy in card_corners_px]
        w_sign = 1.0 if w_card[0] > 0 else -1.0
        if not all(w * w_sign > 0 for w in w_card):
            raise ValueError(
                "Reference corners create an invalid perspective projection. "
                "Check the 4 card corners")
        w_card_mean = sum(w_card) / 4.0

        cm_points = {}
        w_ratios = []
        for name, xy in points_px.items():
            uv, w_pt = apply_homography_with_w(h, xy)
            if w_pt * w_sign <= 0:
                raise ValueError(
                    "Card corners cause a projective flip across the garment. "
                    "Re-click the 4 card corners carefully")
            cm_points[name] = uv
            w_ratios.append(w_pt / w_card_mean)

        if w_ratios and (min(w_ratios) < PERSPECTIVE_MIN_W_RATIO or max(w_ratios) > PERSPECTIVE_MAX_W_RATIO):
            warnings.append(
                "Extreme perspective distortion across the garment (possible noisy "
                "card corners). Re-check the 4 card corners or take the photo more "
                "directly from above.")

    cm_per_px = s if method == "scale" else ref_w / max(top, bottom)
    if cm_per_px > LOW_RES_CM_PER_PX:
        warnings.append(
            f"Low resolution: 1 pixel is about {cm_per_px:.2f} cm. Move the "
            "camera closer or use a higher-resolution photo.")
    if tilt > TILT_WARN_RATIO:
        warnings.append(
            "The camera looks tilted. It was corrected, but a photo taken "
            "from directly above is more accurate.")
    large_garment = False
    if len(cm_points) >= 2:
        extent = max(_dist(a, b) for a in cm_points.values()
                     for b in cm_points.values())
        if reference == "card" and extent > LARGE_GARMENT_CM:
            large_garment = True
            warnings.append(
                "Large garment with a small reference object: accuracy "
                "drops. Use an A4 sheet as the reference.")

    # --- honest confidence score ------------------------------------------
    confidence = 1.0
    if disagreement > 0.05:
        confidence -= 0.2
    if tilt > TILT_WARN_RATIO:
        confidence -= 0.1
    if cm_per_px > LOW_RES_CM_PER_PX:
        confidence -= 0.15
    if large_garment:
        confidence -= 0.15
    if points_source == "suggested":
        confidence = min(confidence, 0.5)
    confidence = round(max(0.0, confidence), 2)
    fallback_to_manual = confidence < 0.60

    # --- measurements -----------------------------------------------------
    profile = ease_table["profiles"][spec["ease_profile"]][fit]
    results = []
    for m in spec["measurements"]:
        if m["from"] not in cm_points or m["to"] not in cm_points:
            continue  # uses an optional point that was not given
        flat = _dist(cm_points[m["from"]], cm_points[m["to"]])
        if flat < MIN_VALUE_CM or flat > MAX_VALUE_CM:
            raise ValueError(
                f"'{m['name']}' came out as {flat:.1f} cm, which is not "
                "plausible. Check the clicked points")
        bounds = _plausible_range(spec["id"], m["name"])
        if bounds is not None and (flat < bounds[0] or flat > bounds[1]):
            warnings.append(
                f"Unusual '{m['name']}' ({flat:.1f} cm) for "
                f"{spec.get('display_name', spec['id'])} "
                f"(expected {bounds[0]:.0f}-{bounds[1]:.0f} cm). "
                "Check the card scale or clicked points.")
        row = {
            "name": m["name"],
            "tailor_measure": m["tailor_measure"],
            "flat_cm": round(flat, 1),
            "garment_circumference_cm": None,
            "ease_cm": None,
            "estimated_body_cm": None,
        }
        if m["kind"] == "flat_circumference":
            circ = flat * 2
            row["garment_circumference_cm"] = round(circ, 1)
            if m.get("ease_key"):
                ease = profile[m["ease_key"]]
                row["ease_cm"] = ease
                row["estimated_body_cm"] = round(circ - ease, 1)
        results.append(row)

    return {
        "garment_id": spec["id"],
        "fit": fit,
        "method": method,
        "reference": reference,
        "unit": "cm",
        "capture_method": "photo_garment_flat",
        "points_source": points_source,
        "model_version": "clothmate-0.2",
        "confidence": confidence,
        "fallback_to_manual": fallback_to_manual,
        "cm_per_pixel_at_reference": round(cm_per_px, 4),
        "measurements": results,
        "warnings": warnings,
        "ease_status": ease_table.get("_status", ""),
    }
