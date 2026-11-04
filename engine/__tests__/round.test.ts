/// <reference types="node" />
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { dealNumbers } from '../deal';
import { seededRng } from '../random';
import {
  allPlaced,
  captain,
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
