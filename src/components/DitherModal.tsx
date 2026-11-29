import React, { useEffect, useRef, useState } from 'react';
import { atkinsonDither, generateSampleImage, type DitherableImageData, type SampleImageId } from '../engine/dither';

interface DitherModalProps {
  onClose: () => void;
  onApply: (dataUrl: string) => void;
}

const WIDTH = 512;
const HEIGHT = 342;

export const DitherModal: React.FC<DitherModalProps> = ({ onClose, onApply }) => {
  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const [sourceImage, setSourceImage] = useState<DitherableImageData>(() =>
    generateSampleImage('haunted-castle', WIDTH, HEIGHT),
  );
  const [sourceLabel, setSourceLabel] = useState<string>('Haunted Moonlit Castle');
  const [threshold, setThreshold] = useState<number>(128);
  const [contrast, setContrast] = useState<number>(1.0);
  const [splitPct, setSplitPct] = useState<number>(50);
  const [isDraggingOver, setIsDraggingOver] = useState(false);

  const loadSample = (id: SampleImageId, label: string) => {
    setSourceImage(generateSampleImage(id, WIDTH, HEIGHT));
    setSourceLabel(label);
  };

  const loadFile = (file: File) => {
    if (!file.type.startsWith('image/')) return;
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const offscreen = document.createElement('canvas');
      offscreen.width = WIDTH;
      offscreen.height = HEIGHT;
      const ctx = offscreen.getContext('2d');
      if (ctx) {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, WIDTH, HEIGHT);
        const scale = Math.max(WIDTH / img.width, HEIGHT / img.height);
        const drawW = img.width * scale;
        const drawH = img.height * scale;
        ctx.drawImage(img, (WIDTH - drawW) / 2, (HEIGHT - drawH) / 2, drawW, drawH);
        const imgData = ctx.getImageData(0, 0, WIDTH, HEIGHT);
        setSourceImage({ width: WIDTH, height: HEIGHT, data: new Uint8ClampedArray(imgData.data) });
        setSourceLabel(file.name);
      }
      URL.revokeObjectURL(url);
    };
    img.src = url;
  };

  useEffect(() => {
    const canvas = previewCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dithered = atkinsonDither(
      {
        width: WIDTH,
        height: HEIGHT,
        data: new Uint8ClampedArray(sourceImage.data),
      },
      threshold,
      contrast,
    );

    const splitX = Math.round((splitPct / 100) * WIDTH);
    const combined = new ImageData(WIDTH, HEIGHT);
    for (let y = 0; y < HEIGHT; y++) {
      for (let x = 0; x < WIDTH; x++) {
        const idx = (y * WIDTH + x) * 4;
        const src = x < splitX ? sourceImage.data : dithered.data;
        combined.data[idx] = src[idx];
        combined.data[idx + 1] = src[idx + 1];
        combined.data[idx + 2] = src[idx + 2];
        combined.data[idx + 3] = 255;
      }
    }
    ctx.putImageData(combined, 0, 0);

    // Draw split divider line
    ctx.strokeStyle = '#ff6b1a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(splitX, 0);
    ctx.lineTo(splitX, HEIGHT);
    ctx.stroke();
  }, [sourceImage, threshold, contrast, splitPct]);

  const handleApply = () => {
    const offscreen = document.createElement('canvas');
    offscreen.width = WIDTH;
    offscreen.height = HEIGHT;
    const ctx = offscreen.getContext('2d');
    if (!ctx) return;

    const dithered = atkinsonDither(
      {
        width: WIDTH,
        height: HEIGHT,
        data: new Uint8ClampedArray(sourceImage.data),
      },
      threshold,
      contrast,
    );
    ctx.putImageData(new ImageData(new Uint8ClampedArray(dithered.data), WIDTH, HEIGHT), 0, 0);
    onApply(offscreen.toDataURL('image/png'));
    onClose();
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-window dither-modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-titlebar">
          <span>Photo-to-1987-Card Atkinson Dithering Studio</span>
          <button type="button" className="hc-btn" onClick={onClose}>
            ✕
          </button>
        </div>

        <div className="dither-body">
          <div className="dither-toolbar">
            <span className="dither-label">1-Click Samples:</span>
            <button
              type="button"
              className="hc-btn"
              onClick={() => loadSample('haunted-castle', 'Haunted Moonlit Castle')}
            >
              Haunted Moonlit Castle
            </button>
            <button
              type="button"
              className="hc-btn"
              onClick={() => loadSample('retro-portrait', '1987 Retro Mac Portrait')}
            >
              1987 Retro Mac Portrait
            </button>
            <label className="hc-btn dither-upload-btn">
              Upload PNG/JPG
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                hidden
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) loadFile(file);
                }}
              />
            </label>
          </div>

          <div
            className={`dither-preview-wrap ${isDraggingOver ? 'drag-over' : ''}`}
            onDragOver={(e) => {
              e.preventDefault();
              setIsDraggingOver(true);
            }}
            onDragLeave={() => setIsDraggingOver(false)}
            onDrop={(e) => {
              e.preventDefault();
              setIsDraggingOver(false);
              const file = e.dataTransfer.files?.[0];
              if (file) loadFile(file);
            }}
          >
            <canvas ref={previewCanvasRef} width={WIDTH} height={HEIGHT} className="dither-preview-canvas" />
            <div className="dither-split-badges">
              <span>Before ({sourceLabel})</span>
              <span>After (1-Bit Atkinson)</span>
            </div>
          </div>

          <div className="dither-controls">
            <label className="dither-slider-row">
              <span>Before / After Split: {splitPct}%</span>
              <input
                type="range"
                min={0}
                max={100}
                value={splitPct}
                onChange={(e) => setSplitPct(Number(e.target.value))}
              />
            </label>
            <label className="dither-slider-row">
              <span>Threshold: {threshold}</span>
              <input
                type="range"
                min={32}
                max={224}
                value={threshold}
                onChange={(e) => setThreshold(Number(e.target.value))}
              />
            </label>
            <label className="dither-slider-row">
              <span>Contrast: {contrast.toFixed(2)}×</span>
              <input
                type="range"
                min={0.5}
                max={2.0}
                step={0.05}
                value={contrast}
                onChange={(e) => setContrast(Number(e.target.value))}
              />
            </label>
          </div>

          <div className="dither-actions">
            <button type="button" className="hc-btn" onClick={onClose}>
              Cancel
            </button>
            <button type="button" className="hc-btn primary" onClick={handleApply}>
              Apply to Card Canvas
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
