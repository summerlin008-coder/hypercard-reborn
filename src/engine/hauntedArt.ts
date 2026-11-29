import { atkinsonDither } from './dither';

export type HauntedSceneId =
  | 'gate'
  | 'foyer'
  | 'library'
  | 'cellar'
  | 'attic';

const artCache = new Map<HauntedSceneId, string>();

/**
 * Generates crisp 512x342 1-bit MacPaint-style procedural illustrations
 * for The Haunted Stack, finished with Bill Atkinson dithering.
 */
export function getHauntedCardBitmap(scene: HauntedSceneId): string | undefined {
  if (typeof document === 'undefined') return undefined;
  const cached = artCache.get(scene);
  if (cached) return cached;

  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 342;
  const ctx = canvas.getContext('2d');
  if (!ctx) return undefined;

  // White paper background
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, 512, 342);

  // Subtle sky/backdrop gradient for Atkinson dithering
  const grad = ctx.createLinearGradient(0, 0, 0, 220);
  grad.addColorStop(0, '#444444');
  grad.addColorStop(1, '#e8e8e8');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 220);

  ctx.strokeStyle = '#000000';
  ctx.fillStyle = '#000000';
  ctx.lineWidth = 2;

  if (scene === 'gate') {
    // Full moon
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(410, 64, 28, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Distant manor silhouette
    ctx.fillStyle = '#111111';
    ctx.fillRect(150, 95, 212, 110);
    // Gables & spire
    ctx.beginPath();
    ctx.moveTo(140, 95);
    ctx.lineTo(256, 36);
    ctx.lineTo(372, 95);
    ctx.closePath();
    ctx.fill();
    // Lit windows
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(185, 120, 22, 30);
    ctx.fillRect(245, 115, 22, 34);
    ctx.fillRect(305, 120, 22, 30);

    // Wrought-iron gate pillars
    ctx.fillStyle = '#222222';
    ctx.fillRect(58, 120, 32, 180);
    ctx.fillRect(422, 120, 32, 180);
    ctx.strokeStyle = '#000000';
    for (let x = 96; x <= 416; x += 20) {
      ctx.beginPath();
      ctx.moveTo(x, 145);
      ctx.lineTo(x, 295);
      ctx.stroke();
    }
  } else if (scene === 'foyer') {
    // Grand staircase
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, 512, 342);
    for (let i = 0; i < 9; i++) {
      const y = 260 - i * 20;
      const x = 130 + i * 12;
      const w = 252 - i * 24;
      ctx.fillStyle = i % 2 === 0 ? '#dddddd' : '#bbbbbb';
      ctx.fillRect(x, y, w, 20);
      ctx.strokeRect(x, y, w, 20);
    }
    // Chandelier
    ctx.beginPath();
    ctx.moveTo(256, 0);
    ctx.lineTo(256, 48);
    ctx.moveTo(206, 66);
    ctx.lineTo(306, 66);
    ctx.stroke();
  } else if (scene === 'library') {
    // Tall bookshelves
    ctx.fillStyle = '#f2f2f2';
    ctx.fillRect(0, 0, 512, 342);
    for (let bx = 28; bx <= 420; bx += 116) {
      ctx.strokeRect(bx, 28, 88, 250);
      for (let sy = 68; sy <= 248; sy += 45) {
        ctx.beginPath();
        ctx.moveTo(bx, sy);
        ctx.lineTo(bx + 88, sy);
        ctx.stroke();
        // Books
        for (let k = 6; k < 78; k += 12) {
          ctx.fillStyle = (k + sy) % 24 === 0 ? '#222222' : '#777777';
          ctx.fillRect(bx + k, sy - 30, 9, 30);
        }
      }
    }
  } else if (scene === 'cellar') {
    // Heavy arched cellar door
    ctx.fillStyle = '#333333';
    ctx.fillRect(0, 0, 512, 342);
    ctx.fillStyle = '#cccccc';
    ctx.beginPath();
    ctx.arc(256, 150, 90, Math.PI, 0);
    ctx.lineTo(346, 300);
    ctx.lineTo(166, 300);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Planks
    for (let x = 186; x < 340; x += 24) {
      ctx.beginPath();
      ctx.moveTo(x, 80);
      ctx.lineTo(x, 300);
      ctx.stroke();
    }
    // Iron ring
    ctx.beginPath();
    ctx.arc(312, 210, 10, 0, Math.PI * 2);
    ctx.stroke();
  } else if (scene === 'attic') {
    // Slanted attic rafters & cobweb
    ctx.fillStyle = '#222222';
    ctx.fillRect(0, 0, 512, 342);
    ctx.fillStyle = '#e5e5e5';
    ctx.beginPath();
    ctx.moveTo(256, 20);
    ctx.lineTo(480, 260);
    ctx.lineTo(32, 260);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Circular window
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(256, 120, 38, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Crossbars
    ctx.beginPath();
    ctx.moveTo(218, 120);
    ctx.lineTo(294, 120);
    ctx.moveTo(256, 82);
    ctx.lineTo(256, 158);
    ctx.stroke();
  }

  // Apply Bill Atkinson 1-bit dithering across the entire 512x342 canvas
  const imgData = ctx.getImageData(0, 0, 512, 342);
  atkinsonDither(imgData);
  ctx.putImageData(imgData, 0, 0);

  const dataUrl = canvas.toDataURL('image/png');
  artCache.set(scene, dataUrl);
  return dataUrl;
}
