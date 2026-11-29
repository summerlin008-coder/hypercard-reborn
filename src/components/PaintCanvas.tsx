import React, { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { atkinsonDither } from '../engine/dither';

export type PaintTool = 'select' | 'pencil' | 'brush' | 'eraser' | 'line' | 'rect';
export type PaintPattern = 'solid' | 'checker' | 'hstripes' | 'brick';

export interface PaintCanvasHandle {
  undo: () => void;
  redo: () => void;
}

interface PaintCanvasProps {
  bitmap?: string;
  active: boolean;
  tool: PaintTool;
  pattern: PaintPattern;
  onSaveBitmap: (dataUrl: string) => void;
  onHistoryChange?: (canUndo: boolean, canRedo: boolean) => void;
}

const MAX_HISTORY = 20;

function isPatternPixel(x: number, y: number, pattern: PaintPattern): boolean {
  if (pattern === 'solid') return true;
  if (pattern === 'checker') return (x + y) % 2 === 0;
  if (pattern === 'hstripes') return y % 2 === 0;
  // brick
  const row = Math.floor(y / 4);
  const offset = (row % 2) * 4;
  return y % 4 === 0 || (x + offset) % 8 === 0;
}

function fillPatternRect(
  ctx: CanvasRenderingContext2D,
  x0: number,
  y0: number,
  w: number,
  h: number,
  pattern: PaintPattern,
) {
  const rx = Math.max(0, Math.min(x0, x0 + w));
  const ry = Math.max(0, Math.min(y0, y0 + h));
  const rw = Math.min(512 - rx, Math.abs(w));
  const rh = Math.min(342 - ry, Math.abs(h));
  if (rw <= 0 || rh <= 0) return;

  if (pattern === 'solid') {
    ctx.fillStyle = '#000000';
    ctx.fillRect(rx, ry, rw, rh);
    return;
  }

  ctx.fillStyle = '#000000';
  for (let py = ry; py < ry + rh; py++) {
    for (let px = rx; px < rx + rw; px++) {
      if (isPatternPixel(px, py, pattern)) {
        ctx.fillRect(px, py, 1, 1);
      }
    }
  }
}

export const PaintCanvas = forwardRef<PaintCanvasHandle, PaintCanvasProps>(
  ({ bitmap, active, tool, pattern, onSaveBitmap, onHistoryChange }, ref) => {
    const canvasRef = useRef<HTMLCanvasElement | null>(null);
    const snapshotRef = useRef<ImageData | null>(null);
    const startRef = useRef<{ x: number; y: number } | null>(null);
    const lastPtRef = useRef<{ x: number; y: number } | null>(null);
    const historyRef = useRef<ImageData[]>([]);
    const historyIdxRef = useRef<number>(-1);
    const lastSavedBitmapRef = useRef<string | undefined>(undefined);
    const [drawing, setDrawing] = useState(false);

    const notifyHistory = () => {
      onHistoryChange?.(historyIdxRef.current > 0, historyIdxRef.current < historyRef.current.length - 1);
    };

    const pushHistory = (ctx: CanvasRenderingContext2D) => {
      const snap = ctx.getImageData(0, 0, 512, 342);
      const next = historyRef.current.slice(0, historyIdxRef.current + 1);
      next.push(snap);
      if (next.length > MAX_HISTORY) {
        next.shift();
      }
      historyRef.current = next;
      historyIdxRef.current = next.length - 1;
      notifyHistory();
    };

    useImperativeHandle(ref, () => ({
      undo: () => {
        const canvas = canvasRef.current;
        const ctx = canvas?.getContext('2d');
        if (!canvas || !ctx || historyIdxRef.current <= 0) return;
        historyIdxRef.current -= 1;
        ctx.putImageData(historyRef.current[historyIdxRef.current], 0, 0);
        notifyHistory();
        const dataUrl = canvas.toDataURL('image/png');
        lastSavedBitmapRef.current = dataUrl;
        onSaveBitmap(dataUrl);
      },
      redo: () => {
        const canvas = canvasRef.current;
        const ctx = canvas?.getContext('2d');
        if (!canvas || !ctx || historyIdxRef.current >= historyRef.current.length - 1) return;
        historyIdxRef.current += 1;
        ctx.putImageData(historyRef.current[historyIdxRef.current], 0, 0);
        notifyHistory();
        const dataUrl = canvas.toDataURL('image/png');
        lastSavedBitmapRef.current = dataUrl;
        onSaveBitmap(dataUrl);
      },
    }));

    useEffect(() => {
      if (bitmap && bitmap === lastSavedBitmapRef.current) {
        return;
      }

      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, 512, 342);

      if (bitmap) {
        const img = new Image();
        img.onload = () => {
          ctx.drawImage(img, 0, 0, 512, 342);
          historyRef.current = [ctx.getImageData(0, 0, 512, 342)];
          historyIdxRef.current = 0;
          notifyHistory();
        };
        img.src = bitmap;
      } else {
        historyRef.current = [ctx.getImageData(0, 0, 512, 342)];
        historyIdxRef.current = 0;
        notifyHistory();
      }
    }, [bitmap]);

    const getCoords = (e: React.PointerEvent<HTMLCanvasElement>) => {
      const canvas = canvasRef.current!;
      const rect = canvas.getBoundingClientRect();
      const scaleX = 512 / rect.width;
      const scaleY = 342 / rect.height;
      return {
        x: Math.round((e.clientX - rect.left) * scaleX),
        y: Math.round((e.clientY - rect.top) * scaleY),
      };
    };

    const stampTool = (ctx: CanvasRenderingContext2D, x: number, y: number) => {
      if (tool === 'eraser') {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(x - 6, y - 6, 12, 12);
      } else if (tool === 'pencil') {
        ctx.fillStyle = '#000000';
        ctx.fillRect(x - 1, y - 1, 2, 2);
      } else {
        fillPatternRect(ctx, x - 3, y - 3, 6, 6, pattern);
      }
    };

    const drawBresenhamLine = (
      ctx: CanvasRenderingContext2D,
      x0: number,
      y0: number,
      x1: number,
      y1: number
    ) => {
      let cx = x0;
      let cy = y0;
      const dx = Math.abs(x1 - x0);
      const dy = Math.abs(y1 - y0);
      const sx = x0 < x1 ? 1 : -1;
      const sy = y0 < y1 ? 1 : -1;
      let err = dx - dy;

      while (true) {
        stampTool(ctx, cx, cy);
        if (cx === x1 && cy === y1) break;
        const e2 = 2 * err;
        if (e2 > -dy) {
          err -= dy;
          cx += sx;
        }
        if (e2 < dx) {
          err += dx;
          cy += sy;
        }
      }
    };

    const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
      if (!active || tool === 'select') return;
      const canvas = canvasRef.current;
      const ctx = canvas?.getContext('2d');
      if (!canvas || !ctx) return;

      canvas.setPointerCapture(e.pointerId);
      const pos = getCoords(e);
      startRef.current = pos;
      lastPtRef.current = pos;
      setDrawing(true);

      if (tool === 'line' || tool === 'rect') {
        snapshotRef.current = ctx.getImageData(0, 0, 512, 342);
        return;
      }

      stampTool(ctx, pos.x, pos.y);
    };

    const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
      if (!drawing || !active || tool === 'select') return;
      const canvas = canvasRef.current;
      const ctx = canvas?.getContext('2d');
      if (!canvas || !ctx || !startRef.current) return;

      const pos = getCoords(e);

      if (tool === 'line' || tool === 'rect') {
        if (snapshotRef.current) {
          ctx.putImageData(snapshotRef.current, 0, 0);
        }
        ctx.strokeStyle = '#000000';
        ctx.lineWidth = 2;
        if (tool === 'line') {
          ctx.beginPath();
          ctx.moveTo(startRef.current.x, startRef.current.y);
          ctx.lineTo(pos.x, pos.y);
          ctx.stroke();
        } else {
          const w = pos.x - startRef.current.x;
          const h = pos.y - startRef.current.y;
          if (pattern === 'solid') {
            ctx.strokeRect(startRef.current.x, startRef.current.y, w, h);
          } else {
            fillPatternRect(ctx, startRef.current.x, startRef.current.y, w, h, pattern);
            ctx.strokeRect(startRef.current.x, startRef.current.y, w, h);
          }
        }
        return;
      }

      const prev = lastPtRef.current ?? pos;
      drawBresenhamLine(ctx, prev.x, prev.y, pos.x, pos.y);
      lastPtRef.current = pos;
    };

    const commitCanvas = () => {
      const canvas = canvasRef.current;
      const ctx = canvas?.getContext('2d');
      if (!canvas || !ctx) return;

      const imgData = ctx.getImageData(0, 0, 512, 342);
      atkinsonDither(imgData);
      ctx.putImageData(imgData, 0, 0);
      pushHistory(ctx);
      const dataUrl = canvas.toDataURL('image/png');
      lastSavedBitmapRef.current = dataUrl;
      onSaveBitmap(dataUrl);
    };

    const handlePointerUp = () => {
      if (!drawing) return;
      setDrawing(false);
      startRef.current = null;
      snapshotRef.current = null;
      commitCanvas();
    };

    return (
      <canvas
        ref={canvasRef}
        width={512}
        height={342}
        className={`paint-canvas ${active && tool !== 'select' ? 'paint-active' : ''}`}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
      />
    );
  },
);
