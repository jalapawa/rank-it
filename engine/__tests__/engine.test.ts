/// <reference types="node" />
// ↑ Expo's TypeScript settings leave out Node's types; tests run in Node, so they need them.
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import deckDe from '../../content/deck.de.json';
import deckJson from '../../content/deck.en.json';
import deckEs from '../../content/deck.es.json';
import { cardModeReducer, initialCardMode, isLastCard } from '../cardMode';
import { dealNumbers, nextCaptainIndex } from '../deal';
import { buildDeck, filterDeck, scaleLabels, validateDeck } from '../deck';
import { seededRng } from '../random';
import { reshuffleAvoiding, shuffle } from '../shuffle';
import type { Prompt, Spice } from '../types';

const deck = deckJson as Prompt[];

const decks: Record<string, Prompt[]> = {
  en: deckJson as Prompt[],
  de: deckDe as Prompt[],
  es: deckEs as Prompt[],
};
const spread = (d: Prompt[]) => {
  const counts: Record<string, number> = {};
  for (const p of d) counts[`${p.spice}-${p.kind}`] = (counts[`${p.spice}-${p.kind}`] ?? 0) + 1;
  return counts;
};

for (const [lang, d] of Object.entries(decks)) {
  describe(`the ${lang} deck`, () => {
    it('has no mistakes (ids, labels, kind, spice)', () => {
      assert.deepEqual(validateDeck(d), []);
    });
    it('has prompts at every spice level', () => {
      for (const level of [1, 2, 3, 4, 5]) {
        assert.ok(d.some((p) => p.spice === level), `no prompts at spice ${level}`);
      }
    });
    it('is close to the English deck in size at every spice level', () => {
      for (const level of [1, 2, 3, 4, 5]) {
        const here = d.filter((p) => p.spice === level).length;
        const en = decks.en.filter((p) => p.spice === level).length;
        // Decks are written per language, so they needn't match exactly, just stay comparable.
        assert.ok(Math.abs(here - en) <= Math.max(3, en * 0.4), `spice ${level}: ${here} vs ${en} in English`);
      }
    });
  });
}

describe('all decks together', () => {
  it('never reuse an id across languages', () => {
    const ids = Object.values(decks).flatMap((d) => d.map((p) => p.id));
    assert.equal(new Set(ids).size, ids.length);
  });
  it('each have talk, act and finish prompts at every spice level', () => {
    for (const [lang, d] of Object.entries(decks)) {
      for (const key of Object.keys(spread(decks.en))) {
        assert.ok(spread(d)[key] > 0, `${lang} has no ${key} prompts`);
      }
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

describe('super spicy mode', () => {
  const p = (id: string, spice: Spice): Prompt => ({ id, text: id, low: 'l', high: 'h', kind: 'talk', spice });
  const all = [p('m', 1), p('md', 2), p('s', 3), p('w', 4), p('x', 5)];

  it('keeps super wild prompts out of every normal level', () => {
    for (const maxSpice of [1, 2, 3, 4] as Spice[]) {
      assert.ok(!filterDeck(all, { maxSpice, includeActing: true }).some((q) => q.spice === 5));
    }
    assert.deepEqual(
      filterDeck(all, { maxSpice: 4, includeActing: true }).map((q) => q.id),
      ['m', 'md', 's', 'w'],
    );
  });
  it('only allows spicy, wild and super wild in super spicy mode', () => {
    assert.deepEqual(
      filterDeck(all, { maxSpice: 5, includeActing: true }).map((q) => q.id),
      ['s', 'w', 'x'],
    );
  });
  it('puts spicy prompts first much less often than wild ones', () => {
    const many = [...Array.from({ length: 10 }, (_, i) => p(`s${i}`, 3)), ...Array.from({ length: 10 }, (_, i) => p(`w${i}`, 4))];
    const rng = seededRng(3);
    let spicyFirst = 0;
    for (let i = 0; i < 400; i++) if (buildDeck(many, { maxSpice: 5, includeActing: true }, rng)[0].startsWith('s')) spicyFirst++;
    // weights 1 vs 3 with ten of each: a spicy card should lead about a quarter of the time
    assert.ok(spicyFirst > 60 && spicyFirst < 150, `spicy first ${spicyFirst} of 400`);
  });
  it('still includes every allowed prompt exactly once', () => {
    const d = buildDeck(all, { maxSpice: 5, includeActing: true }, seededRng(1));
    assert.deepEqual([...d].sort(), ['s', 'w', 'x']);
  });
});

describe('easy scale', () => {
  const card: Prompt = { id: 'x', text: 't', low: 'Witness protection', high: 'Wedding bells', kind: 'talk', spice: 2 };
  it('uses the easy labels when asked and present', () => {
    assert.deepEqual(scaleLabels({ ...card, lowEasy: 'Terrible', highEasy: 'Perfect' }, true), { low: 'Terrible', high: 'Perfect' });
  });
  it('falls back to the normal label for a side without an easy one', () => {
    assert.deepEqual(scaleLabels({ ...card, lowEasy: 'Terrible' }, true), { low: 'Terrible', high: 'Wedding bells' });
    assert.deepEqual(scaleLabels(card, true), { low: card.low, high: card.high });
  });
  it('ignores easy labels when the setting is off', () => {
    assert.deepEqual(scaleLabels({ ...card, lowEasy: 'Terrible' }, false), { low: card.low, high: card.high });
  });
  it('flags an empty easy label in a deck', () => {
    assert.equal(validateDeck([{ ...card, lowEasy: ' ' }]).length, 1);
  });
});
