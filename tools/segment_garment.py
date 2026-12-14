import sys
from pathlib import Path

import cv2
import numpy as np

MAX_W = 900  # work on a smaller copy so GrabCut is fast

# Blue polo card corners from your corrected_keys.json (TL, TR, BR, BL)
DEFAULT_CARD = [[709, 356], [898, 356], [900, 472], [712, 476]]


def segment_garment(img, card_corners):
    """Return (mask, scale). mask is 255 on the garment, 0 elsewhere,
    at the SMALL working size. scale = small_width / original_width."""
    h, w = img.shape[:2]
    scale = min(1.0, MAX_W / w)
    small = cv2.resize(img, None, fx=scale, fy=scale)
    sh, sw = small.shape[:2]

    # Hints: start by saying "probably garment" everywhere...
    hint = np.full((sh, sw), cv2.GC_PR_FGD, np.uint8)
    # ...then mark the photo border as definitely background...
    m = max(4, int(0.03 * min(sh, sw)))
    hint[:m, :] = hint[-m:, :] = cv2.GC_BGD
    hint[:, :m] = hint[:, -m:] = cv2.GC_BGD
    # ...and the card as definitely background too.
    card = (np.array(card_corners) * scale).astype(np.int32)
    cv2.fillPoly(hint, [card], cv2.GC_BGD)

    lab = cv2.cvtColor(small, cv2.COLOR_BGR2LAB).astype(np.float32)
    lab[:, :, 0] *= 0.35          # shrink the brightness channel (L); keep colour (a, b)
    cut_input = np.clip(lab, 0, 255).astype(np.uint8)

    bgd_model = np.zeros((1, 65), np.float64)
    fgd_model = np.zeros((1, 65), np.float64)
    cv2.grabCut(cut_input, hint, None, bgd_model, fgd_model, 5,
                cv2.GC_INIT_WITH_MASK)

    fg = np.where((hint == cv2.GC_FGD) | (hint == cv2.GC_PR_FGD),
                  255, 0).astype(np.uint8)

    # Keep only the biggest connected blob.
    n, labels, stats, _ = cv2.connectedComponentsWithStats(fg)
    if n <= 1:
        return None, scale
    biggest = 1 + int(np.argmax(stats[1:, cv2.CC_STAT_AREA]))
    return np.where(labels == biggest, 255, 0).astype(np.uint8), scale


def save_debug(img, mask, scale, out_path):
    """Green outline of the mask + a red width-per-row profile."""
    small = cv2.resize(img, None, fx=scale, fy=scale)
    contours, _ = cv2.findContours(mask, cv2.RETR_EXTERNAL,
                                   cv2.CHAIN_APPROX_SIMPLE)
    cv2.drawContours(small, contours, -1, (0, 255, 0), 2)

    widths = (mask > 0).sum(axis=1)               # garment pixels in each row
    pts = np.array([[int(wd), y] for y, wd in enumerate(widths)], np.int32)
    cv2.polylines(small, [pts], False, (0, 0, 255), 1)

    out_path.parent.mkdir(parents=True, exist_ok=True)
    cv2.imwrite(str(out_path), small)


def main():
    if len(sys.argv) < 2:
        raise SystemExit("Usage: python tools/segment_garment.py <photo_path>")
    photo = Path(sys.argv[1])
    img = cv2.imread(str(photo))
    if img is None:
        raise SystemExit(f"Could not read image: {photo}")
    mask, scale = segment_garment(img, DEFAULT_CARD)
    if mask is None:
        print("No garment found")
        return
    area_pct = 100 * (mask > 0).mean()
    print(f"garment covers {area_pct:.1f}% of the photo")
    out_path = Path("dataset/debug") / f"{photo.stem}_mask.jpg"
    save_debug(img, mask, scale, out_path)
    print(f"saved {out_path}")


if __name__ == "__main__":
    main()
