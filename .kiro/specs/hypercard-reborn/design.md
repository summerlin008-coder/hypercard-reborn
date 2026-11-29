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
