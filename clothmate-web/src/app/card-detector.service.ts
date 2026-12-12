import { Injectable } from '@angular/core';

export interface CardCorners {
  top_left: { x: number; y: number };
  top_right: { x: number; y: number };
  bottom_right: { x: number; y: number };
  bottom_left: { x: number; y: number };
  isVertical: boolean;
}

export interface GarmentBbox {
  x_min: number;
  y_min: number;
  x_max: number;
  y_max: number;
}

@Injectable({
  providedIn: 'root',
})
export class CardDetectorService {
  /**
   * Snaps the 4 corners of an ISO bank card (8.56 x 5.40 cm) around a user click
   * by scoring multi-channel perimeter gradient edges along all 4 card sides.
   * Handles two-tone cards (e.g., white top + blue bottom) and both horizontal/vertical cards.
   */
  snapCardAt(
    ctx: CanvasRenderingContext2D,
    clickX: number,
    clickY: number,
    imgWidth: number,
    imgHeight: number
  ): CardCorners | null {
    const maxDim = Math.max(imgWidth, imgHeight);
    const half = Math.min(260, Math.max(120, Math.round(maxDim * 0.11)));
    const x0 = Math.max(0, Math.round(clickX) - half);
    const y0 = Math.max(0, Math.round(clickY) - half);
    const x1 = Math.min(imgWidth, Math.round(clickX) + half);
    const y1 = Math.min(imgHeight, Math.round(clickY) + half);
    const rw = x1 - x0;
    const rh = y1 - y0;
    if (rw < 40 || rh < 40) return null;

    const roiData = ctx.getImageData(x0, y0, rw, rh).data;
    const scale = Math.min(1.0, 140.0 / Math.max(rw, rh));
    const sw = Math.max(24, Math.round(rw * scale));
    const sh = Math.max(24, Math.round(rh * scale));

    // Downsample ROI into RGB float arrays
    const rArr = new Float32Array(sw * sh);
    const gArr = new Float32Array(sw * sh);
    const bArr = new Float32Array(sw * sh);
    for (let sy = 0; sy < sh; sy++) {
      const oy = Math.min(rh - 1, Math.floor((sy + 0.5) / scale));
      for (let sx = 0; sx < sw; sx++) {
        const ox = Math.min(rw - 1, Math.floor((sx + 0.5) / scale));
        const srcIdx = (oy * rw + ox) * 4;
        const dstIdx = sy * sw + sx;
        rArr[dstIdx] = roiData[srcIdx];
        gArr[dstIdx] = roiData[srcIdx + 1];
        bArr[dstIdx] = roiData[srcIdx + 2];
      }
    }

    // Multi-channel gradients gx, gy + prefix sums (col-major for gx, row-major for gy)
    const stride = sw + 1;
    const pxGx = new Float32Array((sh + 1) * sw);
    const pyGy = new Float32Array(sh * (sw + 1));

    for (let sy = 0; sy < sh; sy++) {
      let rowGySum = 0;
      for (let sx = 0; sx < sw; sx++) {
        const i = sy * sw + sx;
        const ix = sx > 0 ? i - 1 : i;
        const iy = sy > 0 ? i - sw : i;
        const gx = Math.max(
          0,
          Math.abs(rArr[i] - rArr[ix]) +
            Math.abs(gArr[i] - gArr[ix]) +
            Math.abs(bArr[i] - bArr[ix]) -
            10
        );
        const gy = Math.max(
          0,
          Math.abs(rArr[i] - rArr[iy]) +
            Math.abs(gArr[i] - gArr[iy]) +
            Math.abs(bArr[i] - bArr[iy]) -
            10
        );
        pxGx[(sy + 1) * sw + sx] = pxGx[sy * sw + sx] + gx;
        rowGySum += gy;
        pyGy[sy * stride + (sx + 1)] = rowGySum;
      }
    }

    const lx = Math.round((clickX - x0) * scale);
    const ly = Math.round((clickY - y0) * scale);
    const minLong = Math.max(18, Math.round(maxDim * 0.055 * scale));
    const maxLong = Math.min(Math.min(sw, sh) - 4, Math.round(maxDim * 0.13 * scale));

    const horizEdge = (ry: number, rx0: number, rx1: number): number => {
      let sum = pyGy[ry * stride + rx1 + 1] - pyGy[ry * stride + rx0];
      if (ry - 1 >= 0) {
        sum += 0.5 * (pyGy[(ry - 1) * stride + rx1 + 1] - pyGy[(ry - 1) * stride + rx0]);
      }
      if (ry + 1 < sh) {
        sum += 0.5 * (pyGy[(ry + 1) * stride + rx1 + 1] - pyGy[(ry + 1) * stride + rx0]);
      }
      return sum;
    };

    const vertEdge = (rx: number, ry0: number, ry1: number): number => {
      let sum = pxGx[(ry1 + 1) * sw + rx] - pxGx[ry0 * sw + rx];
      if (rx - 1 >= 0) {
        sum += 0.5 * (pxGx[(ry1 + 1) * sw + (rx - 1)] - pxGx[ry0 * sw + (rx - 1)]);
      }
      if (rx + 1 < sw) {
        sum += 0.5 * (pxGx[(ry1 + 1) * sw + (rx + 1)] - pxGx[ry0 * sw + (rx + 1)]);
      }
      return sum;
    };

    let bestScore = -1;
    let bestRx0 = 0,
      bestRy0 = 0,
      bestW = 0,
      bestH = 0;

    for (let longLen = minLong; longLen <= maxLong; longLen += 3) {
      const shortLen = Math.round(longLen / 1.585);
      if (shortLen < 12) continue;

      const orientations: [number, number][] = [
        [longLen, shortLen],
        [shortLen, longLen],
      ];
      for (const [cwS, chS] of orientations) {
        if (cwS >= sw - 2 || chS >= sh - 2) continue;
        const rxMin = Math.max(1, lx - cwS + 3);
        const rxMax = Math.min(sw - cwS - 2, lx - 3);
        const ryMin = Math.max(1, ly - chS + 3);
        const ryMax = Math.min(sh - chS - 2, ly - 3);

        for (let ry0 = ryMin; ry0 <= ryMax; ry0 += 2) {
          const ry1 = ry0 + chS;
          for (let rx0 = rxMin; rx0 <= rxMax; rx0 += 2) {
            const rx1 = rx0 + cwS;
            const sTop = horizEdge(ry0, rx0, rx1) / cwS;
            const sBot = horizEdge(ry1, rx0, rx1) / cwS;
            const sLeft = vertEdge(rx0, ry0, ry1) / chS;
            const sRight = vertEdge(rx1, ry0, ry1) / chS;
            const weakest = Math.min(sTop, sBot, sLeft, sRight);
            const avg = (sTop + sBot + sLeft + sRight) / 4;
            const score = avg + 2.0 * weakest;
            if (score > bestScore) {
              bestScore = score;
              bestRx0 = rx0;
              bestRy0 = ry0;
              bestW = cwS;
              bestH = chS;
            }
          }
        }
      }
    }

    if (bestScore < 12 || bestW <= 0 || bestH <= 0) {
      return null;
    }

    const bx = Math.round(x0 + bestRx0 / scale);
    const by = Math.round(y0 + bestRy0 / scale);
    const bw = Math.round(bestW / scale);
    const bh = Math.round(bestH / scale);
    const isVertical = bh > bw;

    if (!isVertical) {
      return {
        top_left: { x: bx, y: by },
        top_right: { x: bx + bw, y: by },
        bottom_right: { x: bx + bw, y: by + bh },
        bottom_left: { x: bx, y: by + bh },
        isVertical: false,
      };
    }
    return {
      top_left: { x: bx, y: by },
      top_right: { x: bx, y: by + bh },
      bottom_right: { x: bx + bw, y: by + bh },
      bottom_left: { x: bx + bw, y: by },
      isVertical: true,
    };
  }

  /**
   * Estimates the garment bounding box in browser canvas pixels using linear lighting-plane
   * subtraction + clamped Otsu thresholding + central connected-component selection.
   */
  estimateGarmentBbox(
    ctx: CanvasRenderingContext2D,
    imgWidth: number,
    imgHeight: number,
    card?: {
      top_left?: { x: number; y: number };
      top_right?: { x: number; y: number };
      bottom_right?: { x: number; y: number };
      bottom_left?: { x: number; y: number };
    }
  ): GarmentBbox | null {
    if (imgWidth < 40 || imgHeight < 40) return null;
    const data = ctx.getImageData(0, 0, imgWidth, imgHeight).data;
    const step = Math.max(4, Math.round(Math.max(imgWidth, imgHeight) / 140));
    const gw = Math.floor(imgWidth / step);
    const gh = Math.floor(imgHeight / step);
    if (gw < 12 || gh < 12) return null;

    const margin = Math.max(2, Math.round(Math.min(gw, gh) * 0.06));
    const sub = new Float32Array(gw * gh * 3);
    for (let gy = 0; gy < gh; gy++) {
      const py = gy * step;
      for (let gx = 0; gx < gw; gx++) {
        const px = gx * step;
        const si = (py * imgWidth + px) * 4;
        const di = (gy * gw + gx) * 3;
        sub[di] = data[si];
        sub[di + 1] = data[si + 1];
        sub[di + 2] = data[si + 2];
      }
    }

    // Fit 3-parameter plane (a + b*x + c*y) per RGB channel on outer border pixels
    const ata = [0, 0, 0, 0, 0, 0, 0, 0, 0];
    const atb = [
      [0, 0, 0],
      [0, 0, 0],
      [0, 0, 0],
    ];
    for (let gy = 0; gy < gh; gy++) {
      for (let gx = 0; gx < gw; gx++) {
        if (gx >= margin && gx < gw - margin && gy >= margin && gy < gh - margin) continue;
        const xn = gx / gw;
        const yn = gy / gh;
        const row = [1, xn, yn];
        for (let i = 0; i < 3; i++) {
          for (let j = 0; j < 3; j++) {
            ata[i * 3 + j] += row[i] * row[j];
          }
        }
        const di = (gy * gw + gx) * 3;
        for (let ch = 0; ch < 3; ch++) {
          for (let i = 0; i < 3; i++) {
            atb[ch][i] += row[i] * sub[di + ch];
          }
        }
      }
    }

    const coefs: number[][] = [];
    for (let ch = 0; ch < 3; ch++) {
      const c = this.solve3x3(ata, atb[ch]);
      if (!c) return null;
      coefs.push(c);
    }

    let cardBox: { x0: number; y0: number; x1: number; y1: number } | null = null;
    if (card?.top_left && card?.top_right && card?.bottom_right && card?.bottom_left) {
      const xs = [card.top_left.x, card.top_right.x, card.bottom_right.x, card.bottom_left.x];
      const ys = [card.top_left.y, card.top_right.y, card.bottom_right.y, card.bottom_left.y];
      cardBox = {
        x0: Math.min(...xs) - 20,
        y0: Math.min(...ys) - 20,
        x1: Math.max(...xs) + 20,
        y1: Math.max(...ys) + 20,
      };
    }

    const diff = new Float32Array(gw * gh);
    const hist = new Int32Array(256);
    let innerCount = 0;
    for (let gy = 0; gy < gh; gy++) {
      const yn = gy / gh;
      const py = gy * step;
      for (let gx = 0; gx < gw; gx++) {
        const px = gx * step;
        if (cardBox && px >= cardBox.x0 && px <= cardBox.x1 && py >= cardBox.y0 && py <= cardBox.y1) {
          continue;
        }
        const xn = gx / gw;
        const di = (gy * gw + gx) * 3;
        const dR = sub[di] - (coefs[0][0] + coefs[0][1] * xn + coefs[0][2] * yn);
        const dG = sub[di + 1] - (coefs[1][0] + coefs[1][1] * xn + coefs[1][2] * yn);
        const dB = sub[di + 2] - (coefs[2][0] + coefs[2][1] * xn + coefs[2][2] * yn);
        const d = Math.hypot(dR, dG, dB);
        diff[gy * gw + gx] = d;
        if (gx >= margin && gx < gw - margin && gy >= margin && gy < gh - margin) {
          const bin = Math.min(255, Math.max(0, Math.round(d * 2)));
          hist[bin]++;
          innerCount++;
        }
      }
    }

    const otsu = this.otsuFromHistogram(hist, innerCount);
    const thresh = Math.min(30.0, Math.max(16.0, otsu / 2.0));

    // Binary foreground + 3x3 majority smoothing to strip tile grout & fill small prints
    const rawFg = new Uint8Array(gw * gh);
    for (let i = 0; i < gw * gh; i++) {
      if (diff[i] > thresh) rawFg[i] = 1;
    }
    const fg = new Uint8Array(gw * gh);
    for (let gy = 1; gy < gh - 1; gy++) {
      for (let gx = 1; gx < gw - 1; gx++) {
        let count = 0;
        for (let dy = -1; dy <= 1; dy++) {
          for (let dx = -1; dx <= 1; dx++) {
            count += rawFg[(gy + dy) * gw + (gx + dx)];
          }
        }
        if (count >= 5) fg[gy * gw + gx] = 1;
      }
    }

    // Connected components: pick component with maximum overlap with center 50%
    const labels = new Int32Array(gw * gh);
    let nextLabel = 1;
    const queue = new Int32Array(gw * gh);
    const cy0 = Math.floor(gh / 4),
      cy1 = Math.floor((3 * gh) / 4);
    const cx0 = Math.floor(gw / 4),
      cx1 = Math.floor((3 * gw) / 4);

    let bestLabel = 0;
    let bestCenterHits = 0;
    let bestArea = 0;
    let bestMinX = gw,
      bestMaxX = -1,
      bestMinY = gh,
      bestMaxY = -1;

    for (let sy = 0; sy < gh; sy++) {
      for (let sx = 0; sx < gw; sx++) {
        const start = sy * gw + sx;
        if (fg[start] === 0 || labels[start] !== 0) continue;

        const lbl = nextLabel++;
        labels[start] = lbl;
        let head = 0,
          tail = 0;
        queue[tail++] = start;

        let area = 0,
          centerHits = 0;
        let minX = gw,
          maxX = -1,
          minY = gh,
          maxY = -1;

        while (head < tail) {
          const idx = queue[head++];
          const gx = idx % gw;
          const gy = (idx - gx) / gw;
          area++;
          if (gx >= cx0 && gx < cx1 && gy >= cy0 && gy < cy1) centerHits++;
          if (gx < minX) minX = gx;
          if (gx > maxX) maxX = gx;
          if (gy < minY) minY = gy;
          if (gy > maxY) maxY = gy;

          for (let dy = -1; dy <= 1; dy++) {
            const ny = gy + dy;
            if (ny < 0 || ny >= gh) continue;
            for (let dx = -1; dx <= 1; dx++) {
              const nx = gx + dx;
              if (nx < 0 || nx >= gw) continue;
              const nIdx = ny * gw + nx;
              if (fg[nIdx] === 1 && labels[nIdx] === 0) {
                labels[nIdx] = lbl;
                queue[tail++] = nIdx;
              }
            }
          }
        }

        if (centerHits > bestCenterHits) {
          bestCenterHits = centerHits;
          bestLabel = lbl;
          bestArea = area;
          bestMinX = minX;
          bestMaxX = maxX;
          bestMinY = minY;
          bestMaxY = maxY;
        }
      }
    }

    if (bestLabel === 0) return null;
    const areaFrac = bestArea / (gw * gh);
    if (areaFrac < 0.12 || areaFrac > 0.80) return null;

    return {
      x_min: bestMinX * step,
      y_min: bestMinY * step,
      x_max: Math.min(imgWidth, (bestMaxX + 1) * step),
      y_max: Math.min(imgHeight, (bestMaxY + 1) * step),
    };
  }

  private solve3x3(aFlat: number[], bVec: number[]): number[] | null {
    const m = [
      [aFlat[0], aFlat[1], aFlat[2], bVec[0]],
      [aFlat[3], aFlat[4], aFlat[5], bVec[1]],
      [aFlat[6], aFlat[7], aFlat[8], bVec[2]],
    ];
    for (let col = 0; col < 3; col++) {
      let pivot = col;
      for (let r = col + 1; r < 3; r++) {
        if (Math.abs(m[r][col]) > Math.abs(m[pivot][col])) pivot = r;
      }
      if (Math.abs(m[pivot][col]) < 1e-9) return null;
      [m[col], m[pivot]] = [m[pivot], m[col]];
      const div = m[col][col];
      for (let j = col; j < 4; j++) m[col][j] /= div;
      for (let r = 0; r < 3; r++) {
        if (r === col) continue;
        const factor = m[r][col];
        for (let j = col; j < 4; j++) m[r][j] -= factor * m[col][j];
      }
    }
    return [m[0][3], m[1][3], m[2][3]];
  }

  private otsuFromHistogram(hist: Int32Array, total: number): number {
    if (total <= 0) return 40;
    let sum = 0;
    for (let t = 0; t < 256; t++) sum += t * hist[t];
    let sumB = 0,
      wB = 0,
      maxVar = 0,
      bestThresh = 40;
    for (let t = 0; t < 256; t++) {
      wB += hist[t];
      if (wB === 0) continue;
      const wF = total - wB;
      if (wF === 0) break;
      sumB += t * hist[t];
      const mB = sumB / wB;
      const mF = (sum - sumB) / wF;
      const varBetween = wB * wF * (mB - mF) * (mB - mF);
      if (varBetween > maxVar) {
        maxVar = varBetween;
        bestThresh = t;
      }
    }
    return bestThresh;
  }
}
