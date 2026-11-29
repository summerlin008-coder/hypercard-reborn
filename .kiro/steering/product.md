# Product Steering — HyperCard Reborn

## Vision
**HyperCard Reborn** resurrects Apple's iconic 1987 HyperCard for the modern web, built for the **Kiroween 2026 Hackathon (Resurrection Track)**. It brings back the magic of Bill Atkinson's card-stack authoring environment—where anyone can browse interactive stacks, inspect and edit buttons/fields/scripts, and share creations instantly via a URL hash or JSON file.

## Resurrection Track Fit
- **1987 Macintosh 1-Bit Aesthetic**: Crisp `#000000` on `#FFFFFF` (and `#F0F0F0` desktop patterns), Chicago-inspired pixel/system typography, classic window chrome with title-bar stripes, and tactile 1-bit buttons.
- **Kiroween Midnight CRT Theme**: A toggleable haunted phosphor-green / amber-glow CRT mode (`#0d1117` / `#39ff14`) that reimagines HyperCard as a late-night Halloween terminal.
- **Instant Authoring**: Seamless toggle between **Browse Mode** (play/use stacks) and **Author Mode** (add cards, buttons, fields, and edit HyperTalk scripts live).

## UX Principles
1. **Zero-Friction Play & Authoring**: No login, no backend, no build step for end-users.
2. **Safe by Design**: HyperTalk scripts run in a 100% sandboxed interpreter—never `eval()` or `new Function()`.
3. **Portable Stacks**: Every stack serializes cleanly to JSON and compresses/encodes into `#stack=...` URL hashes for one-click sharing.
