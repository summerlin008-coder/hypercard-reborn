# Product Requirements Document — HyperCard Reborn v3 (Kiroween 2026 Resurrection Edition)

## 1. Resurrection Track Strategy
HyperCard Reborn resurrects Apple's 1987 HyperCard for the modern web with authentic 512×342 1-bit aesthetics, a safe sandboxed HyperTalk interpreter (zero `eval()` / `new Function()`), MacPaint-inspired bitmap authoring, and dual themes (**1987 Classic 1-Bit** and **Kiroween Midnight CRT**).

v3 elevates the experience from a nostalgic demo to an **award-grade creative studio**:
- **1-Click Photo-to-1987-Card**: Anyone can turn a modern photo—or built-in procedural samples—into crisp Atkinson-dithered 1-bit HyperCard art.
- **Pro Studio Authoring**: Bitmap Undo/Redo, classic 1-bit fill patterns, 1-click HyperTalk snippet insertion, and a live SVG Storyboard node-link graph.
- **Zero-Friction Judging**: Instant 1280×900 desktop studio fit with zero clipping, plus built-in procedural sample images so judges can test Atkinson dithering in one click.

## 2. Target User Journeys
1. **The Judge / Explorer**: Opens the app in 1280×900, switches between Classic 1-Bit and Kiroween Midnight CRT, opens **Dither Img** (or `Tools -> Photo Dither Studio...`), clicks a built-in sample ("Haunted Moonlit Castle" or "1987 Retro Mac Portrait"), drags the Before/After split slider and Threshold slider, and clicks **Apply to Card Canvas**.
2. **The Retro Author**: Selects a 1-bit pattern (Solid, Checkerboard, Horizontal Stripes, Brick), paints on the 512×342 canvas with Undo/Redo safety, inserts HyperTalk snippets (`Go Next`, `Answer Dialog`, `Play Spooky`, etc.) in the Inspector, and inspects card navigation in the **Storyboard** SVG node-link graph.

## 3. v3 Feature Acceptance Criteria
- **Atkinson Dithering Studio (`DitherModal.tsx`)**:
  - Accessible from MacPaint toolbar (`Dither Img`) and `Tools -> Photo Dither Studio...`.
  - Includes 2 built-in procedural grayscale samples + drag-and-drop / file upload for PNG/JPG.
  - Real-time Before/After split comparison slider + Threshold/Contrast slider.
  - One-click **Apply to Card Canvas** writes 512×342 1-bit bitmap to the active card.
- **Pro Studio Authoring Polish**:
  - PaintCanvas Undo/Redo stack (up to 20 snapshots) with `Undo` / `Redo` buttons.
  - 1-bit fill patterns: `solid`, `checker`, `hstripes`, `brick` for Brush and Rect tools.
  - HyperTalk Snippet Palette in Author Inspector (`Go Next`, `Go To Card`, `Answer Dialog`, `Play Spooky`, `Play Melody`, `If Flag`).
  - Storyboard Card Map (`StoryboardModal.tsx`) with an SVG directed node-link graph of `go to card` / `go next` links above clickable card thumbnails.
- **Visual & Layout Quality Bar**:
  - Clean 3-column Author studio at 1280×900 (Tools left, 512×342 Card center, Inspector right, Trace bar underneath) with zero horizontal overflow or clipping in both themes.
