# Technical Steering — HyperCard Reborn

## Architecture
- **Frontend**: React 18 + TypeScript + Vite (`base: './'` for GitHub Pages compatibility).
- **Testing**: Vitest for unit-testing the HyperTalk interpreter and stack state transitions.
- **Zero External Runtime Dependencies**: Pure React + CSS + Web Audio API (for `play beep`).

## Safe HyperTalk Subset Interpreter (`src/engine/hypertalk.ts`)
- **No `eval()` / `new Function()`**: Line-by-line lexer/parser/executor operating on an immutable-friendly `StackState`.
- **Supported Commands**:
  - `go to card <name|id>`
  - `go next` / `go prev`
  - `put <expr> into field <name>`
  - `add <num> to field <name>`
  - `set flag <name> to <val>`
  - `if flag <name> is <val> then <command>`
  - `answer "message"`
  - `play beep`
  - `show button <name>` / `hide button <name>`
- **Expression Evaluation**: Supports string literals (`"..."`), numeric literals, `field <name>` references, and simple arithmetic (`+`, `-`, `*`, `/`) without arbitrary code execution.

## State Serialization
- A `Stack` consists of `id`, `name`, `cards[]`, `flags` (key-value map), and `currentCardIndex`.
- Each `Card` has `id`, `name`, `fields[]`, and `buttons[]`.
- Stacks serialize to JSON and encode into URL hashes (`#stack=<base64-utf8>`) for instant sharing.
