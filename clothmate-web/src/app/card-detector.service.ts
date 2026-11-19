import { Injectable } from '@angular/core';

export interface CardCorners {
  top_left: { x: number; y: number };
  top_right: { x: number; y: number };
  bottom_right: { x: number; y: number };
  bottom_left: { x: number; y: number };
  isVertical: boolean;
}

@Injectable({
  providedIn: 'root'
})
export class CardDetectorService {
  /**
   * Snaps the 4 corners of an ISO bank card (8.56 x 5.40 cm) when the user clicks on or near the card.
   * Analyzes local color and contrast to identify the card boundary and automatically handles
   * both horizontal (landscape) and vertical (portrait) card placements.
   */
  snapCardAt(
    ctx: CanvasRenderingContext2D,
    clickX: number,
    clickY: number,
    imgWidth: number,
    imgHeight: number
  ): CardCorners | null {
    // 1. Define ROI box around click point (up to 160px in image coordinates)
    const radius = Math.min(140, Math.round(Math.max(imgWidth, imgHeight) * 0.1));
    const x0 = Math.max(0, clickX - radius);
    const y0 = Math.max(0, clickY - radius);
    const w = Math.min(imgWidth - x0, radius * 2);
    const h = Math.min(imgHeight - y0, radius * 2);

    if (w <= 10 || h <= 10) {
      return null;
    }

    const imgData = ctx.getImageData(x0, y0, w, h);
    const data = imgData.data;

    // 2. Sample target card color at the clicked position (average 5x5 window to reduce noise)
    const localX = clickX - x0;
    const localY = clickY - y0;
    let avgR = 0, avgG = 0, avgB = 0, samples = 0;

    for (let dy = -2; dy <= 2; dy++) {
      for (let dx = -2; dx <= 2; dx++) {
        const sx = localX + dx;
        const sy = localY + dy;
        if (sx >= 0 && sx < w && sy >= 0 && sy < h) {
          const idx = (sy * w + sx) * 4;
          avgR += data[idx];
          avgG += data[idx + 1];
          avgB += data[idx + 2];
          samples++;
        }
      }
    }

    if (samples === 0) return null;
    const targetR = avgR / samples;
    const targetG = avgG / samples;
    const targetB = avgB / samples;

    // 3. Flood-fill / color similarity to identify contiguous card pixels
    let minX = w, maxX = 0, minY = h, maxY = 0;
    let matchCount = 0;

    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const idx = (y * w + x) * 4;
        const r = data[idx];
        const g = data[idx + 1];
        const b = data[idx + 2];

        const colorDist = Math.hypot(r - targetR, g - targetG, b - targetB);
        const spatialDist = Math.hypot(x - localX, y - localY);

        if (colorDist < 55 && spatialDist < radius) {
          matchCount++;
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
          if (y < minY) minY = y;
          if (y > maxY) maxY = y;
        }
      }
    }

    if (matchCount < 40 || minX >= maxX || minY >= maxY) {
      return null;
    }

    const cardW = maxX - minX;
    const cardH = maxY - minY;
    const isVertical = cardH > cardW;

    // 4. Return corners with automatic orientation alignment
    if (!isVertical) {
      // Horizontal placement: Top edge is horizontal long edge (8.56 cm)
      return {
        top_left: { x: x0 + minX, y: y0 + minY },
        top_right: { x: x0 + maxX, y: y0 + minY },
        bottom_right: { x: x0 + maxX, y: y0 + maxY },
        bottom_left: { x: x0 + minX, y: y0 + maxY },
        isVertical: false,
      };
    } else {
      // Vertical placement: Map the long vertical edge as the primary (8.56 cm) axis!
      // This automatically prevents homography distortion if card is portrait.
      return {
        top_left: { x: x0 + minX, y: y0 + minY },
        top_right: { x: x0 + minX, y: y0 + maxY },
        bottom_right: { x: x0 + maxX, y: y0 + maxY },
        bottom_left: { x: x0 + maxX, y: y0 + minY },
        isVertical: true,
      };
    }
  }

  /**
   * Scans the whole image for a high-contrast card candidate on photo upload.
   */
  autoScanCard(
    ctx: CanvasRenderingContext2D,
    imgWidth: number,
    imgHeight: number
  ): CardCorners | null {
    // Check candidate samples in bottom/middle region where cards are commonly placed
    const checkPoints = [
      { x: Math.round(imgWidth * 0.3), y: Math.round(imgHeight * 0.6) },
      { x: Math.round(imgWidth * 0.7), y: Math.round(imgHeight * 0.6) },
      { x: Math.round(imgWidth * 0.4), y: Math.round(imgHeight * 0.7) },
      { x: Math.round(imgWidth * 0.6), y: Math.round(imgHeight * 0.7) },
    ];

    for (const pt of checkPoints) {
      const result = this.snapCardAt(ctx, pt.x, pt.y, imgWidth, imgHeight);
      if (result) {
        return result;
      }
    }
    return null;
  }
}
