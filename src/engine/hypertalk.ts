import { Card, Stack } from '../types';
import { SoundEffect } from './audio';

export interface ExecutionResult {
  stack: Stack;
  dialogs: string[];
  beeps: number;
  sounds: SoundEffect[];
  trace: string[];
  errors: string[];
}

function cloneStack(stack: Stack): Stack {
  return {
    ...stack,
    flags: { ...stack.flags },
    cards: stack.cards.map((card) => ({
      ...card,
      fields: card.fields.map((f) => ({ ...f })),
      buttons: card.buttons.map((b) => ({ ...b })),
    })),
  };
}

function stripQuotes(value: string): string {
  const trimmed = value.trim();
  if (
    (trimmed.startsWith('"') && trimmed.endsWith('"')) ||
    (trimmed.startsWith("'") && trimmed.endsWith("'"))
  ) {
    return trimmed.slice(1, -1);
  }
  return trimmed;
}

function findField(card: Card, rawName: string) {
  const target = stripQuotes(rawName).toLowerCase();
  return card.fields.find(
    (f) => f.name.toLowerCase() === target || f.id.toLowerCase() === target
  );
}

function findButton(card: Card, rawName: string) {
  const target = stripQuotes(rawName).toLowerCase();
  return card.buttons.find(
    (b) => b.name.toLowerCase() === target || b.id.toLowerCase() === target
  );
}

function evaluateAtom(atom: string, card: Card, flags: Record<string, string>): string {
  const trimmed = atom.trim();
  if (
    (trimmed.startsWith('"') && trimmed.endsWith('"')) ||
    (trimmed.startsWith("'") && trimmed.endsWith("'"))
  ) {
    return trimmed.slice(1, -1);
  }

  const fieldMatch = trimmed.match(/^field\s+(.+)$/i);
  if (fieldMatch) {
    const field = findField(card, fieldMatch[1]);
    return field ? field.text : '';
  }

  const flagMatch = trimmed.match(/^flag\s+(.+)$/i);
  if (flagMatch) {
    const key = stripQuotes(flagMatch[1]);
    return flags[key] ?? '';
  }

  return trimmed;
}

/**
 * Evaluates a safe HyperTalk expression without eval() or new Function().
 * Supports string/number literals, `field <name>`, `flag <name>`,
 * string concatenation (`&`), and basic arithmetic (`+`, `-`, `*`, `/`).
 */
export function evaluateExpression(
  expr: string,
  card: Card,
  flags: Record<string, string>
): string {
  const trimmed = expr.trim();

  // String concatenation with & (outside quotes)
  const concatParts = splitTopLevelOperator(trimmed, '&');
  if (concatParts.length > 1) {
    return concatParts.map((part) => evaluateAtom(part, card, flags)).join('');
  }

  // Simple binary arithmetic: +, -, *, /
  for (const op of ['+', '-', '*', '/'] as const) {
    const parts = splitTopLevelOperator(trimmed, op);
    if (parts.length === 2) {
      const left = Number(evaluateAtom(parts[0], card, flags));
      const right = Number(evaluateAtom(parts[1], card, flags));
      if (!Number.isNaN(left) && !Number.isNaN(right)) {
        switch (op) {
          case '+':
            return String(left + right);
          case '-':
            return String(left - right);
          case '*':
            return String(left * right);
          case '/':
            return right === 0 ? 'ERR' : String(left / right);
        }
      }
    }
  }

  return evaluateAtom(trimmed, card, flags);
}

function splitTopLevelOperator(input: string, operator: string): string[] {
  const parts: string[] = [];
  let current = '';
  let inQuotes: '"' | "'" | null = null;

  for (let i = 0; i < input.length; i++) {
    const ch = input[i];
    if ((ch === '"' || ch === "'") && input[i - 1] !== '\\') {
      if (inQuotes === ch) {
        inQuotes = null;
      } else if (inQuotes === null) {
        inQuotes = ch;
      }
      current += ch;
    } else if (inQuotes === null && ch === operator) {
      // Avoid splitting negative numbers like "-5" at start
      if (operator === '-' && current.trim() === '') {
        current += ch;
      } else {
        parts.push(current.trim());
        current = '';
      }
    } else {
      current += ch;
    }
  }
  parts.push(current.trim());
  return parts;
}

function executeLine(
  line: string,
  stack: Stack,
  dialogs: string[],
  errors: string[],
  sounds: SoundEffect[],
  trace: string[]
): { beeps: number } {
  let beeps = 0;
  const trimmed = line.trim();
  if (!trimmed || trimmed.startsWith('--')) {
    return { beeps };
  }
  trace.push(trimmed);

  // if flag <name> is <val> then <command>
  const ifMatch = trimmed.match(
    /^if\s+flag\s+([^\s]+)\s+is\s+(.+?)\s+then\s+(.+)$/i
  );
  if (ifMatch) {
    const flagName = stripQuotes(ifMatch[1]);
    const expectedVal = stripQuotes(ifMatch[2]);
    const thenCommand = ifMatch[3].trim();
    const actualVal = stack.flags[flagName] ?? '';
    if (actualVal.toLowerCase() === expectedVal.toLowerCase()) {
      const nested = executeLine(thenCommand, stack, dialogs, errors, sounds, trace);
      beeps += nested.beeps;
    }
    return { beeps };
  }

  // go next
  if (/^go\s+next$/i.test(trimmed)) {
    if (stack.cards.length > 0) {
      stack.currentCardIndex = (stack.currentCardIndex + 1) % stack.cards.length;
    }
    return { beeps };
  }

  // go prev
  if (/^go\s+prev(?:ious)?$/i.test(trimmed)) {
    if (stack.cards.length > 0) {
      stack.currentCardIndex =
        (stack.currentCardIndex - 1 + stack.cards.length) % stack.cards.length;
    }
    return { beeps };
  }

  // go to card <name|id>
  const goCardMatch = trimmed.match(/^go\s+to\s+card\s+(.+)$/i);
  if (goCardMatch) {
    const target = stripQuotes(goCardMatch[1]).toLowerCase();
    const idx = stack.cards.findIndex(
      (c) => c.name.toLowerCase() === target || c.id.toLowerCase() === target
    );
    if (idx >= 0) {
      stack.currentCardIndex = idx;
    } else {
      errors.push(`Card not found: ${goCardMatch[1]}`);
    }
    return { beeps };
  }

  const currentCard = stack.cards[stack.currentCardIndex];
  if (!currentCard) {
    errors.push('No active card in stack');
    return { beeps };
  }

  // put <expr> into field <name>
  const putMatch = trimmed.match(/^put\s+(.+?)\s+into\s+field\s+(.+)$/i);
  if (putMatch) {
    const value = evaluateExpression(putMatch[1], currentCard, stack.flags);
    const field = findField(currentCard, putMatch[2]);
    if (field) {
      field.text = value;
    } else {
      errors.push(`Field not found: ${putMatch[2]}`);
    }
    return { beeps };
  }

  // add <num> to field <name>
  const addMatch = trimmed.match(/^add\s+(.+?)\s+to\s+field\s+(.+)$/i);
  if (addMatch) {
    const deltaStr = evaluateExpression(addMatch[1], currentCard, stack.flags);
    const delta = Number(deltaStr);
    const field = findField(currentCard, addMatch[2]);
    if (!field) {
      errors.push(`Field not found: ${addMatch[2]}`);
    } else if (Number.isNaN(delta)) {
      errors.push(`Invalid number in add: ${addMatch[1]}`);
    } else {
      const currentNum = Number(field.text || '0');
      field.text = String((Number.isNaN(currentNum) ? 0 : currentNum) + delta);
    }
    return { beeps };
  }

  // set flag <name> to <val>
  const setFlagMatch = trimmed.match(/^set\s+flag\s+([^\s]+)\s+to\s+(.+)$/i);
  if (setFlagMatch) {
    const flagName = stripQuotes(setFlagMatch[1]);
    const flagVal = evaluateExpression(setFlagMatch[2], currentCard, stack.flags);
    stack.flags[flagName] = flagVal;
    return { beeps };
  }

  // answer "message"
  const answerMatch = trimmed.match(/^answer\s+(.+)$/i);
  if (answerMatch) {
    dialogs.push(evaluateExpression(answerMatch[1], currentCard, stack.flags));
    return { beeps };
  }

  // play beep | click | spooky | fanfare | melody "..."
  if (/^play\s+beep$/i.test(trimmed)) {
    beeps += 1;
    sounds.push({ type: 'beep' });
    return { beeps };
  }

  if (/^play\s+click$/i.test(trimmed)) {
    sounds.push({ type: 'click' });
    return { beeps };
  }

  if (/^play\s+spooky$/i.test(trimmed)) {
    sounds.push({ type: 'spooky' });
    return { beeps };
  }

  if (/^play\s+fanfare$/i.test(trimmed)) {
    sounds.push({ type: 'fanfare' });
    return { beeps };
  }

  const melodyMatch = trimmed.match(/^play\s+melody\s+(.+)$/i);
  if (melodyMatch) {
    const current = stack.cards[stack.currentCardIndex];
    const notes = current
      ? evaluateExpression(melodyMatch[1], current, stack.flags)
      : stripQuotes(melodyMatch[1]);
    sounds.push({ type: 'melody', notes });
    return { beeps };
  }

  // show button <name>
  const showBtnMatch = trimmed.match(/^show\s+button\s+(.+)$/i);
  if (showBtnMatch) {
    const btn = findButton(currentCard, showBtnMatch[1]);
    if (btn) {
      btn.visible = true;
    } else {
      errors.push(`Button not found: ${showBtnMatch[1]}`);
    }
    return { beeps };
  }

  // hide button <name>
  const hideBtnMatch = trimmed.match(/^hide\s+button\s+(.+)$/i);
  if (hideBtnMatch) {
    const btn = findButton(currentCard, hideBtnMatch[1]);
    if (btn) {
      btn.visible = false;
    } else {
      errors.push(`Button not found: ${hideBtnMatch[1]}`);
    }
    return { beeps };
  }

  errors.push(`Unknown HyperTalk command: ${trimmed}`);
  return { beeps };
}

export function executeHyperTalk(script: string, initialStack: Stack): ExecutionResult {
  const stack = cloneStack(initialStack);
  const dialogs: string[] = [];
  const errors: string[] = [];
  const sounds: SoundEffect[] = [];
  const trace: string[] = [];
  let beeps = 0;

  const lines = script.split(/\r?\n/);
  for (const line of lines) {
    const res = executeLine(line, stack, dialogs, errors, sounds, trace);
    beeps += res.beeps;
  }

  return { stack, dialogs, beeps, sounds, trace, errors };
}

export interface CardLinkEdge {
  fromIndex: number;
  toIndex: number;
  label: string;
}

/**
 * Extracts directed navigation links (`go next`, `go prev`, `go to card "..."`,
 * `go to card <N>`) from all objects and card scripts for the Storyboard graph.
 */
export function extractCardLinks(cards: Card[]): CardLinkEdge[] {
  const edges: CardLinkEdge[] = [];
  const seen = new Set<string>();

  const addEdge = (fromIndex: number, toIndex: number, label: string) => {
    if (toIndex < 0 || toIndex >= cards.length) return;
    const key = `${fromIndex}->${toIndex}:${label}`;
    if (seen.has(key)) return;
    seen.add(key);
    edges.push({ fromIndex, toIndex, label });
  };

  cards.forEach((card, fromIndex) => {
    const scripts = card.buttons.map((b) => b.script || '');
    for (const script of scripts) {
      for (const rawLine of script.split(/\r?\n/)) {
        const line = rawLine.trim();
        if (/^go\s+next\b/i.test(line)) {
          addEdge(fromIndex, (fromIndex + 1) % cards.length, 'next');
        } else if (/^go\s+prev(?:ious)?\b/i.test(line)) {
          addEdge(fromIndex, (fromIndex - 1 + cards.length) % cards.length, 'prev');
        } else {
          const nameMatch = line.match(/^go\s+(?:to\s+)?card\s+"([^"]+)"/i);
          if (nameMatch) {
            const targetIdx = cards.findIndex(
              (c) => c.name.toLowerCase() === nameMatch[1].toLowerCase(),
            );
            if (targetIdx !== -1) {
              addEdge(fromIndex, targetIdx, nameMatch[1]);
            }
          } else {
            const numMatch = line.match(/^go\s+(?:to\s+)?card\s+(\d+)\b/i);
            if (numMatch) {
              const targetIdx = Number(numMatch[1]) - 1;
              addEdge(fromIndex, targetIdx, `card ${numMatch[1]}`);
            }
          }
        }
      }
    }
  });

  return edges;
}
