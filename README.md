# HyperCard Reborn

**Kiroween 2026 Hackathon — Resurrection Track**

HyperCard Reborn resurrects Apple's 1987 HyperCard as a modern, zero-backend, browser-based interactive card-stack studio. Built with Vite, React, TypeScript, and Vitest, it pairs an authentic **1987 Classic 1-Bit** Macintosh interface with a toggleable **Kiroween Midnight CRT** theme.

## Features
- **Safe HyperTalk Subset Interpreter** (`src/engine/hypertalk.ts`): Zero `eval()` or `new Function()`. Supports `go to card`, `go next`, `go prev`, `put ... into field`, `add ... to field`, `set flag ... to ...`, `if flag ... is ... then ...`, `answer "..."`, `play beep`, `show button`, and `hide button`.
- **Browse & Author Modes**: Play stacks in Browse Mode or switch to Author Mode to add cards, buttons, fields, and edit HyperTalk scripts live.
- **3 Built-in Playable Stacks**:
  1. **The Haunted Stack** — A 5-card Kiroween mystery adventure using flags, inventory, and HyperTalk scripts.
  2. **HyperCalc 1987** — A working calculator built purely with HyperTalk scripts.
  3. **Blank Starter Stack** — A clean canvas for authoring and sharing.
- **Shareable Stacks**: Export/import stacks as JSON files or shareable `#stack=...` URL hashes.

## Kiro Spec-Driven Workflow
This repository includes a complete `.kiro/` directory:
- `.kiro/steering/product.md` & `.kiro/steering/tech.md`
- `.kiro/specs/hypercard-reborn/` (`requirements.md`, `design.md`, `tasks.md`)
- `.kiro/hooks/test-on-save.kiro.hook` (runs `npm test` on `src/` edits)

## Local Development & Build
```bash
npm install
npm test
npm run build
```

`vite.config.ts` sets `base: './'` so the `dist/` output deploys cleanly to GitHub Pages.

## Kiroween 2026 Studio Features

- **512×342 1-Bit MacPaint Canvas & Bill Atkinson Dithering**: Draw directly on cards in Author Mode or import any PNG/JPG to convert it into crisp 1987 1-bit art via `atkinsonDither(imageData)`.
- **1987 Web Audio Retro Synth**: Zero-MP3 synthesized chimes (`play beep`), tactile clicks (`play click`), haunted organ chords (`play spooky`), victory fanfares (`play fanfare`), and `play melody "C4 E4 G4"`.
- **Visual Authoring + Storyboard Map + Live Trace**: Drag buttons and fields on the 512×342 stage, inspect properties, view the **Storyboard Card Map** (`Go -> Card Map`), and debug with the live **HyperTalk Execution Trace** console.
