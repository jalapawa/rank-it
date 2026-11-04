/// <reference types="node" />
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { dealNumbers } from '../deal';
import { seededRng } from '../random';
import {
  allPlaced,
  captain,
  nextCaptain,
  correctSeats,
  nextToReveal,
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

describe('picking (each round starts here)', () => {
  it('opens a new game with the captain picking from 4 prompts', () => {
    const g = run([newGame()]);
    assert.equal(g.phase, 'pick');
    assert.equal(captain(g).name, 'Mia');
    assert.deepEqual(g.choices, ['a', 'b', 'c', 'd']);
    assert.deepEqual(g.deck, ['e', 'f', 'g']);
  });
  it('uses the chosen prompt, sends the other 3 to the back, then moves to dealing', () => {
    const g = run([newGame(), { type: 'pick', promptId: 'c' }]);
    assert.equal(g.phase, 'deal');
    assert.equal(g.promptId, 'c');
    assert.deepEqual(g.deck, ['e', 'f', 'g', 'a', 'b', 'd']);
  });
  it('ignores a prompt that was not offered', () => {
    const before = run([newGame()]);
    assert.equal(roundReducer(before, { type: 'pick', promptId: 'g' }), before);
  });
});

describe('dealing (after the pick)', () => {
  it('starts with the captain and passes the phone in seating order', () => {
    let g = run([newGame(), { type: 'pick', promptId: 'a' }]);
    assert.equal(currentDealPlayer(g)?.name, 'Mia');
    g = run([{ type: 'dealNext' }], g);
    assert.equal(currentDealPlayer(g)?.name, 'Jonas');
  });
  it('moves to the board after the last player, with one slot per player', () => {
    const g = run([newGame(), { type: 'pick', promptId: 'a' }, ...dealAll()]);
    assert.equal(g.phase, 'rank');
    assert.equal(g.slots.length, 4);
  });
  it("can't deal before the prompt is picked", () => {
    const picking = run([newGame()]);
    assert.equal(roundReducer(picking, { type: 'dealNext' }), picking);
  });
});

describe('ranking', () => {
  const ranking = () => run([newGame(), { type: 'pick', promptId: 'a' }, ...dealAll()]);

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
      { type: 'pick', promptId: 'a' },
      ...dealAll(),
      ...ids.map((id, slot): RoundAction => ({ type: 'place', playerId: id, slot })),
      { type: 'lockIn' },
    ]);

  it('flips each card once, left to right', () => {
    const g = run([{ type: 'reveal', playerId: 'p0' }, { type: 'reveal', playerId: 'p0' }], locked());
    assert.deepEqual(g.revealed, ['p0']);
  });
  it('rotates the captain, deals fresh numbers and opens with the pick', () => {
    const numbers = dealNumbers(ids, seededRng(99));
    const g = run([{ type: 'nextRound', numbers }], locked());
    assert.equal(g.round, 2);
    assert.equal(captain(g).name, 'Jonas');
    assert.equal(g.phase, 'pick');
    assert.equal(g.choices.length, 4);
    assert.equal(currentDealPlayer(g)?.name, 'Jonas'); // the new captain will hold the phone first
    assert.deepEqual(g.numbers, numbers);
    assert.deepEqual(g.revealed, []);
  });
  it('wraps the captain back to the first player', () => {
    let g = locked();
    for (let r = 0; r < players.length; r++) {
      g = run([{ type: 'nextRound', numbers: dealNumbers(ids, seededRng(r)) }], g);
      g = run([{ type: 'pick', promptId: g.choices[0] }, ...dealAll()], g);
      g = { ...g, phase: 'reveal' };
    }
    assert.equal(captain(g).name, 'Mia');
  });
  it('tops the deck up when fewer than 4 prompts are left for the next round', () => {
    const g = run(
      [{ type: 'nextRound', numbers: dealNumbers(ids, seededRng(5)), refill: ['y', 'z', 'w', 'v'] }],
      { ...locked(), deck: ['x', 'y'] },
    );
    assert.deepEqual(g.choices, ['x', 'y', 'z', 'w']);
  });
  it('rejects actions from the wrong phase', () => {
    const picking = run([newGame()]);
    assert.equal(roundReducer(picking, { type: 'lockIn' }), picking);
    assert.equal(roundReducer(picking, { type: 'nextRound', numbers: {} }), picking);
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
    const g = run([newGame(), { type: 'redraw' }]);
    assert.equal(g.phase, 'pick');
    assert.deepEqual(g.choices, ['e', 'f', 'g', 'a']);
    assert.deepEqual(g.deck, ['b', 'c', 'd']);
  });
  it('only works while the captain is picking', () => {
    const dealing = run([newGame(), { type: 'pick', promptId: 'a' }]);
    assert.equal(roundReducer(dealing, { type: 'redraw' }), dealing);
  });
});

describe('editing players mid-game', () => {
  const extra: Player = { id: 'p9', name: 'Ben', color: '#000' };
  const atReveal = () =>
    run([
      newGame(),
      { type: 'pick', promptId: 'a' },
      ...dealAll(),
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

describe('wrong cards (revealed left to right)', () => {
  // Board with fixed numbers: slots left→right hold p0..p3; p0 (Mia) is captain.
  const board = (numbers: number[], revealedCount: number): PhoneGame => ({
    ...run([newGame()]),
    phase: 'reveal',
    slots: ['p0', 'p1', 'p2', 'p3'],
    numbers: { p0: numbers[0], p1: numbers[1], p2: numbers[2], p3: numbers[3] },
    revealed: ['p0', 'p1', 'p2', 'p3'].slice(0, revealedCount),
  });

  it('only lets the next card from the left be flipped', () => {
    let g = board([2, 4, 7, 9], 0);
    assert.equal(nextToReveal(g), 'p0');
    assert.equal(roundReducer(g, { type: 'reveal', playerId: 'p2' }), g); // skipping ahead does nothing
    g = run([{ type: 'reveal', playerId: 'p0' }], g);
    assert.equal(nextToReveal(g), 'p1');
    g = run([{ type: 'reveal', playerId: 'p1' }, { type: 'reveal', playerId: 'p2' }, { type: 'reveal', playerId: 'p3' }], g);
    assert.equal(nextToReveal(g), undefined);
  });
  it('marks nothing when every card is higher than the one before', () => {
    assert.deepEqual(wrongCards(board([2, 4, 7, 9], 4)), []);
  });
  it('knows where each card truly belongs', () => {
    // 2, 9, 5, 7 sorted is 2, 5, 7, 9
    assert.deepEqual(correctSeats(board([2, 9, 5, 7], 0)), { p0: 0, p2: 1, p3: 2, p1: 3 });
  });
  it('blames whichever of the two cards is further from its true seat', () => {
    // 4, 5, 2, 9: 2 belongs in seat 0 (2 off), 5 in seat 2 (1 off) → 2 is wrong
    assert.deepEqual(wrongCards(board([4, 5, 2, 9], 4)), ['p2']);
    // 2, 9, 5, 7: 9 belongs in seat 3 (2 off), 5 in seat 1 (1 off) → 9 is wrong
    assert.deepEqual(wrongCards(board([2, 9, 5, 7], 4)), ['p1']);
    // 9, 2, 5, 7: 9 belongs at the end (3 off), 2 at the start (1 off) → 9 is wrong
    assert.deepEqual(wrongCards(board([9, 2, 5, 7], 4)), ['p0']);
  });
  it('blames the newly flipped card on a tie', () => {
    // 1, 3, 2, 4: 3 and 2 are swapped neighbours, both 1 seat off → the 2 (flipped second)
    assert.deepEqual(wrongCards(board([1, 3, 2, 4], 4)), ['p2']);
  });
  it('can mark several cards across the row', () => {
    // 4, 3, 2, 1 sorted is 1, 2, 3, 4
    assert.deepEqual(wrongCards(board([4, 3, 2, 1], 4)), ['p0', 'p2', 'p3']);
  });
  it('only judges cards that have been revealed (a card can turn wrong later)', () => {
    assert.deepEqual(wrongCards(board([2, 9, 5, 7], 2)), []); // 9 looks fine for now…
    assert.deepEqual(wrongCards(board([2, 9, 5, 7], 3)), ['p1']); // …until 5 shows it's out of place
  });
  it('gives each wrong player 1 shot and the captain 1 per wrong card, own card counted once', () => {
    assert.deepEqual(roundShots(board([2, 9, 5, 7], 4)), { p1: 1, p0: 1 });
    assert.deepEqual(roundShots(board([4, 3, 2, 1], 4)), { p2: 1, p3: 1, p0: 3 }); // captain p0 wrong too: counted once
    assert.deepEqual(roundShots(board([2, 4, 7, 9], 4)), {});
  });
});
