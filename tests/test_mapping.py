import math
from pathlib import Path

import numpy as np
import pytest

from core.homography import apply_homography
from core.mapping import REFERENCE_OBJECTS, check_reference_corners, measure_garment
from core.specs import load_all_specs

SPECS, EASE = load_all_specs(Path(__file__).resolve().parent.parent / "specs")
SPEC = SPECS["mens_tshirt"]

# A fake tilted camera: real table position (cm) -> photo pixel.
CAMERA = np.array([[38.0, 6.0, 120.0],
                   [-4.0, 33.0, 80.0],
                   [0.0009, 0.0005, 1.0]])
W, H = REFERENCE_OBJECTS["card"]
CARD_CM = [(0, 0), (W, 0), (W, H), (0, H)]

# Where the t-shirt points really are on the table, in cm.
TSHIRT_CM = {
    "shoulder_left": (10, 10), "shoulder_right": (58, 10),
    "neck_shoulder": (34, 8), "hem_center": (34, 80),
    "chest_left": (14, 25), "chest_right": (54, 25),
    "hem_left": (14, 80), "hem_right": (54, 80),
}


def photo(cm_point):
    return apply_homography(CAMERA, cm_point)


def straight(cm_point, px_per_cm):    # photo from directly above
    return (cm_point[0] * px_per_cm + 100, cm_point[1] * px_per_cm + 50)


CARD_PX = [photo(p) for p in CARD_CM]
POINTS_PX = {name: photo(p) for name, p in TSHIRT_CM.items()}


def rows_for(fit="regular", points=POINTS_PX):
    result = measure_garment(SPEC, EASE, CARD_PX, points, fit=fit)
    return {r["name"]: r for r in result["measurements"]}


def test_tilted_photo_gives_correct_cm():
    rows = rows_for()
    assert rows["shoulder"]["flat_cm"] == pytest.approx(48.0, abs=0.1)
    assert rows["length"]["flat_cm"] == pytest.approx(72.0, abs=0.1)
    assert rows["chest"]["flat_cm"] == pytest.approx(40.0, abs=0.1)


def test_chest_circumference_and_body_estimate():
    chest = rows_for()["chest"]
    assert chest["garment_circumference_cm"] == pytest.approx(80.0, abs=0.2)
    assert chest["ease_cm"] == 8                      # knit_top, regular
    assert chest["estimated_body_cm"] == pytest.approx(72.0, abs=0.2)


def test_fit_changes_the_body_estimate():
    slim = rows_for("slim")["chest"]
    loose = rows_for("loose")["chest"]
    assert slim["ease_cm"] == 4
    assert loose["ease_cm"] == 14
    assert slim["estimated_body_cm"] > loose["estimated_body_cm"]


def test_unknown_fit_is_rejected():
    with pytest.raises(ValueError):
        measure_garment(SPEC, EASE, CARD_PX, POINTS_PX, fit="tight")


def test_unknown_reference_is_rejected():
    with pytest.raises(ValueError):
        measure_garment(SPEC, EASE, CARD_PX, POINTS_PX, reference="coin")


def test_optional_sleeve_point_adds_sleeve_length():
    assert "sleeve_length" not in rows_for()
    with_sleeve = dict(POINTS_PX, sleeve_end=photo((2, 30)))
    rows = rows_for(points=with_sleeve)
    assert rows["sleeve_length"]["flat_cm"] == pytest.approx(
        math.dist((10, 10), (2, 30)), abs=0.2)


def test_good_card_corners_return_side_lengths():
    top, bottom, left, right = check_reference_corners(CARD_PX, W, H)
    assert top > left and bottom > right      # the long edge is the top edge


def test_card_corners_with_wrong_starting_corner_are_rejected():
    shifted = CARD_PX[1:] + CARD_PX[:1]       # same corners, wrong starting corner
    with pytest.raises(ValueError):
        check_reference_corners(shifted, W, H)


def test_low_resolution_adds_a_warning():
    card = [straight(p, 5) for p in CARD_CM]  # only 5 pixels per cm
    points = {n: straight(p, 5) for n, p in TSHIRT_CM.items()}
    result = measure_garment(SPEC, EASE, card, points)
    assert any("Low resolution" in w for w in result["warnings"])


def test_large_garment_with_a_card_adds_a_warning():
    result = measure_garment(SPEC, EASE, CARD_PX, POINTS_PX)
    assert any("Large garment" in w for w in result["warnings"])


def test_bow_tie_corner_order_is_rejected():
    bad = [CARD_PX[0], CARD_PX[2], CARD_PX[1], CARD_PX[3]]
    pts = {p["name"]: (500, 500) for p in SPEC["points"]}
    with pytest.raises(ValueError):
        measure_garment(SPEC, EASE, bad, pts)


def test_missing_required_point_is_rejected():
    with pytest.raises(ValueError):
        measure_garment(SPEC, EASE, CARD_PX, {})


def test_unknown_point_is_rejected():
    pts = {"not_a_point": (1, 1)}
    with pytest.raises(ValueError):
        measure_garment(SPEC, EASE, CARD_PX, pts)


def test_two_points_on_top_of_each_other_are_rejected():
    pts = {p["name"]: (1000, 1000) for p in SPEC["points"] if p["required"]}
    with pytest.raises(ValueError):
        measure_garment(SPEC, EASE, CARD_PX, pts)


def test_tiny_reference_is_rejected():
    tiny = [(0, 0), (5, 0), (5, 3), (0, 3)]
    pts = {p["name"]: (100, 100) for p in SPEC["points"] if p["required"]}
    with pytest.raises(ValueError):
        measure_garment(SPEC, EASE, tiny, pts)


def test_straight_photo_uses_scale_method():
    card = [straight(p, 20) for p in CARD_CM]
    points = {n: straight(p, 20) for n, p in TSHIRT_CM.items()}
    result = measure_garment(SPEC, EASE, card, points)
    assert result["method"] == "scale"
    rows = {r["name"]: r for r in result["measurements"]}
    assert rows["chest"]["flat_cm"] == 40.0


def test_disagreement_warns_to_recheck_card_corners():
    # Card squished vertically so width/height scales disagree by > 10%.
    squished_card = [(0, 0), (171.2, 0), (171.2, 90.0), (0, 90.0)]
    points = {n: straight(p, 20) for n, p in TSHIRT_CM.items()}
    result = measure_garment(SPEC, EASE, squished_card, points)
    assert result["method"] == "homography"
    assert any("Card corners look wrong" in w for w in result["warnings"])


def test_noisy_tapered_card_warns_about_extreme_perspective():
    # Near-overhead 4 px taper uses scale cleanly without blowing up;
    # a genuinely tilted card (>15% taper) uses homography and warns.
    near_flat_card = [(623, 419), (801, 413), (803, 524), (629, 530)]
    tilted_card = [(636, 419), (788, 413), (803, 524), (625, 530)]
    pts = {
        "neck_shoulder": (1040, 630),
        "hem_center": (1040, 2180),
        "shoulder_left": (580, 680),
        "shoulder_right": (1660, 680),
        "chest_left": (590, 1150),
        "chest_right": (1720, 1150),
        "hem_left": (660, 2180),
        "hem_right": (1780, 2180),
    }
    clean = measure_garment(SPEC, EASE, near_flat_card, pts)
    assert clean["method"] == "scale"
    assert not any("Extreme perspective distortion" in w for w in clean["warnings"])

    noisy = measure_garment(SPEC, EASE, tilted_card, pts)
    assert noisy["method"] == "homography"
    assert any("Extreme perspective distortion" in w for w in noisy["warnings"])


def test_vanishing_line_crossing_garment_is_rejected():
    # Stronger taper puts the vanishing line between the card and the hem.
    bad_card = [(623, 419), (801, 413), (788, 524), (640, 530)]
    pts = {
        "neck_shoulder": (1040, 630),
        "hem_center": (1040, 2500),
        "shoulder_left": (580, 680),
        "shoulder_right": (1660, 680),
        "chest_left": (590, 1150),
        "chest_right": (1720, 1150),
        "hem_left": (660, 2500),
        "hem_right": (1780, 2500),
    }
    with pytest.raises(ValueError, match="projective flip"):
        measure_garment(SPEC, EASE, bad_card, pts)


def test_implausible_tshirt_length_adds_warning_while_dress_allows_it():
    # 120 cm length is unusual for a men's t-shirt, but normal for a dress.
    card = [straight(p, 10) for p in CARD_CM]
    long_top_cm = dict(TSHIRT_CM, hem_center=(34, 128), hem_left=(14, 128), hem_right=(54, 128))
    points = {n: straight(p, 10) for n, p in long_top_cm.items()}

    tee_res = measure_garment(SPEC, EASE, card, points)
    assert any("Unusual 'length'" in w for w in tee_res["warnings"])

    dress_spec = SPECS["womens_dress"]
    dress_pts = {
        "shoulder_left": straight((10, 10), 10),
        "shoulder_right": straight((50, 10), 10),
        "neck_shoulder": straight((30, 8), 10),
        "hem_center": straight((30, 128), 10),
        "chest_left": straight((14, 25), 10),
        "chest_right": straight((46, 25), 10),
        "waist_left": straight((16, 45), 10),
        "waist_right": straight((44, 45), 10),
        "hip_left": straight((12, 65), 10),
        "hip_right": straight((48, 65), 10),
        "hem_left": straight((10, 128), 10),
        "hem_right": straight((50, 128), 10),
    }
    dress_res = measure_garment(dress_spec, EASE, card, dress_pts)
    assert not any("Unusual 'length'" in w for w in dress_res["warnings"])


def test_shorts_short_inseam_does_not_trigger_trouser_warning():
    card = [straight(p, 10) for p in CARD_CM]
    shorts_pts = {
        "waist_left": straight((15, 10), 10),
        "waistband_center": straight((30, 10), 10),
        "waist_right": straight((45, 10), 10),
        "crotch": straight((30, 35), 10),
        "hip_left": straight((12, 35), 10),
        "hip_right": straight((48, 35), 10),
        "thigh_outer": straight((12, 38), 10),
        "thigh_inner": straight((29, 38), 10),
        "hem_outer": straight((12, 48), 10),
        "hem_inner": straight((28, 45), 10),
    }
    res = measure_garment(SPECS["mens_shorts"], EASE, card, shorts_pts)
    assert not any("Unusual" in w for w in res["warnings"])


def test_confidence_and_f3_metadata():
    # Clean A4 reference (no large-garment warning) -> full 1.0 confidence
    a4_w, a4_h = REFERENCE_OBJECTS["a4"]
    a4_card = [straight(p, 20) for p in [(0, 0), (a4_w, 0), (a4_w, a4_h), (0, a4_h)]]
    pts = {n: straight(p, 20) for n, p in TSHIRT_CM.items()}
    clean = measure_garment(SPEC, EASE, a4_card, pts, reference="a4")
    assert clean["unit"] == "cm"
    assert clean["capture_method"] == "photo_garment_flat"
    assert clean["points_source"] == "user_confirmed"
    assert clean["model_version"] == "clothmate-0.2"
    assert clean["confidence"] == 1.0
    assert clean["fallback_to_manual"] is False

    # Card on large garment (-0.15) + low res (-0.15) -> 0.70
    low_card = [straight(p, 5) for p in CARD_CM]
    low_pts = {n: straight(p, 5) for n, p in TSHIRT_CM.items()}
    low_res = measure_garment(SPEC, EASE, low_card, low_pts)
    assert low_res["confidence"] == 0.7
    assert low_res["fallback_to_manual"] is False

    # Card edges disagree > 5% (-0.2) + low res (-0.15) + large garment (-0.15) -> 0.50 -> fallback
    squished_low = [(0, 0), (42.8, 0), (42.8, 22.5), (0, 22.5)]
    bad_res = measure_garment(SPEC, EASE, squished_low, low_pts)
    assert bad_res["confidence"] == 0.5
    assert bad_res["fallback_to_manual"] is True

    # Untouched suggested points are capped at 0.50 -> fallback_to_manual
    card_20 = [straight(p, 20) for p in CARD_CM]
    suggested = measure_garment(SPEC, EASE, card_20, pts, points_source="suggested")
    assert suggested["points_source"] == "suggested"
    assert suggested["confidence"] == 0.5
    assert suggested["fallback_to_manual"] is True