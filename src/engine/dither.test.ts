import { describe, expect, it } from 'vitest';
import { atkinsonDither } from './dither';

function makeImageData(width: number, height: number, fill: [number, number, number, number]) {
  const data = new Uint8ClampedArray(width * height * 4);
  for (let i = 0; i < width * height; i++) {
    data[i * 4] = fill[0];
    data[i * 4 + 1] = fill[1];
    data[i * 4 + 2] = fill[2];
    data[i * 4 + 3] = fill[3];
  }
  return { width, height, data };
}

describe('atkinsonDither', () => {
  it('outputs strictly 1-bit black (0) or white (255) pixels while preserving alpha', () => {
    const img = makeImageData(8, 8, [120, 120, 120, 200]);
    atkinsonDither(img);

    for (let i = 0; i < img.width * img.height; i++) {
      const r = img.data[i * 4];
      const g = img.data[i * 4 + 1];
      const b = img.data[i * 4 + 2];
      const a = img.data[i * 4 + 3];
      expect(r === 0 || r === 255).toBe(true);
      expect(g).toBe(r);
      expect(b).toBe(r);
      expect(a).toBe(200);
    }
  });

  it('keeps pure white and pure black images unchanged', () => {
    const white = makeImageData(4, 4, [255, 255, 255, 255]);
    atkinsonDither(white);
    expect(Array.from(white.data).every((v) => v === 255)).toBe(true);

    const black = makeImageData(4, 4, [0, 0, 0, 255]);
    atkinsonDither(black);
    for (let i = 0; i < 16; i++) {
      expect(black.data[i * 4]).toBe(0);
      expect(black.data[i * 4 + 3]).toBe(255);
    }
  });

  it('diffuses error across mid-gray pixels to create a dither pattern', () => {
    const gray = makeImageData(8, 8, [127, 127, 127, 255]);
    atkinsonDither(gray);

    let blackCount = 0;
    let whiteCount = 0;
    for (let i = 0; i < 64; i++) {
      if (gray.data[i * 4] === 0) blackCount++;
      else whiteCount++;
    }
    expect(blackCount).toBeGreaterThan(0);
    expect(whiteCount).toBeGreaterThan(0);
  });
});

import { generateSampleImage } from './dither';

describe('atkinsonDither v3 threshold, contrast, and samples', () => {
  it('respects custom threshold values', () => {
    const buf = {
      width: 2,
      height: 1,
      data: new Uint8ClampedArray([100, 100, 100, 255, 100, 100, 100, 255]),
    };
    atkinsonDither(buf, 80, 1.0);
    expect(buf.data[0]).toBe(255);
  });

  it('generates deterministic 512x342 procedural sample images', () => {
    const castle = generateSampleImage('haunted-castle');
    const portrait = generateSampleImage('retro-portrait');
    expect(castle.width).toBe(512);
    expect(castle.height).toBe(342);
    expect(castle.data.length).toBe(512 * 342 * 4);
    expect(portrait.data.length).toBe(512 * 342 * 4);
  });
});
