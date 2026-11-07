import { listNames, type Strings } from './en';

const plural = (n: number, one: string, many: string) => (n === 1 ? one : many);

export const de: Strings = {
  languageName: 'Deutsch',

  common: {
    back: 'Zurück',
    home: 'Start',
    settings: 'Einstellungen',
    close: 'Schließen',
    captain: 'Captain',
    roundOf: (round) => `Runde ${round}`,
    players: (n) => `${n} ${plural(n, 'Spieler', 'Spieler')}`,
    sips: (n) => `${n} ${plural(n, 'Schluck', 'Schlucke')}`,
  },

  spice: {
    names: ['Mild', 'Mittel', 'Scharf', 'Wild', 'Super wild'],
    level: 'Schärfe',
    flame: (level, name) => `Schärfe ${level} von 4, ${name}`,
    superLabel: 'Super',
    superA11y: 'Schärfe: super wild. Tippen für zurück zu wild',
  },

  kinds: { talk: 'Reden', act: 'Spielen', finish: 'Satz beenden' },
  kindsShort: { talk: 'Reden', act: 'Spielen', finish: 'Beenden' },

  drinking: {
    off: 'Ohne Trinken',
    on: 'Trinkspiel',
    heavy: 'Hardcore-Trinkspiel',
    a11y: (now, next) => `Trinkspiel: ${now}. Tippen für ${next}`,
  },

  home: {
    tagline: 'Alle bekommen eine geheime Zahl. Antworte passend dazu. Bringt euch der Captain in die richtige Reihenfolge?',
    cardMode: 'Kartenmodus',
    cardModeSub: 'Ihr habt die echten Zahlenkarten',
    phoneOnly: 'Nur Handy',
    phoneOnlySub: '3–10 Leute, ein Handy geht reihum',
    resume: 'Weiterspielen',
    resumeMeta: (round, players) => `Runde ${round} · ${players} Spieler`,
  },

  settings: {
    note: 'Wird auf diesem Handy gespeichert. Die Schärfe stellst du auf dem Startbildschirm ein.',
    language: 'Sprache',
    languageSub: 'App und Fragen. Gilt für neue Spiele.',
    easyScale: 'Einfache Skala',
    easyScaleSub: 'Einfachere Wörter für 1 und 10, wo eine Karte sie hat',
    acting: 'Schauspiel-Fragen',
    actingSub: 'Aus: nur Reden und Satz beenden',
    sound: 'Soundeffekte',
    soundSub: 'Klicks, Umdrehen, Buzzer und Anstoßen',
    haptics: 'Vibration',
    hapticsSub: 'Ein kurzes Brummen beim Tippen',
  },

  cards: {
    noPrompts: 'Keine passenden Fragen. Dreh die Schärfe hoch oder schalte Schauspiel-Fragen wieder ein.',
    hint: 'Irgendwo tippen für die nächste Frage',
    nextA11y: 'Nächste Frage',
  },

  roster: {
    whoIsPlaying: 'Wer spielt mit?',
    whoSub: (min, max) =>
      `${min} bis ${max} Leute, in Sitzreihenfolge. Der Captain wechselt reihum, angefangen bei Platz 1.`,
    deal: 'Zahlen verteilen',
    addMore: (n) => `Noch ${n} hinzufügen`,
    editTitle: 'Spieler',
    editSub: 'Änderungen gelten ab der nächsten Runde. Der Captain geht vom aktuellen Captain aus in der neuen Reihenfolge weiter.',
    backToGame: 'Zurück zum Spiel',
    needAtLeast: (n) => `Mindestens ${n} nötig`,
    badgeCaptain: 'Captain',
    badgeNext: 'Als Nächstes',
    addPlayer: 'Spieler hinzufügen',
    addPlayerA11y: 'Spieler hinzufügen',
    tableFull: 'Der Tisch ist voll',
    namePlaceholder: 'Name, dann Enter',
    playerName: 'Name',
    done: 'Fertig',
    tapSeatFor: (name) => `Tippe den Platz für ${name}`,
    tapToMove: 'Tippe jemanden an, um den Platz zu ändern',
    remove: (name) => `${name} entfernen`,
    seatTarget: (seat) => `Platz ${seat}: hierhin`,
    seatA11y: (name, seat) => `${name}, Platz ${seat}. Tippen zum Verschieben`,
  },

  game: {
    endGame: 'Spiel beenden',
    editPlayers: 'Spieler bearbeiten',
    noGame: 'Kein Spiel läuft.',
  },

  leave: {
    title: 'Spiel verlassen?',
    body: (round) =>
      `Ihr seid in Runde ${round}. Pausiere, um später vom Startbildschirm weiterzuspielen, oder beende das Spiel ganz.`,
    keepPlaying: 'Weiterspielen',
    pause: 'Pause & zum Start',
    end: 'Spiel beenden',
  },

  pick: {
    title: ', wähl die Frage für diese Runde',
    noPrompts: 'Keine Fragen passen zu deinen Einstellungen. Dreh die Schärfe hoch oder schalte Schauspiel-Fragen wieder ein.',
    hint: 'Tippe eine an, um sie zu spielen. Die anderen drei kommen zurück in den Stapel.',
    writeOwn: 'Eigene Frage',
  },

  custom: {
    title: 'Deine eigene Frage',
    question: 'Frage',
    questionPlaceholder: 'z. B. Wie mutig bist du bei Spinnen?',
    low: 'Was 1 bedeutet',
    high: 'Was 10 bedeutet',
    lowPlaceholder: 'Gar nicht',
    highPlaceholder: 'Total',
    cancel: 'Abbrechen',
    play: 'Die spielen wir',
  },

  deal: {
    progress: (round, player, of) => `Runde ${round} · Spieler ${player} von ${of}`,
    passTo: 'Gib das Handy an',
    note: 'Alle anderen wegschauen! Tippe auf den Kreis, um deine Zahl zu zeigen oder zu verstecken.',
    tapToSee: 'Tippen zum Ansehen',
    numberA11y: (n) => `Deine Zahl ist ${n}. Tippen zum Verstecken`,
    seeA11y: 'Tippen, um deine Zahl zu sehen',
    nextPlayer: 'Hab ich, nächste Person',
    toBoard: 'Hab ich · zum Spielfeld',
  },

  board: {
    toPlace: (n) => `Noch zu legen · ${n}`,
    allPlaced: 'Alle gelegt',
    lockedIn: 'Festgelegt',
    tapGlowing: 'Tippe die leuchtende Karte an',
    allRevealed: 'Alle aufgedeckt',
    revealed: (n, of) => `${n} von ${of} aufgedeckt`,
    satOut: (n) => ` · ${n} ${plural(n, 'setzt', 'setzen')} aus`,
    lockIn: 'Festlegen',
    lockInLeft: (n) => `Festlegen · noch ${n}`,
    next: (name) => `Weiter · ${name}`,
    chug: 'Exen!',
    chugBadge: 'EXEN',
    chugSub: (name) => `Alles falsch. ${name} muss ein Glas exen`,
    perfect: 'Perfekt!',
    perfectSub: (name, n) => `${name} verteilt ${n} ${plural(n, 'Schluck', 'Schlucke')}`,
    gives: (n) => `verteilt ${n}`,
    wrong: 'Falsch',
    cardA11y: (name, n) => `${name}, Zahl ${n}`,
    wrongA11y: ', falsch',
    belongedA11y: (seat) => `, gehörte auf Platz ${seat}`,
    revealA11y: (name) => `${name} aufdecken`,
  },

  dialogs: {
    notPlacedTitle: 'Nicht alle gelegt',
    notPlacedBody: (names) =>
      `${listNames(names, 'und')} ${plural(names.length, 'ist', 'sind')} noch nicht gelegt. Trotzdem festlegen? ${plural(
        names.length,
        'Diese Karte setzt',
        'Diese Karten setzen',
      )} diese Runde aus.`,
    keepRanking: 'Weiter sortieren',
    lockAnyway: 'Trotzdem festlegen',
    perfectRound: 'Perfekte Runde!',
    perfectOrder: 'Perfekte Reihenfolge!',
    drinkUp: 'Prost!',
    drinksThisRound: 'Getränke dieser Runde',
    handsOut: (name, n) =>
      `${name} hat alles richtig und verteilt ${n} ${plural(n, 'Schluck', 'Schlucke')} an wen auch immer.`,
    nobodyDrinks: 'Diese Runde trinkt niemand.',
    chug: 'EXEN',
    backToBoard: 'Zurück zum Spielfeld',
  },
};
