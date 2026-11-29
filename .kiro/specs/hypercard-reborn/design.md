# Design — HyperCard Reborn

## Data Model (`src/types.ts`)
- `Stack`: `{ id, name, currentCardIndex, flags: Record<string, string>, cards: Card[] }`
- `Card`: `{ id, name, backgroundPattern?: string, fields: CardField[], buttons: CardButton[] }`
- `CardField`: `{ id, name, x, y, width, height, text, readOnly?: boolean }`
- `CardButton`: `{ id, name, label, x, y, width, height, script, visible: boolean }`

## Interpreter Pipeline (`src/engine/hypertalk.ts`)
1. Split script into trimmed non-empty lines, ignoring `--` comments.
2. Parse `if flag <name> is <val> then <rest>` recursively by checking `state.flags[name] === val` and executing `<rest>`.
3. Match each command against explicit, safe patterns and return a new `ExecutionResult` containing updated `Stack`, `dialogs: string[]`, and `beeps: number`.

## UI Architecture (`src/App.tsx`, `src/styles.css`)
- **MenuBar**: Top 1-bit bar with dropdowns and mode/theme toggles.
- **CardCanvas**: 640×420 classic HyperCard stage rendering fields and buttons at absolute `(x, y)` coordinates.
- **AuthorInspector**: Side panel visible in Author Mode to edit selected button/field properties and HyperTalk script.
- **AnswerModal**: Classic Mac alert dialog for `answer "..."` output.

## Museum-Grade Upgrades (Kiroween 2026)

- **1-Bit MacPaint Canvas & Bill Atkinson Dithering (`src/engine/dither.ts`, `src/components/PaintCanvas.tsx`)**:
  - `atkinsonDither(imageData)` performs authentic 1987 Bill Atkinson error-diffusion (distributing 6/8 of quantization error to 6 neighbors).
  - Interactive 512x342 canvas layer behind card buttons/fields with Pencil, Brush, Eraser, Line, Rectangle, Clear, and **Import & Atkinson-Dither Image** persisted as compact PNG dataURLs on `Card.bitmap`.
  - Procedural 1-bit retro illustrations (`src/engine/hauntedArt.ts`) pre-rendered for **The Haunted Stack**.
- **1987 Web Audio Retro Synth (`src/engine/audio.ts`)**:
  - Zero-dependency Web Audio synthesizer supporting `play beep`, `play click`, `play spooky`, `play fanfare`, and `play melody "C4 E4 G4"` in HyperTalk.
- **Visual Authoring, Storyboard Map & Live Trace (`src/components/StoryboardModal.tsx`, `src/App.tsx`)**:
  - Direct drag-to-reposition of buttons/fields on the 512x342 stage, side Inspector panel, live **HyperTalk Execution Trace** console, and **Storyboard Card Map** (`Go -> Card Map`).
