import React, { useEffect, useRef, useState } from 'react';
import { atkinsonDither } from '../engine/dither';

export type PaintTool = 'select' | 'pencil' | 'brush' | 'eraser' | 'line' | 'rect';

interface PaintCanvasProps {
  bitmap?: string;
  active: boolean;
  tool: PaintTool;
  onSaveBitmap: (dataUrl: string) => void;
}

export const PaintCanvas: React.FC<PaintCanvasProps> = ({
  bitmap,
  active,
  tool,
  onSaveBitmap,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const snapshotRef = useRef<ImageData | null>(null);
  const startRef = useRef<{ x: number; y: number } | null>(null);
  const [drawing, setDrawing] = useState(false);

  useEffect(() => {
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
      };
      img.src = bitmap;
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

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!active || tool === 'select') return;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;

    canvas.setPointerCapture(e.pointerId);
    const pos = getCoords(e);
    startRef.current = pos;
    setDrawing(true);

    if (tool === 'line' || tool === 'rect') {
      snapshotRef.current = ctx.getImageData(0, 0, 512, 342);
      return;
    }

    ctx.fillStyle = tool === 'eraser' ? '#ffffff' : '#000000';
    const size = tool === 'pencil' ? 2 : tool === 'brush' ? 6 : 12;
    ctx.fillRect(pos.x - Math.floor(size / 2), pos.y - Math.floor(size / 2), size, size);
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
        ctx.strokeRect(startRef.current.x, startRef.current.y, w, h);
      }
      return;
    }

    ctx.strokeStyle = tool === 'eraser' ? '#ffffff' : '#000000';
    ctx.lineWidth = tool === 'pencil' ? 2 : tool === 'brush' ? 6 : 12;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(startRef.current.x, startRef.current.y);
    ctx.lineTo(pos.x, pos.y);
    ctx.stroke();
    startRef.current = pos;
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawing) return;
    const canvas = canvasRef.current;
    if (canvas) {
      canvas.releasePointerCapture(e.pointerId);
      onSaveBitmap(canvas.toDataURL('image/png'));
    }
    setDrawing(false);
    startRef.current = null;
    snapshotRef.current = null;
  };

  return (
    <canvas
      ref={canvasRef}
      width={512}
      height={342}
      className={`card-paint-canvas ${active && tool !== 'select' ? 'painting' : ''}`}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
    />
  );
};

export function ditherImageFileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read image file'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image file'));
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = 512;
        canvas.height = 342;
        const ctx = canvas.getContext('2d');
        if (!ctx) return reject(new Error('Canvas 2D unavailable'));
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, 512, 342);
        // Fit image preserving aspect ratio
        const scale = Math.min(512 / img.width, 342 / img.height);
        const w = Math.round(img.width * scale);
        const h = Math.round(img.height * scale);
        const x = Math.round((512 - w) / 2);
        const y = Math.round((342 - h) / 2);
        ctx.drawImage(img, x, y, w, h);
        const imageData = ctx.getImageData(0, 0, 512, 342);
        atkinsonDither(imageData);
        ctx.putImageData(imageData, 0, 0);
        resolve(canvas.toDataURL('image/png'));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}
