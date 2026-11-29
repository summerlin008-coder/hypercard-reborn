export interface DitherableImageData {
  width: number;
  height: number;
  data: Uint8ClampedArray;
}

/**
 * Applies Bill Atkinson's 1-bit error-diffusion dithering algorithm in-place
 * on an ImageData-compatible buffer.
 *
 * Atkinson dithering diffuses 6/8 (75%) of the quantization error to 6 neighbors
 * (1/8 each), producing the high-contrast, crisp 1-bit Macintosh aesthetic.
 */
export function atkinsonDither<T extends DitherableImageData>(
  imageData: T,
  threshold = 128,
  contrast = 1.0,
): T {
  const { width, height, data } = imageData;
  const lum = new Float32Array(width * height);

  for (let i = 0; i < width * height; i++) {
    const idx = i * 4;
    const raw = 0.299 * data[idx] + 0.587 * data[idx + 1] + 0.114 * data[idx + 2];
    lum[i] = Math.max(0, Math.min(255, (raw - 128) * contrast + 128));
  }

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = y * width + x;
      const oldVal = lum[i];
      const newVal = oldVal >= threshold ? 255 : 0;
      const err = (oldVal - newVal) / 8;

      const idx = i * 4;
      data[idx] = newVal;
      data[idx + 1] = newVal;
      data[idx + 2] = newVal;

      if (x + 1 < width) lum[i + 1] += err;
      if (x + 2 < width) lum[i + 2] += err;
      if (y + 1 < height) {
        const row1 = (y + 1) * width;
        if (x - 1 >= 0) lum[row1 + x - 1] += err;
        lum[row1 + x] += err;
        if (x + 1 < width) lum[row1 + x + 1] += err;
      }
      if (y + 2 < height) {
        lum[(y + 2) * width + x] += err;
      }
    }
  }

  return imageData;
}

export type SampleImageId = 'haunted-castle' | 'retro-portrait';

/**
 * Generates a deterministic 512x342 grayscale RGBA buffer for one-click
 * Atkinson dithering demos without requiring an external file upload.
 */
export function generateSampleImage(
  id: SampleImageId,
  width = 512,
  height = 342,
): DitherableImageData {
  const data = new Uint8ClampedArray(width * height * 4);

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      let v = 128;
      if (id === 'haunted-castle') {
        // Moonlit sky gradient + full moon + castle silhouette + mist
        const sky = 30 + (y / height) * 90;
        const dx = x - 390;
        const dy = y - 78;
        const moonDist = Math.sqrt(dx * dx + dy * dy);
        const moon = moonDist < 42 ? 235 - (moonDist / 42) * 30 : 0;
        const hillY = 235 + Math.sin(x * 0.015) * 18;
        const inCastle =
          (x > 145 && x < 315 && y > 150 && y < hillY) ||
          (x > 160 && x < 195 && y > 105 && y < 155) ||
          (x > 265 && x < 300 && y > 110 && y < 155) ||
          (x > 210 && x < 250 && y > 88 && y < 155);
        const windowLit =
          (x > 172 && x < 183 && y > 122 && y < 138) ||
          (x > 224 && x < 236 && y > 110 && y < 130) ||
          (x > 276 && x < 288 && y > 125 && y < 140);
        const mist = y > 230 ? Math.sin(x * 0.04 + y * 0.1) * 28 + 110 : 0;
        v = windowLit ? 230 : inCastle ? 22 : y > hillY ? 35 + mist * 0.45 : Math.max(sky, moon);
      } else {
        // 1987 Retro Mac Portrait: soft studio radial + head/shoulders + glasses
        const cx = width / 2;
        const cy = height / 2 - 12;
        const bg = 200 - Math.min(140, Math.hypot(x - cx, y - cy) * 0.55);
        const headDist = Math.hypot((x - cx) / 74, (y - cy) / 92);
        const shoulders = y > cy + 88 && Math.abs(x - cx) < 135 - (y - (cy + 88)) * 0.2;
        const glasses =
          (Math.abs(y - (cy - 12)) < 14 && (Math.abs(x - (cx - 28)) < 20 || Math.abs(x - (cx + 28)) < 20));
        const hair = headDist < 1.05 && y < cy - 28;
        v = hair ? 35 : glasses ? 50 : headDist < 1 ? 195 - headDist * 55 : shoulders ? 65 : bg;
      }

      const clamped = Math.max(0, Math.min(255, Math.round(v)));
      const idx = (y * width + x) * 4;
      data[idx] = clamped;
      data[idx + 1] = clamped;
      data[idx + 2] = clamped;
      data[idx + 3] = 255;
    }
  }

  return { width, height, data };
}
