// Every text the app shows, in English. This object's shape is the contract:
// de.ts and es.ts are typed against it, so a missing or misspelled key in a
// translation is a type error, not a blank button on the phone.
//
// Texts with a name or number in them are small functions, because word
// order and plurals differ between languages ("2 left" / "noch 2" / "quedan 2").

const plural = (n: number, one: string, many: string) => (n === 1 ? one : many);

export const en = {
  languageName: 'English',

  common: {
    back: 'Back',
    home: 'Home',
    settings: 'Settings',
    close: 'Close',
    captain: 'captain',
    roundOf: (round: number) => `Round ${round}`,
    players: (n: number) => `${n} ${plural(n, 'player', 'players')}`,
    sips: (n: number) => `${n} ${plural(n, 'sip', 'sips')}`,
  },

  spice: {
    names: ['Mild', 'Medium', 'Spicy', 'Wild', 'Super wild'],
    level: 'Spice level',
    flame: (level: number, name: string) => `Spice ${level} of 4, ${name}`,
    superLabel: 'Super',
    superA11y: 'Spice: super wild. Tap to go back to wild',
  },

  kinds: { talk: 'Talk', act: 'Act', finish: 'Finish the sentence' },
  kindsShort: { talk: 'Talk', act: 'Act', finish: 'Finish' },

  drinking: {
    off: 'No drinks',
    on: 'Drinks',
    heavy: 'Heavy drinking',
    a11y: (now: string, next: string) => `Drinking game: ${now}. Tap for ${next}`,
  },

  home: {
    tagline: 'Everyone gets a secret number. Answer in character. Can the captain put you in order?',
    cardMode: 'Card mode',
    cardModeSub: 'You have the physical number cards',
    phoneOnly: 'Phone only',
    phoneOnlySub: '3–10 players, one phone passed around',
    resume: 'Resume game',
    resumeMeta: (round: number, players: number) => `Round ${round} · ${players} players`,
  },

  settings: {
    note: 'Saved on this phone. Spice lives on the home screen.',
    language: 'Language',
    languageSub: 'App and prompts. Applies to new games.',
    easyScale: 'Easy scale',
    easyScaleSub: 'Plainer words for what 1 and 10 mean, where a card has them',
    acting: 'Acting prompts',
    actingSub: 'Off: only talk and finish-the-sentence prompts',
    sound: 'Sound effects',
    soundSub: 'Clicks, flips, buzzers and clinks',
    haptics: 'Haptics',
    hapticsSub: 'A small buzz on taps',
  },

  cards: {
    noPrompts: 'No prompts match. Raise the spice or turn acting prompts back on.',
    hint: 'Tap anywhere for the next prompt',
    nextA11y: 'Next prompt',
  },

  roster: {
    whoIsPlaying: "Who's playing?",
    whoSub: (min: number, max: number) =>
      `${min} to ${max} players, in seating order. The captain role goes round the table, starting with seat 1.`,
    deal: 'Deal the numbers',
    addMore: (n: number) => `Add ${n} more`,
    editTitle: 'Players',
    editSub: 'Changes apply from the next round. The captain role carries on from the current captain in the new order.',
    backToGame: 'Back to the game',
    needAtLeast: (n: number) => `Need at least ${n}`,
    badgeCaptain: 'Captain',
    badgeNext: 'Next',
    addPlayer: 'Add a player',
    addPlayerA11y: 'Add player',
    tableFull: 'Table is full',
    namePlaceholder: 'Name, then Enter',
    playerName: 'Player name',
    done: 'Done',
    tapSeatFor: (name: string) => `Tap the seat for ${name}`,
    tapToMove: 'Tap a player to change their seat',
    remove: (name: string) => `Remove ${name}`,
    seatTarget: (seat: number) => `Seat ${seat}: move here`,
    seatA11y: (name: string, seat: number) => `${name}, seat ${seat}. Tap to move`,
  },

  game: {
    endGame: 'End game',
    editPlayers: 'Edit players',
    noGame: 'No game running.',
  },

  leave: {
    title: 'Leave the game?',
    body: (round: number) =>
      `You're in round ${round}. Pause to pick it up later from the home screen, or end it for good.`,
    keepPlaying: 'Keep playing',
    pause: 'Pause & go home',
    end: 'End game',
  },

  pick: {
    title: ', pick this round’s prompt', // follows the captain's name
    noPrompts: 'No prompts match your settings. Raise the spice or turn acting prompts back on.',
    hint: 'Tap one to play it. The other three go back into the deck.',
    writeOwn: 'Write your own',
  },

  custom: {
    title: 'Your own prompt',
    question: 'Prompt',
    questionPlaceholder: 'e.g. How brave are you around spiders?',
    low: 'What 1 means',
    high: 'What 10 means',
    lowPlaceholder: 'Not at all',
    highPlaceholder: 'Completely',
    cancel: 'Cancel',
    play: 'Play this one',
  },

  deal: {
    progress: (round: number, player: number, of: number) => `Round ${round} · Player ${player} of ${of}`,
    passTo: 'Pass the phone to',
    note: 'Everyone else, look away! Tap the circle to see or hide your number.',
    tapToSee: 'Tap to see',
    numberA11y: (n: number) => `Your number is ${n}. Tap to hide`,
    seeA11y: 'Tap to see your number',
    nextPlayer: 'Got it, next player',
    toBoard: 'Got it · to the board',
  },

  board: {
    toPlace: (n: number) => `To place · ${n}`,
    allPlaced: 'All placed',
    lockedIn: 'Locked in',
    tapGlowing: 'Tap the glowing card',
    allRevealed: 'All revealed',
    revealed: (n: number, of: number) => `${n} of ${of} revealed`,
    satOut: (n: number) => ` · ${n} sat out`,
    lockIn: 'Lock in',
    lockInLeft: (n: number) => `Lock in · ${n} left`,
    next: (name: string) => `Next · ${name}`,
    chug: 'Chug!',
    chugBadge: 'CHUG',
    chugSub: (name: string) => `Every card wrong. ${name} chugs a glass`,
    perfect: 'Perfect!',
    perfectSub: (name: string, n: number) => `${name} hands out ${n} ${plural(n, 'sip', 'sips')}`,
    gives: (n: number) => `gives ${n}`,
    wrong: 'Wrong',
    cardA11y: (name: string, n: number) => `${name}, number ${n}`,
    wrongA11y: ', wrong',
    belongedA11y: (seat: number) => `, belonged in seat ${seat}`,
    revealA11y: (name: string) => `Reveal ${name}`,
  },

  dialogs: {
    notPlacedTitle: "Not everyone's placed",
    notPlacedBody: (names: string[]) =>
      `${listNames(names, 'and')} ${plural(names.length, 'is', 'are')} still in the tray. Lock in anyway? Their ${plural(
        names.length,
        'card sits',
        'cards sit',
      )} this round out.`,
    keepRanking: 'Keep ranking',
    lockAnyway: 'Lock in anyway',
    perfectRound: 'Perfect round!',
    perfectOrder: 'Perfect order!',
    drinkUp: 'Drink up!',
    drinksThisRound: 'Drinks this round',
    handsOut: (name: string, n: number) =>
      `${name} got every card right and hands out ${n} ${plural(n, 'sip', 'sips')} to anyone they like.`,
    nobodyDrinks: 'Nobody drinks this round.',
    chug: 'CHUG',
    backToBoard: 'Back to the board',
  },
};

/** "Mia", "Mia and Leo", "Mia, Leo and Sam" with the given word for "and". */
export function listNames(names: string[], and: string): string {
  if (names.length <= 1) return names.join('');
  return `${names.slice(0, -1).join(', ')} ${and} ${names[names.length - 1]}`;
}

export type Strings = typeof en;
