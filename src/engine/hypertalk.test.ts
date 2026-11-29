import { describe, expect, it } from 'vitest';
import { executeHyperTalk } from './hypertalk';
import { Stack } from '../types';

function createTestStack(): Stack {
  return {
    id: 'test-stack',
    name: 'Test Stack',
    currentCardIndex: 0,
    flags: {},
    cards: [
      {
        id: 'card-1',
        name: 'Foyer',
        fields: [
          {
            id: 'f-score',
            name: 'score',
            x: 10,
            y: 10,
            width: 100,
            height: 30,
            text: '10',
          },
          {
            id: 'f-log',
            name: 'log',
            x: 10,
            y: 50,
            width: 200,
            height: 30,
            text: '',
          },
        ],
        buttons: [
          {
            id: 'b-secret',
            name: 'secret',
            label: 'Secret Door',
            x: 10,
            y: 100,
            width: 120,
            height: 30,
            script: '',
            visible: false,
          },
        ],
      },
      {
        id: 'card-2',
        name: 'Library',
        fields: [],
        buttons: [],
      },
    ],
  };
}

describe('executeHyperTalk', () => {
  it('navigates with go next, go prev, and go to card', () => {
    const stack = createTestStack();
    const res1 = executeHyperTalk('go next', stack);
    expect(res1.stack.currentCardIndex).toBe(1);

    const res2 = executeHyperTalk('go prev', res1.stack);
    expect(res2.stack.currentCardIndex).toBe(0);

    const res3 = executeHyperTalk('go to card "Library"', res2.stack);
    expect(res3.stack.currentCardIndex).toBe(1);

    const res4 = executeHyperTalk('go to card card-1', res3.stack);
    expect(res4.stack.currentCardIndex).toBe(0);
  });

  it('mutates fields with put and add', () => {
    const stack = createTestStack();
    const res = executeHyperTalk(
      `
      -- comment line
      put "Hello" into field log
      add 5 to field score
      `,
      stack
    );
    expect(res.errors).toEqual([]);
    expect(res.stack.cards[0].fields[1].text).toBe('Hello');
    expect(res.stack.cards[0].fields[0].text).toBe('15');
  });

  it('evaluates arithmetic and concatenation expressions', () => {
    const stack = createTestStack();
    const res = executeHyperTalk(
      `
      put field score + 20 into field score
      put "Score: " & field score into field log
      `,
      stack
    );
    expect(res.stack.cards[0].fields[0].text).toBe('30');
    expect(res.stack.cards[0].fields[1].text).toBe('Score: 30');
  });

  it('handles flags and conditional if flag ... is ... then ...', () => {
    const stack = createTestStack();
    const res = executeHyperTalk(
      `
      set flag hasKey to true
      if flag hasKey is true then show button secret
      if flag hasKey is false then answer "No key"
      if flag hasKey is true then answer "Unlocked!"
      `,
      stack
    );
    expect(res.stack.flags.hasKey).toBe('true');
    expect(res.stack.cards[0].buttons[0].visible).toBe(true);
    expect(res.dialogs).toEqual(['Unlocked!']);
  });

  it('handles play beep, show button, and hide button', () => {
    const stack = createTestStack();
    const res = executeHyperTalk(
      `
      play beep
      play beep
      show button secret
      hide button secret
      `,
      stack
    );
    expect(res.beeps).toBe(2);
    expect(res.stack.cards[0].buttons[0].visible).toBe(false);
  });

  it('reports unknown commands without throwing', () => {
    const stack = createTestStack();
    const res = executeHyperTalk('explode everything', stack);
    expect(res.errors.length).toBe(1);
    expect(res.errors[0]).toContain('Unknown HyperTalk command');
  });
});

import { extractCardLinks } from './hypertalk';
import type { Card } from '../types';

describe('extractCardLinks (Storyboard SVG graph)', () => {
  it('extracts go next, go prev, go to card by name and by number', () => {
    const cards: Card[] = [
      {
        id: 'c1',
        name: 'Foyer',
        buttons: [
          { id: 'b1', name: 'Next', label: 'Next', x: 0, y: 0, width: 80, height: 24, visible: true, script: 'go next' },
          { id: 'b2', name: 'Jump', label: 'Jump', x: 0, y: 30, width: 80, height: 24, visible: true, script: 'go to card "Attic"' },
        ],
        fields: [],
      },
      {
        id: 'c2',
        name: 'Hallway',
        buttons: [
          { id: 'b3', name: 'Back', label: 'Back', x: 0, y: 0, width: 80, height: 24, visible: true, script: 'go prev' },
        ],
        fields: [],
      },
      {
        id: 'c3',
        name: 'Attic',
        buttons: [
          { id: 'b4', name: 'Home', label: 'Home', x: 0, y: 0, width: 80, height: 24, visible: true, script: 'go to card 1' },
        ],
        fields: [],
      },
    ];

    const edges = extractCardLinks(cards);
    expect(edges).toEqual([
      { fromIndex: 0, toIndex: 1, label: 'next' },
      { fromIndex: 0, toIndex: 2, label: 'Attic' },
      { fromIndex: 1, toIndex: 0, label: 'prev' },
      { fromIndex: 2, toIndex: 0, label: 'card 1' },
    ]);
  });
});
