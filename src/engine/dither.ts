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
export function atkinsonDither<T extends DitherableImageData>(imageData: T): T {
  const { width, height, data } = imageData;
  const lum = new Float32Array(width * height);

  for (let i = 0; i < width * height; i++) {
    const idx = i * 4;
    lum[i] = 0.299 * data[idx] + 0.587 * data[idx + 1] + 0.114 * data[idx + 2];
  }

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = y * width + x;
      const oldVal = lum[i];
      const newVal = oldVal >= 128 ? 255 : 0;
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
