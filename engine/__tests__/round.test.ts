/// <reference types="node" />
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { dealNumbers } from '../deal';
import { seededRng } from '../random';
import {
  allPlaced,
  captain,
  nextCaptain,
  roundShots,
  wrongCards,
  currentDealPlayer,
  roundReducer,
  slotRows,
  trayPlayers,
  type PhoneGame,
  type Player,
  type RoundAction,
} from '../round';

const players: Player[] = ['Mia', 'Jonas', 'Lea', 'Tom'].map((name, i) => ({
  id: `p${i}`,
  name,
  color: '#000',
}));
const ids = players.map((p) => p.id);
const deck = ['a', 'b', 'c', 'd', 'e', 'f', 'g'];

const run = (actions: RoundAction[], start: PhoneGame | null = null) =>
  actions.reduce<PhoneGame | null>((g, a) => roundReducer(g, a), start) as PhoneGame;

const newGame = (): RoundAction => ({ type: 'newGame', players, deck, numbers: dealNumbers(ids, seededRng(7)) });
const dealAll = (): RoundAction[] => players.map(() => ({ type: 'dealNext' }));

describe('dealing', () => {
  it('starts with the captain and passes the phone in seating order', () => {
    let g = run([newGame()]);
    assert.equal(g.phase, 'deal');
    assert.equal(currentDealPlayer(g)?.name, 'Mia');
    g = run([{ type: 'dealNext' }], g);
    assert.equal(currentDealPlayer(g)?.name, 'Jonas');
  });
  it('moves to the pick after the last player, offering 4 prompts', () => {
    const g = run([newGame(), ...dealAll()]);
    assert.equal(g.phase, 'pick');
    assert.deepEqual(g.choices, ['a', 'b', 'c', 'd']);
    assert.deepEqual(g.deck, ['e', 'f', 'g']);
  });
  it('tops the deck up when fewer than 4 prompts are left', () => {
    let g = run([newGame()]);
    g = { ...g, deck: ['x', 'y'] };
    g = run([...dealAll().slice(0, -1), { type: 'dealNext', refill: ['y', 'z', 'w', 'v'] }], g);
    assert.deepEqual(g.choices, ['x', 'y', 'z', 'w']);
  });
});

describe('picking', () => {
  it('uses the chosen prompt and sends the other 3 to the back of the deck', () => {
    const g = run([newGame(), ...dealAll(), { type: 'pick', promptId: 'c' }]);
    assert.equal(g.phase, 'rank');
    assert.equal(g.promptId, 'c');
    assert.deepEqual(g.deck, ['e', 'f', 'g', 'a', 'b', 'd']);
    assert.equal(g.slots.length, 4);
  });
  it('ignores a prompt that was not offered', () => {
    const before = run([newGame(), ...dealAll()]);
    assert.equal(roundReducer(before, { type: 'pick', promptId: 'g' }), before);
  });
});

describe('ranking', () => {
  const ranking = () => run([newGame(), ...dealAll(), { type: 'pick', promptId: 'a' }]);

  it('places, moves and swaps cards', () => {
    let g = run([{ type: 'place', playerId: 'p0', slot: 0 }, { type: 'place', playerId: 'p1', slot: 1 }], ranking());
    assert.deepEqual(g.slots, ['p0', 'p1', null, null]);
    g = run([{ type: 'place', playerId: 'p0', slot: 1 }], g); // swap two placed cards
    assert.deepEqual(g.slots, ['p1', 'p0', null, null]);
    g = run([{ type: 'place', playerId: 'p1', slot: 3 }], g); // move into an empty slot
    assert.deepEqual(g.slots, [null, 'p0', null, 'p1']);
  });
  it('sends the occupant back to the tray when a tray card lands on it', () => {
    const g = run([{ type: 'place', playerId: 'p0', slot: 0 }, { type: 'place', playerId: 'p2', slot: 0 }], ranking());
    assert.deepEqual(g.slots, ['p2', null, null, null]);
    assert.ok(trayPlayers(g).some((p) => p.id === 'p0'));
  });
  it('unplaces a card back to the tray', () => {
    const g = run([{ type: 'place', playerId: 'p0', slot: 2 }, { type: 'unplace', playerId: 'p0' }], ranking());
    assert.deepEqual(g.slots, [null, null, null, null]);
  });
  it('only locks in once every slot is filled', () => {
    let g = run([{ type: 'place', playerId: 'p0', slot: 0 }, { type: 'lockIn' }], ranking());
    assert.equal(g.phase, 'rank');
    g = run(
      [
        { type: 'place', playerId: 'p1', slot: 1 },
        { type: 'place', playerId: 'p2', slot: 2 },
        { type: 'place', playerId: 'p3', slot: 3 },
      ],
      g,
    );
    assert.ok(allPlaced(g));
    g = run([{ type: 'lockIn' }], g);
    assert.equal(g.phase, 'reveal');
    // the order is frozen after lock-in
    assert.equal(roundReducer(g, { type: 'place', playerId: 'p0', slot: 3 }), g);
  });
});

describe('reveal and next round', () => {
  const locked = () =>
    run([
      newGame(),
      ...dealAll(),
      { type: 'pick', promptId: 'a' },
      ...ids.map((id, slot): RoundAction => ({ type: 'place', playerId: id, slot })),
      { type: 'lockIn' },
    ]);

  it('flips each card once', () => {
    const g = run([{ type: 'reveal', playerId: 'p2' }, { type: 'reveal', playerId: 'p2' }], locked());
    assert.deepEqual(g.revealed, ['p2']);
  });
  it('rotates the captain and deals fresh numbers', () => {
    const numbers = dealNumbers(ids, seededRng(99));
    const g = run([{ type: 'nextRound', numbers }], locked());
    assert.equal(g.round, 2);
    assert.equal(captain(g).name, 'Jonas');
    assert.equal(g.phase, 'deal');
    assert.equal(currentDealPlayer(g)?.name, 'Jonas'); // the new captain holds the phone first
    assert.deepEqual(g.numbers, numbers);
    assert.deepEqual(g.revealed, []);
  });
  it('wraps the captain back to the first player', () => {
    let g = locked();
    for (let r = 0; r < players.length; r++) {
      g = run(
        [
          { type: 'nextRound', numbers: dealNumbers(ids, seededRng(r)) },
          ...dealAll(),
          { type: 'pick', promptId: g.deck[0] ?? 'a' },
        ],
        g,
      );
      g = { ...g, phase: 'reveal' };
    }
    assert.equal(captain(g).name, 'Mia');
  });
  it('rejects actions from the wrong phase', () => {
    const dealing = run([newGame()]);
    assert.equal(roundReducer(dealing, { type: 'lockIn' }), dealing);
    assert.equal(roundReducer(dealing, { type: 'nextRound', numbers: {} }), dealing);
  });
});

describe('slotRows', () => {
  it('uses one row up to 5 cards, then two with the extra card on top', () => {
    assert.deepEqual(slotRows(3), [3]);
    assert.deepEqual(slotRows(5), [5]);
    assert.deepEqual(slotRows(6), [3, 3]);
    assert.deepEqual(slotRows(7), [4, 3]);
    assert.deepEqual(slotRows(10), [5, 5]);
  });
});

describe('redraw (swipe for new prompts)', () => {
  it('sends the 4 offered prompts to the back and offers the next 4', () => {
    const g = run([newGame(), ...dealAll(), { type: 'redraw' }]);
    assert.equal(g.phase, 'pick');
    assert.deepEqual(g.choices, ['e', 'f', 'g', 'a']);
    assert.deepEqual(g.deck, ['b', 'c', 'd']);
  });
  it('only works while the captain is picking', () => {
    const dealing = run([newGame()]);
    assert.equal(roundReducer(dealing, { type: 'redraw' }), dealing);
  });
});

describe('editing players mid-game', () => {
  const extra: Player = { id: 'p9', name: 'Ben', color: '#000' };
  const atReveal = () =>
    run([
      newGame(),
      ...dealAll(),
      { type: 'pick', promptId: 'a' },
      ...ids.map((id, slot): RoundAction => ({ type: 'place', playerId: id, slot })),
      { type: 'lockIn' },
    ]);
  const next = (g: PhoneGame) => {
    const upcoming = g.pendingPlayers ?? g.players;
    return run([{ type: 'nextRound', numbers: dealNumbers(upcoming.map((p) => p.id), seededRng(3)) }], g);
  };

  it('queues edits during a round and applies them at the next round', () => {
    let g = atReveal();
    const edited = [players[0], extra, ...players.slice(1)];
    g = run([{ type: 'setPlayers', players: edited }], g);
    assert.equal(g.players.length, 4); // this round is untouched
    assert.equal(g.slots.length, 4);
    g = next(g);
    assert.deepEqual(g.players.map((p) => p.name), ['Mia', 'Ben', 'Jonas', 'Lea', 'Tom']);
    assert.equal(g.pendingPlayers, null);
    assert.ok(g.numbers['p9'] >= 1 && g.numbers['p9'] <= 10);
  });
  it('keeps the pointer on the current captain and moves one step in the new order', () => {
    // Mia captains round 1. Ben is seated right after her, so he captains next.
    let g = run([{ type: 'setPlayers', players: [players[0], extra, ...players.slice(1)] }], atReveal());
    assert.equal(nextCaptain(g).name, 'Ben');
    g = next(g);
    assert.equal(captain(g).name, 'Ben');
  });
  it('follows a reorder', () => {
    // New seating: Lea, Mia, Tom, Jonas. After Mia comes Tom.
    const reordered = [players[2], players[0], players[3], players[1]];
    const g = next(run([{ type: 'setPlayers', players: reordered }], atReveal()));
    assert.equal(captain(g).name, 'Tom');
  });
  it('passes the captaincy to whoever sits in the removed captain\'s seat', () => {
    // Mia (seat 0, captain) leaves: Jonas now sits in seat 0.
    const g = next(run([{ type: 'setPlayers', players: players.slice(1) }], atReveal()));
    assert.equal(captain(g).name, 'Jonas');
    assert.equal(g.players.length, 3);
  });
  it('rejects lists that are too short, too long or have duplicates', () => {
    const g = atReveal();
    assert.equal(roundReducer(g, { type: 'setPlayers', players: players.slice(0, 2) }), g);
    assert.equal(roundReducer(g, { type: 'setPlayers', players: [players[0], players[0], players[1]] }), g);
  });
  it('treats an unchanged list as no edit', () => {
    const g = run([{ type: 'setPlayers', players: [...players] }], atReveal());
    assert.equal(g.pendingPlayers, null);
  });
  it('refuses to start a round without a number for every player', () => {
    const g = run([{ type: 'setPlayers', players: [...players, extra] }], atReveal());
    assert.equal(roundReducer(g, { type: 'nextRound', numbers: dealNumbers(ids, seededRng(1)) }), g);
  });
});

describe('wrong cards (judged in reveal order)', () => {
  // Board with fixed numbers: slots left→right hold p0..p3.
  const board = (numbers: number[], revealOrder: string[]): PhoneGame => ({
    ...run([newGame()]),
    phase: 'reveal',
    slots: ['p0', 'p1', 'p2', 'p3'],
    numbers: { p0: numbers[0], p1: numbers[1], p2: numbers[2], p3: numbers[3] },
    revealed: revealOrder,
  });

  it('marks nothing when the order is right', () => {
    assert.deepEqual(wrongCards(board([2, 4, 7, 9], ['p0', 'p1', 'p2', 'p3'])), []);
  });
  it('marks a card that is out of order with the cards revealed before it', () => {
    // 2, 8, 5, 9: flipping left to right, 5 comes after 8 → wrong
    assert.deepEqual(wrongCards(board([2, 8, 5, 9], ['p0', 'p1', 'p2', 'p3'])), ['p2']);
  });
  it('depends on reveal order: the first-flipped card sets the reference', () => {
    // Same board, but 5 is flipped before 8: now 8 is the odd one out
    assert.deepEqual(wrongCards(board([2, 8, 5, 9], ['p0', 'p2', 'p1', 'p3'])), ['p1']);
  });
  it('ignores wrong cards in later comparisons', () => {
    // 3, 9, 4, 6 flipped left to right: 9 is fine at first, 4 is wrong (after 9),
    // then 6 is judged only against 3 and 9 → wrong again (6 < 9 but to its right)
    assert.deepEqual(wrongCards(board([3, 9, 4, 6], ['p0', 'p1', 'p2', 'p3'])), ['p2', 'p3']);
    // Flip 4 and 6 first: then 9 (between them) is the only wrong card
    assert.deepEqual(wrongCards(board([3, 9, 4, 6], ['p2', 'p3', 'p0', 'p1'])), ['p1']);
  });
  it('a card after a wrong one is right if it fits the non-wrong cards', () => {
    // 1, 10, 2, 3: flip 1, 10, then 2 is wrong (after 10); 3 is also below 10 → wrong
    assert.deepEqual(wrongCards(board([1, 10, 2, 3], ['p0', 'p1', 'p2', 'p3'])), ['p2', 'p3']);
    // flip 1, 2, 3 first: all fine; 10 sits between 1 and 2 → wrong, others stay right
    assert.deepEqual(wrongCards(board([1, 10, 2, 3], ['p0', 'p2', 'p3', 'p1'])), ['p1']);
  });
  it('gives each wrong player 1 shot and the captain 1 per wrong card', () => {
    // captain is p0 (Mia)
    const g = board([2, 8, 5, 9], ['p0', 'p1', 'p2', 'p3']);
    assert.deepEqual(roundShots(g), { p2: 1, p0: 1 });
    // captain's own card wrong: drinks for both
    const g2 = board([9, 2, 5, 7], ['p1', 'p2', 'p3', 'p0']);
    assert.deepEqual(wrongCards(g2), ['p0']);
    assert.deepEqual(roundShots(g2), { p0: 2 });
  });
});
