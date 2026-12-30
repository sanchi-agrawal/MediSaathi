// Photo quality checks that run on the phone before upload. Pure functions on a
// grayscale image, so they can be unit-tested in Node. The result is only a
// suggestion to retake: the user can always use the photo anyway.

export type QualityIssue = 'blurry' | 'glare';

export interface QualityReport {
  /** 0 (sharp) … 1 (very blurry). Null when the image has too little detail to judge. */
  blur: number | null;
  /** Share of the image covered by blown-out patches, 0 … 1. */
  glare: number;
  issues: QualityIssue[];
}

/** Calibrated on fictional prescriptions, photographed and with synthetic blur and glare (see docs/photo-quality/README.md). */
export const BLUR_LIMIT = 0.45;
/** One fully blown-out tile of the 12 × 12 grid. */
export const GLARE_LIMIT = 1 / 144;
const CLIPPED = 250;
const BLUR_TAPS = 9;

/** RGBA bytes -> one luma byte per pixel. */
export function toGray(rgba: Uint8Array, width: number, height: number): Uint8Array {
  const gray = new Uint8Array(width * height);
  for (let i = 0, p = 0; i < gray.length; i++, p += 4) {
    gray[i] = (rgba[p] * 299 + rgba[p + 1] * 587 + rgba[p + 2] * 114) / 1000;
  }
  return gray;
}

/**
 * Re-blur metric (Crété-Roffet et al., 2007): blur the image again and measure how
 * much edge contrast is lost. A sharp photo loses a lot; a blurry one loses little.
 * Unlike raw edge strength, this doesn't depend on how much writing is on the page.
 */
export function blurScore(gray: Uint8Array, width: number, height: number): number | null {
  if (width < BLUR_TAPS * 2 || height < BLUR_TAPS * 2) return null;
  const half = (BLUR_TAPS - 1) / 2;
  const at = (x: number, y: number) => gray[y * width + x];
  // Box-blurred copies along each direction.
  const blurH = new Float32Array(width * height);
  const blurV = new Float32Array(width * height);
  for (let y = 0; y < height; y++) {
    for (let x = half; x < width - half; x++) {
      let sum = 0;
      for (let k = -half; k <= half; k++) sum += at(x + k, y);
      blurH[y * width + x] = sum / BLUR_TAPS;
    }
  }
  for (let x = 0; x < width; x++) {
    for (let y = half; y < height - half; y++) {
      let sum = 0;
      for (let k = -half; k <= half; k++) sum += at(x, y + k);
      blurV[y * width + x] = sum / BLUR_TAPS;
    }
  }
  let original = 0;
  let kept = 0;
  for (let y = half + 1; y < height - half; y++) {
    for (let x = half + 1; x < width - half; x++) {
      const i = y * width + x;
      const dh = Math.abs(gray[i] - gray[i - 1]);
      const dv = Math.abs(gray[i] - gray[i - width]);
      const bh = Math.abs(blurH[i] - blurH[i - 1]);
      const bv = Math.abs(blurV[i] - blurV[i - width]);
      original += dh + dv;
      kept += Math.max(0, dh - bh) + Math.max(0, dv - bv);
    }
  }
  const pixels = (height - 2 * half - 1) * (width - 2 * half - 1);
  // A blank or nearly uniform picture has nothing to judge.
  if (original / pixels < 0.5) return null;
  return (original - kept) / original;
}

/**
 * Glare: blown-out patches on a page that is otherwise not white. A clean scan or
 * screenshot (mostly pure white) is not glare, so it's left alone.
 */
export function glareFraction(gray: Uint8Array, width: number, height: number): number {
  const GRID = 12;
  const tileW = Math.floor(width / GRID);
  const tileH = Math.floor(height / GRID);
  if (tileW < 2 || tileH < 2) return 0;
  const notClipped: number[] = [];
  let clippedTiles = 0;
  for (let ty = 0; ty < GRID; ty++) {
    for (let tx = 0; tx < GRID; tx++) {
      let clipped = 0;
      for (let y = ty * tileH; y < (ty + 1) * tileH; y++) {
        for (let x = tx * tileW; x < (tx + 1) * tileW; x++) {
          const v = gray[y * width + x];
          if (v >= CLIPPED) clipped++;
          else if ((x + y) % 7 === 0) notClipped.push(v);
        }
      }
      if (clipped > tileW * tileH * 0.6) clippedTiles++;
    }
  }
  const share = clippedTiles / (GRID * GRID);
  if (share > 0.5 || notClipped.length === 0) return 0; // a white scan, not glare
  notClipped.sort((a, b) => a - b);
  const paper = notClipped[Math.floor(notClipped.length * 0.75)];
  // On a bright page the paper itself is near white; a patch there isn't distinguishable glare.
  if (paper >= 238) return 0;
  return share;
}

export function assessQuality(gray: Uint8Array, width: number, height: number): QualityReport {
  const blur = blurScore(gray, width, height);
  const glare = glareFraction(gray, width, height);
  const issues: QualityIssue[] = [];
  if (blur !== null && blur > BLUR_LIMIT) issues.push('blurry');
  if (glare >= GLARE_LIMIT) issues.push('glare');
  return { blur, glare, issues };
}
