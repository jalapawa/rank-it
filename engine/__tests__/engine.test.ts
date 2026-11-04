/// <reference types="node" />
// ↑ Expo's TypeScript settings leave out Node's types; tests run in Node, so they need them.
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import deckJson from '../../content/deck.en.json';
import { cardModeReducer, initialCardMode, isLastCard } from '../cardMode';
import { dealNumbers, nextCaptainIndex } from '../deal';
import { filterDeck, validateDeck } from '../deck';
import { seededRng } from '../random';
import { reshuffleAvoiding, shuffle } from '../shuffle';
import type { Prompt } from '../types';

const deck = deckJson as Prompt[];

describe('the deck file', () => {
  it('has no mistakes (ids, labels, kind, spice)', () => {
    assert.deepEqual(validateDeck(deck), []);
  });
  it('has prompts at every spice level', () => {
    for (const level of [1, 2, 3, 4]) {
      assert.ok(deck.some((p) => p.spice === level), `no prompts at spice ${level}`);
    }
  });
});

describe('validateDeck', () => {
  it('reports duplicates and bad values', () => {
    const bad = [
      { id: 'a', text: 'x', low: 'l', high: 'h', kind: 'talk', spice: 1 },
      { id: 'a', text: '', low: 'l', high: 'h', kind: 'dance', spice: 9 },
    ];
    const problems = validateDeck(bad);
    assert.equal(problems.length, 4);
  });
});

describe('filterDeck', () => {
  it('drops prompts above the spice limit', () => {
    const mild = filterDeck(deck, { maxSpice: 1, includeActing: true });
    assert.ok(mild.length > 0);
    assert.ok(mild.every((p) => p.spice === 1));
  });
  it('drops acting prompts when acting is off', () => {
    const talkOnly = filterDeck(deck, { maxSpice: 4, includeActing: false });
    assert.ok(talkOnly.every((p) => p.kind !== 'act'));
    assert.ok(talkOnly.length < deck.length);
  });
});

describe('shuffle', () => {
  it('keeps every item exactly once', () => {
    const items = Array.from({ length: 50 }, (_, i) => i);
    const out = shuffle(items, seededRng(1));
    assert.deepEqual([...out].sort((a, b) => a - b), items);
    assert.notDeepEqual(out, items);
  });
  it('never starts a new pass with the card just shown', () => {
    for (let seed = 0; seed < 200; seed++) {
      const out = reshuffleAvoiding(['a', 'b', 'c'], 'a', seededRng(seed));
      assert.notEqual(out[0], 'a');
      assert.equal(out.length, 3);
    }
  });
});

describe('card mode reducer', () => {
  it('walks the deck and wraps with a new order', () => {
    let s = cardModeReducer(initialCardMode, { type: 'start', order: ['a', 'b'] });
    s = cardModeReducer(s, { type: 'next' });
    assert.equal(s.position, 1);
    assert.ok(isLastCard(s));
    s = cardModeReducer(s, { type: 'next', reshuffled: ['b', 'a'] });
    assert.deepEqual(s, { order: ['b', 'a'], position: 0 });
  });
});

describe('dealNumbers', () => {
  it('gives each of 10 players a different number from 1 to 10', () => {
    for (let seed = 0; seed < 100; seed++) {
      const ids = Array.from({ length: 10 }, (_, i) => `p${i}`);
      const numbers = Object.values(dealNumbers(ids, seededRng(seed)));
      assert.equal(new Set(numbers).size, 10);
      assert.ok(numbers.every((n) => n >= 1 && n <= 10));
    }
  });
  it('refuses fewer than 3 or more than 10 players', () => {
    assert.throws(() => dealNumbers(['a', 'b']));
    assert.throws(() => dealNumbers(Array.from({ length: 11 }, (_, i) => `p${i}`)));
  });
  it('rotates the captain and wraps around', () => {
    assert.equal(nextCaptainIndex(2, 3), 0);
    assert.equal(nextCaptainIndex(0, 3), 1);
  });
});
