import pytest

cv2 = pytest.importorskip("cv2")
np = pytest.importorskip("numpy")

from tools.card_detect_prototype import compute_iou_and_corner_error, detect_card  # noqa: E402


def _make_blank_table(width: int = 1200, height: int = 900) -> np.ndarray:
    """Create a light-grey table background with mild texture."""
    img = np.full((height, width, 3), (210, 212, 215), dtype=np.uint8)
    return img


def _draw_two_tone_card(img: np.ndarray, tl: tuple[int, int], w: int = 214, h: int = 135) -> list[tuple[float, float]]:
    """Draw a white-top / dark-blue-bottom bank card without rotation."""
    x, y = tl
    mid_y = y + h // 2
    cv2.rectangle(img, (x, y), (x + w, mid_y), (242, 242, 242), -1)
    cv2.rectangle(img, (x, mid_y), (x + w, y + h), (120, 45, 15), -1)
    cv2.rectangle(img, (x, y), (x + w, y + h), (150, 150, 150), 1)
    return [(float(x), float(y)), (float(x + w), float(y)), (float(x + w), float(y + h)), (float(x), float(y + h))]


def test_detects_two_tone_card_full_height():
    img = _make_blank_table()
    gt = _draw_two_tone_card(img, (180, 160), w=214, h=135)
    det = detect_card(img)
    assert det.corners is not None
    assert det.confidence >= 0.5
    iou, err = compute_iou_and_corner_error(det.corners, gt)
    assert iou >= 0.85
    assert err <= 10.0


def test_detects_tilted_rotated_card():
    img = _make_blank_table()
    cx, cy = 320.0, 260.0
    w, h = 214.0, 135.0
    angle_deg = 24.0
    rect = ((cx, cy), (w, h), angle_deg)
    box = cv2.boxPoints(rect)

    # Draw two-tone halves using a mask on the rotated polygon
    poly = np.int32(box)
    cv2.fillPoly(img, [poly], (120, 45, 15))
    # Paint top half white in rotated frame
    top_box = cv2.boxPoints(((cx, cy - h * 0.25), (w, h * 0.5), angle_deg))
    # Use affine rotation for exact half split
    rot_m = cv2.getRotationMatrix2D((cx, cy), -angle_deg, 1.0)
    top_local = np.array([[[cx - w / 2, cy - h / 2], [cx + w / 2, cy - h / 2], [cx + w / 2, cy], [cx - w / 2, cy]]], dtype=np.float32)
    top_rot = cv2.transform(top_local, rot_m).reshape(4, 2)
    cv2.fillPoly(img, [np.int32(top_rot)], (242, 242, 242))

    det = detect_card(img)
    assert det.corners is not None
    assert det.confidence >= 0.5
    tl, tr, br, bl = det.corners
    top_edge = np.hypot(tr[0] - tl[0], tr[1] - tl[1])
    left_edge = np.hypot(bl[0] - tl[0], bl[1] - tl[1])
    assert top_edge > left_edge  # long edge is top


def test_ignores_blue_garment_and_pocket_nearby():
    img = _make_blank_table(1200, 900)
    # Large blue garment in center (> 6% of image) with a card-proportioned pocket inside it
    cv2.rectangle(img, (420, 120), (1050, 780), (130, 50, 20), -1)
    cv2.rectangle(img, (540, 260), (754, 395), (90, 35, 12), -1)

    gt = _draw_two_tone_card(img, (120, 220), w=214, h=135)
    det = detect_card(img)
    assert det.corners is not None
    iou, err = compute_iou_and_corner_error(det.corners, gt)
    assert iou >= 0.80
    assert err <= 12.0


def test_vertical_card_returns_long_edge_on_top():
    img = _make_blank_table()
    # Vertical card: width 135, height 214
    cv2.rectangle(img, (220, 180), (355, 287), (242, 242, 242), -1)
    cv2.rectangle(img, (220, 287), (355, 394), (120, 45, 15), -1)
    det = detect_card(img)
    assert det.corners is not None
    tl, tr, br, bl = det.corners
    top_edge = np.hypot(tr[0] - tl[0], tr[1] - tl[1])
    left_edge = np.hypot(bl[0] - tl[0], bl[1] - tl[1])
    assert top_edge > left_edge


def test_blank_image_returns_low_confidence():
    img = _make_blank_table()
    det = detect_card(img)
    assert det.corners is None
    assert det.confidence < 0.5
