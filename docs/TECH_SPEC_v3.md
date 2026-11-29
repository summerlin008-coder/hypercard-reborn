# Technical Specification — HyperCard Reborn v3

## 1. Atkinson Dithering Pipeline (`src/engine/dither.ts`, `src/components/DitherModal.tsx`)
- **Pure Engine**: `atkinsonDither(rgba, width, height, threshold = 128, contrast = 1.0)` converts RGBA pixel data to luminance, applies contrast adjustment around 128, thresholds against `threshold`, and diffuses 1/8 of the quantization error to the 6 Atkinson neighbors `(x+1,y), (x+2,y), (x-1,y+1), (x,y+1), (x+1,y+1), (x,y+2)`.
- **Procedural Samples**: Two deterministic 512×342 grayscale generators (`haunted-castle`, `retro-portrait`) produce `ImageData` directly in-memory with zero external network dependencies.
- **Modal UI**: `DitherModal.tsx` renders a 512×342 preview canvas with an interactive Before/After split-screen divider, threshold (32–224) and contrast (0.5–2.0) sliders, drag-and-drop/file upload, and an **Apply to Card Canvas** action that encodes the dithered bitmap as a PNG data URL (`card.bitmap`).

## 2. PaintCanvas Undo/Redo & 1-Bit Pattern Brushes (`src/components/PaintCanvas.tsx`)
- **Undo/Redo Stack**: Maintains up to 20 `ImageData` snapshots in a ref-backed history array with an index pointer. Every completed stroke/shape/fill/clear pushes a snapshot; `Undo` and `Redo` restore snapshots and sync `onChange(dataUrl)`.
- **1-Bit Fill Patterns**: `PatternId = 'solid' | 'checker' | 'hstripes' | 'brick'`. A deterministic `isPatternPixel(x, y, pattern)` helper gates pixel writes for `brush` and `rect` tools, preserving crisp 1-bit MacPaint texture.

## 3. HyperTalk Snippet Insertion (`src/App.tsx`)
- **Snippet Palette**: Compact button row in the Author Inspector (`Go Next`, `Go To Card`, `Answer Dialog`, `Play Spooky`, `Play Melody`, `If Flag`) that appends or inserts well-formed HyperTalk handlers/statements into the selected object's script.

## 4. SVG Storyboard Link Graph (`src/engine/hypertalk.ts`, `src/components/StoryboardModal.tsx`)
- **Link Extraction**: `extractCardLinks(cards)` parses `on mouseUp` / card scripts for `go next`, `go prev`, `go to card "Name"`, and `go to card <index>` (case-insensitive, safe regex/line scan, zero `eval`) and returns directed edges `{ fromIndex, toIndex, label }`.
- **SVG Graph**: `StoryboardModal.tsx` lays out card nodes in a responsive horizontal/grid SVG with `<defs><marker id="arrowhead">` directed paths between linked cards, positioned above the clickable card thumbnail grid.

## 5. Test Plan
- `src/engine/dither.test.ts`: Verify `atkinsonDither` output dimensions, pure 1-bit black/white values, and `threshold` / `contrast` parameter effects.
- `src/engine/hypertalk.test.ts`: Verify `extractCardLinks()` for `go next`, `go prev`, `go to card "Name"`, and `go to card <N>`.
- Run `npm test` (Vitest) and `npm run build` (`tsc -b && vite build`).
