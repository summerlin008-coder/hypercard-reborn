import React, { useEffect, useRef, useState } from 'react';
import { DitherModal } from './components/DitherModal';
import { PaintCanvas, PaintCanvasHandle, PaintPattern, PaintTool } from './components/PaintCanvas';
import { StoryboardModal } from './components/StoryboardModal';
import { BUILT_IN_STACKS, createHauntedStack } from './data/stacks';
import { playClick, playSoundEffect } from './engine/audio';
import { executeHyperTalk } from './engine/hypertalk';
import { CardButton, CardField, Stack, StudioMode, ThemeMode } from './types';
import { decodeStackFromHash, encodeStackToHash } from './utils/storage';

type Selection =
  | { type: 'button'; id: string }
  | { type: 'field'; id: string }
  | null;

export default function App() {
  const [stack, setStack] = useState<Stack>(() => {
    const fromHash = decodeStackFromHash(window.location.hash);
    return fromHash ?? createHauntedStack();
  });
  const [theme, setTheme] = useState<ThemeMode>('classic');
  const [mode, setMode] = useState<StudioMode>('browse');
  const [openMenu, setOpenMenu] = useState<string | null>(null);
  const [selection, setSelection] = useState<Selection>(null);
  const [dialogs, setDialogs] = useState<string[]>([]);
  const [statusMsg, setStatusMsg] = useState<string>('Ready');
  const [paintTool, setPaintTool] = useState<PaintTool>('select');
  const [paintPattern, setPaintPattern] = useState<PaintPattern>('solid');
  const [canUndo, setCanUndo] = useState<boolean>(false);
  const [canRedo, setCanRedo] = useState<boolean>(false);
  const [showDitherModal, setShowDitherModal] = useState<boolean>(false);
  const [showStoryboard, setShowStoryboard] = useState<boolean>(false);
  const paintRef = useRef<PaintCanvasHandle | null>(null);
  const [traceLog, setTraceLog] = useState<string[]>([]);
  const [dragState, setDragState] = useState<{
    type: 'button' | 'field';
    id: string;
    startX: number;
    startY: number;
    origX: number;
    origY: number;
  } | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  const currentCard = stack.cards[stack.currentCardIndex] ?? stack.cards[0];

  const handleRunScript = (script: string) => {
    const result = executeHyperTalk(script, stack);
    setStack(result.stack);
    result.sounds.forEach((sound) => playSoundEffect(sound));
    if (result.trace.length > 0) {
      setTraceLog((prev) => [...result.trace, ...prev].slice(0, 24));
    }
    if (result.dialogs.length > 0) {
      setDialogs((prev) => [...prev, ...result.dialogs]);
    }
    if (result.errors.length > 0) {
      setStatusMsg(`HyperTalk Error: ${result.errors[0]}`);
    } else {
      setStatusMsg('Executed HyperTalk');
    }
  };

  const updateCurrentCard = (updater: (card: typeof currentCard) => typeof currentCard) => {
    setStack((prev) => ({
      ...prev,
      cards: prev.cards.map((c, idx) => (idx === prev.currentCardIndex ? updater(c) : c)),
    }));
  };

  const handleFieldChange = (fieldId: string, text: string) => {
    updateCurrentCard((card) => ({
      ...card,
      fields: card.fields.map((f) => (f.id === fieldId ? { ...f, text } : f)),
    }));
  };

  const handleAddButton = () => {
    const id = `btn-${Date.now()}`;
    const newBtn: CardButton = {
      id,
      name: `button${currentCard.buttons.length + 1}`,
      label: 'New Button',
      x: 40,
      y: 200,
      width: 140,
      height: 36,
      visible: true,
      script: 'play beep\nanswer "Clicked!"',
    };
    updateCurrentCard((card) => ({ ...card, buttons: [...card.buttons, newBtn] }));
    setSelection({ type: 'button', id });
    setMode('author');
    setOpenMenu(null);
  };

  const handleAddField = () => {
    const id = `fld-${Date.now()}`;
    const newField: CardField = {
      id,
      name: `field${currentCard.fields.length + 1}`,
      x: 40,
      y: 120,
      width: 240,
      height: 48,
      text: 'Editable text...',
      readOnly: false,
    };
    updateCurrentCard((card) => ({ ...card, fields: [...card.fields, newField] }));
    setSelection({ type: 'field', id });
    setMode('author');
    setOpenMenu(null);
  };

  const handleNewCard = () => {
    const newCard = {
      id: `card-${Date.now()}`,
      name: `Card ${stack.cards.length + 1}`,
      fields: [],
      buttons: [],
    };
    setStack((prev) => ({
      ...prev,
      cards: [...prev.cards, newCard],
      currentCardIndex: prev.cards.length,
    }));
    setSelection(null);
    setOpenMenu(null);
  };

  const handleDeleteCard = () => {
    if (stack.cards.length <= 1) {
      setStatusMsg('Cannot delete the only card in stack');
      setOpenMenu(null);
      return;
    }
    setStack((prev) => {
      const nextCards = prev.cards.filter((_, idx) => idx !== prev.currentCardIndex);
      return {
        ...prev,
        cards: nextCards,
        currentCardIndex: Math.max(0, prev.currentCardIndex - 1),
      };
    });
    setSelection(null);
    setOpenMenu(null);
  };

  const handleShareUrl = async () => {
    const hash = encodeStackToHash(stack);
    window.location.hash = hash;
    try {
      await navigator.clipboard.writeText(window.location.href);
      setStatusMsg('Shareable #stack= URL copied to clipboard');
    } catch {
      setStatusMsg('Updated URL hash (#stack=...)');
    }
    setOpenMenu(null);
  };

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(stack, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${stack.id || 'hypercard-stack'}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setStatusMsg('Exported stack JSON');
    setOpenMenu(null);
  };

  const handleImportJson = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as Stack;
        if (parsed && Array.isArray(parsed.cards) && parsed.cards.length > 0) {
          setStack(parsed);
          setSelection(null);
          setStatusMsg(`Imported "${parsed.name}"`);
        } else {
          setStatusMsg('Invalid stack JSON');
        }
      } catch {
        setStatusMsg('Failed to parse JSON');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const selectedButton =
    selection?.type === 'button'
      ? currentCard.buttons.find((b) => b.id === selection.id)
      : undefined;

  const selectedField =
    selection?.type === 'field'
      ? currentCard.fields.find((f) => f.id === selection.id)
      : undefined;

  return (
    <div className="app-shell" data-theme={theme} onClick={() => setOpenMenu(null)}>
      <input
        ref={fileInputRef}
        type="file"
        accept="application/json"
        style={{ display: 'none' }}
        onChange={handleImportJson}
      />

      {/* Classic Mac Menu Bar */}
      <header className="menubar" onClick={(e) => e.stopPropagation()}>
        <div className="menubar-left">
          <span className="apple-mark"></span>

          <div className="menu-item">
            <button
              className={`menu-trigger ${openMenu === 'file' ? 'active' : ''}`}
              onClick={() => setOpenMenu(openMenu === 'file' ? null : 'file')}
            >
              File
            </button>
            {openMenu === 'file' && (
              <div className="menu-dropdown">
                <button onClick={handleShareUrl}>Share via URL Hash</button>
                <button onClick={handleExportJson}>Export Stack JSON...</button>
                <button onClick={() => fileInputRef.current?.click()}>Import Stack JSON...</button>
              </div>
            )}
          </div>

          <div className="menu-item">
            <button
              className={`menu-trigger ${openMenu === 'edit' ? 'active' : ''}`}
              onClick={() => setOpenMenu(openMenu === 'edit' ? null : 'edit')}
            >
              Edit
            </button>
            {openMenu === 'edit' && (
              <div className="menu-dropdown">
                <button onClick={handleNewCard}>New Card</button>
                <button onClick={handleDeleteCard}>Delete Current Card</button>
              </div>
            )}
          </div>

          <div className="menu-item">
            <button
              className={`menu-trigger ${openMenu === 'go' ? 'active' : ''}`}
              onClick={() => setOpenMenu(openMenu === 'go' ? null : 'go')}
            >
              Go
            </button>
            {openMenu === 'go' && (
              <div className="menu-dropdown">
                <button onClick={() => { handleRunScript('go prev'); setOpenMenu(null); }}>
                  Prev Card
                </button>
                <button onClick={() => { handleRunScript('go next'); setOpenMenu(null); }}>
                  Next Card
                </button>
                <button
                  onClick={() => {
                    setStack((p) => ({ ...p, currentCardIndex: 0 }));
                    setOpenMenu(null);
                  }}
                >
                  First Card
                </button>
                <button
                  onClick={() => {
                    setShowStoryboard(true);
                    setOpenMenu(null);
                  }}
                >
                  Card Map...
                </button>
              </div>
            )}
          </div>

          <div className="menu-item">
            <button
              className={`menu-trigger ${openMenu === 'tools' ? 'active' : ''}`}
              onClick={() => setOpenMenu(openMenu === 'tools' ? null : 'tools')}
            >
              Tools
            </button>
            {openMenu === 'tools' && (
              <div className="menu-dropdown">
                <button onClick={() => { setMode('browse'); setOpenMenu(null); }}>
                  Browse Mode
                </button>
                <button onClick={() => { setMode('author'); setOpenMenu(null); }}>
                  Author Mode
                </button>
                <button onClick={handleAddButton}>+ Add Button</button>
                <button onClick={handleAddField}>+ Add Field</button>
                <button
                  onClick={() => {
                    setMode('author');
                    setShowDitherModal(true);
                    setOpenMenu(null);
                  }}
                >
                  Photo Dither Studio...
                </button>
              </div>
            )}
          </div>

          <div className="menu-item">
            <button
              className={`menu-trigger ${openMenu === 'stacks' ? 'active' : ''}`}
              onClick={() => setOpenMenu(openMenu === 'stacks' ? null : 'stacks')}
            >
              Stacks
            </button>
            {openMenu === 'stacks' && (
              <div className="menu-dropdown">
                {BUILT_IN_STACKS.map((s) => (
                  <button
                    key={s.id}
                    onClick={() => {
                      setStack(s.create());
                      setSelection(null);
                      setStatusMsg(`Loaded "${s.name}"`);
                      setOpenMenu(null);
                    }}
                  >
                    {s.name}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="menubar-right">
          <button
            className={`pill-btn ${mode === 'browse' ? 'active' : ''}`}
            onClick={() => setMode('browse')}
          >
            Browse
          </button>
          <button
            className={`pill-btn ${mode === 'author' ? 'active' : ''}`}
            onClick={() => setMode('author')}
          >
            Author
          </button>
          <button
            className="pill-btn"
            onClick={() => setTheme((t) => (t === 'classic' ? 'crt' : 'classic'))}
          >
            {theme === 'classic' ? '1987 Classic 1-Bit' : 'Kiroween Midnight CRT'}
          </button>
        </div>
      </header>

      {/* Main Workspace */}
      <main className="workspace">
        {mode === 'author' && (
          <aside className="macpaint-palette" aria-label="MacPaint Tools">
            <div className="palette-title">Tools</div>
            {(
              [
                ['select', '↖ Select'],
                ['pencil', '✎ Pencil'],
                ['brush', '🖌 Brush'],
                ['eraser', '⌫ Eraser'],
                ['line', '╱ Line'],
                ['rect', '▭ Rect'],
              ] as const
            ).map(([toolId, label]) => (
              <button
                key={toolId}
                type="button"
                className={`palette-btn ${paintTool === toolId ? 'active' : ''}`}
                onClick={() => setPaintTool(toolId)}
              >
                {label}
              </button>
            ))}
            <div className="palette-divider" />
            <div className="palette-title">Pattern</div>
            <div className="pattern-grid">
              {(
                [
                  ['solid', 'Solid'],
                  ['checker', '50%'],
                  ['hstripes', 'Lines'],
                  ['brick', 'Brick'],
                ] as const
              ).map(([patId, label]) => (
                <button
                  key={patId}
                  type="button"
                  className={`palette-btn pattern-btn ${paintPattern === patId ? 'active' : ''}`}
                  onClick={() => setPaintPattern(patId)}
                >
                  {label}
                </button>
              ))}
            </div>
            <div className="palette-divider" />
            <div className="undo-redo-row">
              <button
                type="button"
                className="palette-btn"
                disabled={!canUndo}
                onClick={() => paintRef.current?.undo()}
              >
                ↶ Undo
              </button>
              <button
                type="button"
                className="palette-btn"
                disabled={!canRedo}
                onClick={() => paintRef.current?.redo()}
              >
                ↷ Redo
              </button>
            </div>
            <button
              type="button"
              className="palette-btn"
              onClick={() => updateCurrentCard((c) => ({ ...c, bitmap: undefined }))}
            >
              ✕ Clear
            </button>
            <button
              type="button"
              className="palette-btn"
              onClick={() => setShowDitherModal(true)}
            >
              🖼 Dither Img
            </button>
          </aside>
        )}

        <section className="mac-window">
          <div className="window-titlebar">
            <span className="window-close-box" aria-hidden="true" />
            <span className="titlebar-label">
              {stack.name} — {currentCard.name} ({stack.currentCardIndex + 1}/{stack.cards.length})
            </span>
          </div>

          <div
            key={currentCard.id}
            className="card-canvas card-flip"
            onClick={() => mode === 'author' && setSelection(null)}
            onPointerMove={(e) => {
              if (!dragState) return;
              const dx = Math.round(e.clientX - dragState.startX);
              const dy = Math.round(e.clientY - dragState.startY);
              const nx = Math.max(0, Math.min(480, dragState.origX + dx));
              const ny = Math.max(0, Math.min(310, dragState.origY + dy));
              updateCurrentCard((card) => ({
                ...card,
                fields:
                  dragState.type === 'field'
                    ? card.fields.map((f) => (f.id === dragState.id ? { ...f, x: nx, y: ny } : f))
                    : card.fields,
                buttons:
                  dragState.type === 'button'
                    ? card.buttons.map((b) => (b.id === dragState.id ? { ...b, x: nx, y: ny } : b))
                    : card.buttons,
              }));
            }}
            onPointerUp={() => setDragState(null)}
          >
            <PaintCanvas
              ref={paintRef}
              bitmap={currentCard.bitmap}
              active={mode === 'author'}
              tool={paintTool}
              pattern={paintPattern}
              onSaveBitmap={(dataUrl) => updateCurrentCard((c) => ({ ...c, bitmap: dataUrl }))}
              onHistoryChange={(u, r) => {
                setCanUndo(u);
                setCanRedo(r);
              }}
            />
            {currentCard.fields.map((field) => (
              <textarea
                key={field.id}
                className={`hc-field ${
                  mode === 'author' && selection?.type === 'field' && selection.id === field.id
                    ? 'selected'
                    : ''
                }`}
                style={{
                  left: field.x,
                  top: field.y,
                  width: field.width,
                  height: field.height,
                }}
                value={field.text}
                readOnly={mode === 'browse' && field.readOnly}
                onPointerDown={(e) => {
                  if (mode === 'author' && paintTool === 'select') {
                    e.stopPropagation();
                    setSelection({ type: 'field', id: field.id });
                    setDragState({
                      type: 'field',
                      id: field.id,
                      startX: e.clientX,
                      startY: e.clientY,
                      origX: field.x,
                      origY: field.y,
                    });
                  }
                }}
                onClick={(e) => {
                  if (mode === 'author') {
                    e.stopPropagation();
                    setSelection({ type: 'field', id: field.id });
                  }
                }}
                onChange={(e) => handleFieldChange(field.id, e.target.value)}
              />
            ))}

            {currentCard.buttons.map((btn) => {
              if (!btn.visible && mode === 'browse') return null;
              return (
                <button
                  key={btn.id}
                  className={`hc-button ${!btn.visible ? 'hidden-author' : ''} ${
                    mode === 'author' && selection?.type === 'button' && selection.id === btn.id
                      ? 'selected'
                      : ''
                  }`}
                  style={{
                    left: btn.x,
                    top: btn.y,
                    width: btn.width,
                    height: btn.height,
                  }}
                  onPointerDown={(e) => {
                    if (mode === 'author' && paintTool === 'select') {
                      e.stopPropagation();
                      setSelection({ type: 'button', id: btn.id });
                      setDragState({
                        type: 'button',
                        id: btn.id,
                        startX: e.clientX,
                        startY: e.clientY,
                        origX: btn.x,
                        origY: btn.y,
                      });
                    }
                  }}
                  onClick={(e) => {
                    e.stopPropagation();
                    if (mode === 'author') {
                      setSelection({ type: 'button', id: btn.id });
                    } else {
                      playClick();
                      handleRunScript(btn.script);
                    }
                  }}
                >
                  {btn.label}
                </button>
              );
            })}
          </div>

          <div className="window-statusbar">
            <span>{statusMsg}</span>
            <span>Mode: {mode.toUpperCase()}</span>
          </div>
        </section>

        {/* Author Mode Inspector */}
        {mode === 'author' && (
          <aside className="inspector">
            <h3>Author Inspector</h3>
            {!selection && (
              <p>
                Click any button or field on the card to edit its properties and HyperTalk script,
                or use <strong>Tools</strong> to add new elements.
              </p>
            )}

            {selectedButton && (
              <div>
                <label>Button Name (for scripts)</label>
                <input
                  value={selectedButton.name}
                  onChange={(e) =>
                    updateCurrentCard((c) => ({
                      ...c,
                      buttons: c.buttons.map((b) =>
                        b.id === selectedButton.id ? { ...b, name: e.target.value } : b
                      ),
                    }))
                  }
                />
                <label>Label</label>
                <input
                  value={selectedButton.label}
                  onChange={(e) =>
                    updateCurrentCard((c) => ({
                      ...c,
                      buttons: c.buttons.map((b) =>
                        b.id === selectedButton.id ? { ...b, label: e.target.value } : b
                      ),
                    }))
                  }
                />
                <div className="inspector-row">
                  <div>
                    <label>X</label>
                    <input
                      type="number"
                      value={selectedButton.x}
                      onChange={(e) =>
                        updateCurrentCard((c) => ({
                          ...c,
                          buttons: c.buttons.map((b) =>
                            b.id === selectedButton.id ? { ...b, x: Number(e.target.value) } : b
                          ),
                        }))
                      }
                    />
                  </div>
                  <div>
                    <label>Y</label>
                    <input
                      type="number"
                      value={selectedButton.y}
                      onChange={(e) =>
                        updateCurrentCard((c) => ({
                          ...c,
                          buttons: c.buttons.map((b) =>
                            b.id === selectedButton.id ? { ...b, y: Number(e.target.value) } : b
                          ),
                        }))
                      }
                    />
                  </div>
                </div>
                <label>HyperTalk Snippets (1-Click Insert)</label>
                <div className="snippet-palette">
                  {(
                    [
                      ['Go Next', 'go next'],
                      ['Go To Card', 'go to card "Foyer"'],
                      ['Answer Dialog', 'answer "Boo! You found a clue."'],
                      ['Play Spooky', 'play spooky'],
                      ['Play Melody', 'play melody "C4 E4 G4 C5"'],
                      ['If Flag', 'if flag "hasKey" is "true" then\n  answer "Unlocked!"\nend if'],
                    ] as const
                  ).map(([label, snippet]) => (
                    <button
                      key={label}
                      type="button"
                      className="hc-btn snippet-btn"
                      onClick={() =>
                        updateCurrentCard((c) => ({
                          ...c,
                          buttons: c.buttons.map((b) =>
                            b.id === selectedButton.id
                              ? { ...b, script: b.script ? `${b.script}\n${snippet}` : snippet }
                              : b,
                          ),
                        }))
                      }
                    >
                      + {label}
                    </button>
                  ))}
                </div>
                <label>HyperTalk Script</label>
                <textarea
                  value={selectedButton.script}
                  onChange={(e) =>
                    updateCurrentCard((c) => ({
                      ...c,
                      buttons: c.buttons.map((b) =>
                        b.id === selectedButton.id ? { ...b, script: e.target.value } : b
                      ),
                    }))
                  }
                />
                <div className="inspector-actions">
                  <button
                    className="pill-btn"
                    onClick={() => {
                      updateCurrentCard((c) => ({
                        ...c,
                        buttons: c.buttons.filter((b) => b.id !== selectedButton.id),
                      }));
                      setSelection(null);
                    }}
                  >
                    Delete Button
                  </button>
                </div>
              </div>
            )}

            {selectedField && (
              <div>
                <label>Field Name (for scripts)</label>
                <input
                  value={selectedField.name}
                  onChange={(e) =>
                    updateCurrentCard((c) => ({
                      ...c,
                      fields: c.fields.map((f) =>
                        f.id === selectedField.id ? { ...f, name: e.target.value } : f
                      ),
                    }))
                  }
                />
                <div className="inspector-row">
                  <div>
                    <label>X</label>
                    <input
                      type="number"
                      value={selectedField.x}
                      onChange={(e) =>
                        updateCurrentCard((c) => ({
                          ...c,
                          fields: c.fields.map((f) =>
                            f.id === selectedField.id ? { ...f, x: Number(e.target.value) } : f
                          ),
                        }))
                      }
                    />
                  </div>
                  <div>
                    <label>Y</label>
                    <input
                      type="number"
                      value={selectedField.y}
                      onChange={(e) =>
                        updateCurrentCard((c) => ({
                          ...c,
                          fields: c.fields.map((f) =>
                            f.id === selectedField.id ? { ...f, y: Number(e.target.value) } : f
                          ),
                        }))
                      }
                    />
                  </div>
                </div>
                <div className="inspector-actions">
                  <button
                    className="pill-btn"
                    onClick={() => {
                      updateCurrentCard((c) => ({
                        ...c,
                        fields: c.fields.filter((f) => f.id !== selectedField.id),
                      }));
                      setSelection(null);
                    }}
                  >
                    Delete Field
                  </button>
                </div>
              </div>
            )}
          </aside>
        )}
      </main>

      {mode === 'author' && (
        <section className="trace-console" aria-label="HyperTalk Execution Trace">
          <div className="trace-header">
            <span>HyperTalk Execution Trace</span>
            <button type="button" className="pill-btn" onClick={() => setTraceLog([])}>
              Clear
            </button>
          </div>
          <div className="trace-list">
            {traceLog.length === 0 ? (
              <div className="trace-empty">Run any button script to inspect executed HyperTalk lines...</div>
            ) : (
              traceLog.map((line, i) => (
                <div key={`${i}-${line}`} className="trace-line">
                  <span className="trace-prompt">&gt;</span> {line}
                </div>
              ))
            )}
          </div>
        </section>
      )}

      {showStoryboard && (
        <StoryboardModal
          cards={stack.cards}
          currentCardIndex={stack.currentCardIndex}
          onSelectCard={(idx) => {
            setStack((p) => ({ ...p, currentCardIndex: idx }));
            setSelection(null);
          }}
          onClose={() => setShowStoryboard(false)}
        />
      )}

      {showDitherModal && (
        <DitherModal
          onClose={() => setShowDitherModal(false)}
          onApply={(dataUrl) => {
            updateCurrentCard((c) => ({ ...c, bitmap: dataUrl }));
            setStatusMsg('Applied 1-bit Atkinson dithered artwork to card');
          }}
        />
      )}

      {/* Classic Mac Answer Dialog */}
      {dialogs.length > 0 && (
        <div className="modal-backdrop">
          <div className="modal-box">
            <p>{dialogs[0]}</p>
            <button onClick={() => setDialogs((prev) => prev.slice(1))}>OK</button>
          </div>
        </div>
      )}
    </div>
  );
}
