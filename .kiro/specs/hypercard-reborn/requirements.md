# Requirements — HyperCard Reborn

## Functional Requirements
1. **HyperTalk Interpreter**
   - Must parse and execute multi-line HyperTalk scripts safely without `eval()` or `new Function()`.
   - Must support navigation (`go to card`, `go next`, `go prev`), field mutation (`put ... into field`, `add ... to field`), flag state (`set flag ... to ...`, `if flag ... is ... then ...`), UI feedback (`answer "..."`, `play beep`), and button visibility (`show button`, `hide button`).
2. **Card-Stack Studio UI**
   - Classic Macintosh menu bar with `File`, `Edit`, `Go`, `Tools`, `Stacks`, and `Theme` toggle.
   - **Browse Mode** for interacting with buttons and editable fields.
   - **Author Mode** for adding/deleting cards, adding/editing buttons and fields, and editing HyperTalk scripts.
3. **Built-in Stacks**
   - **The Haunted Stack**: 5-card Kiroween mystery adventure using flags, inventory, and HyperTalk scripts.
   - **HyperCalc 1987**: Working interactive calculator built purely with HyperTalk scripts.
   - **Blank Starter Stack**: Clean canvas for authoring and sharing.
4. **Import / Export**
   - Export/import stack as JSON file.
   - Export/import stack via shareable `#stack=...` URL hash.
5. **Themes**
   - `1987 Classic 1-Bit` and `Kiroween Midnight CRT`.
