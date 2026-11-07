import { type Strings } from './en';

const plural = (n: number, one: string, many: string) => (n === 1 ? one : many);

/** "Mia", "Mia y Leo", "Mia, Leo y Sam" (Spanish "y" becomes "e" before an i- sound). */
function listNamesEs(names: string[]): string {
  if (names.length <= 1) return names.join('');
  const last = names[names.length - 1];
  const and = /^(i|hi)(?![aeou])/i.test(last) ? 'e' : 'y';
  return `${names.slice(0, -1).join(', ')} ${and} ${last}`;
}

export const es: Strings = {
  languageName: 'Español',

  common: {
    back: 'Atrás',
    home: 'Inicio',
    settings: 'Ajustes',
    close: 'Cerrar',
    captain: 'capitán',
    roundOf: (round) => `Ronda ${round}`,
    players: (n) => `${n} ${plural(n, 'jugador', 'jugadores')}`,
    sips: (n) => `${n} ${plural(n, 'trago', 'tragos')}`,
  },

  spice: {
    names: ['Suave', 'Medio', 'Picante', 'Salvaje', 'Súper salvaje'],
    level: 'Nivel de picante',
    flame: (level, name) => `Picante ${level} de 4, ${name}`,
    superLabel: 'Súper',
    superA11y: 'Picante: súper salvaje. Toca para volver a salvaje',
  },

  kinds: { talk: 'Habla', act: 'Actúa', finish: 'Termina la frase' },
  kindsShort: { talk: 'Habla', act: 'Actúa', finish: 'Termina' },

  drinking: {
    off: 'Sin beber',
    on: 'Con tragos',
    heavy: 'Modo borrachera',
    a11y: (now, next) => `Juego de beber: ${now}. Toca para ${next}`,
  },

  home: {
    tagline: 'Cada uno recibe un número secreto. Responde de acuerdo a él. ¿Sabrá el capitán ordenaros?',
    cardMode: 'Modo cartas',
    cardModeSub: 'Tenéis las cartas de números',
    phoneOnly: 'Solo móvil',
    phoneOnlySub: 'De 3 a 10 jugadores, un móvil que va pasando',
    resume: 'Continuar partida',
    resumeMeta: (round, players) => `Ronda ${round} · ${players} jugadores`,
  },

  settings: {
    note: 'Se guarda en este móvil. El picante se elige en la pantalla de inicio.',
    language: 'Idioma',
    languageSub: 'App y preguntas. Se aplica a partidas nuevas.',
    easyScale: 'Escala fácil',
    easyScaleSub: 'Palabras más sencillas para el 1 y el 10, si la carta las tiene',
    acting: 'Preguntas de actuar',
    actingSub: 'Desactivado: solo hablar y terminar la frase',
    sound: 'Efectos de sonido',
    soundSub: 'Clics, giros, zumbidos y brindis',
    haptics: 'Vibración',
    hapticsSub: 'Una pequeña vibración al tocar',
  },

  cards: {
    noPrompts: 'No hay preguntas que encajen. Sube el picante o vuelve a activar las de actuar.',
    hint: 'Toca donde quieras para la siguiente pregunta',
    nextA11y: 'Siguiente pregunta',
  },

  roster: {
    whoIsPlaying: '¿Quién juega?',
    whoSub: (min, max) =>
      `De ${min} a ${max} jugadores, en el orden en que estáis sentados. El capitán va rotando, empezando por el asiento 1.`,
    deal: 'Repartir los números',
    addMore: (n) => `Añade ${n} más`,
    editTitle: 'Jugadores',
    editSub: 'Los cambios valen desde la próxima ronda. El capitán sigue a partir del capitán actual en el nuevo orden.',
    backToGame: 'Volver a la partida',
    needAtLeast: (n) => `Hacen falta al menos ${n}`,
    badgeCaptain: 'Capitán',
    badgeNext: 'Siguiente',
    addPlayer: 'Añadir jugador',
    addPlayerA11y: 'Añadir jugador',
    tableFull: 'La mesa está llena',
    namePlaceholder: 'Nombre y Enter',
    playerName: 'Nombre del jugador',
    done: 'Listo',
    tapSeatFor: (name) => `Toca el asiento para ${name}`,
    tapToMove: 'Toca a alguien para cambiarle de asiento',
    remove: (name) => `Quitar a ${name}`,
    seatTarget: (seat) => `Asiento ${seat}: mover aquí`,
    seatA11y: (name, seat) => `${name}, asiento ${seat}. Toca para mover`,
  },

  game: {
    endGame: 'Terminar partida',
    editPlayers: 'Editar jugadores',
    noGame: 'No hay ninguna partida.',
  },

  leave: {
    title: '¿Salir de la partida?',
    body: (round) =>
      `Estáis en la ronda ${round}. Pausa para seguir más tarde desde el inicio, o termínala del todo.`,
    keepPlaying: 'Seguir jugando',
    pause: 'Pausar e ir al inicio',
    end: 'Terminar partida',
  },

  pick: {
    title: ', elige la pregunta de esta ronda',
    noPrompts: 'Ninguna pregunta encaja con tus ajustes. Sube el picante o vuelve a activar las de actuar.',
    hint: 'Toca una para jugarla. Las otras tres vuelven al mazo.',
    writeOwn: 'Escribe la tuya',
  },

  custom: {
    title: 'Tu propia pregunta',
    question: 'Pregunta',
    questionPlaceholder: 'p. ej. ¿Cómo de valiente eres con las arañas?',
    low: 'Qué significa 1',
    high: 'Qué significa 10',
    lowPlaceholder: 'Nada',
    highPlaceholder: 'Totalmente',
    cancel: 'Cancelar',
    play: 'Jugar esta',
  },

  deal: {
    progress: (round, player, of) => `Ronda ${round} · Jugador ${player} de ${of}`,
    passTo: 'Pásale el móvil a',
    note: '¡Los demás, no miréis! Toca el círculo para ver u ocultar tu número.',
    tapToSee: 'Toca para ver',
    numberA11y: (n) => `Tu número es ${n}. Toca para ocultarlo`,
    seeA11y: 'Toca para ver tu número',
    nextPlayer: 'Visto, siguiente',
    toBoard: 'Visto · al tablero',
  },

  board: {
    toPlace: (n) => `Por colocar · ${n}`,
    allPlaced: 'Todas colocadas',
    lockedIn: 'Confirmado',
    tapGlowing: 'Toca la carta que brilla',
    allRevealed: 'Todas descubiertas',
    revealed: (n, of) => `${n} de ${of} descubiertas`,
    satOut: (n) => ` · ${n} ${plural(n, 'se queda', 'se quedan')} fuera`,
    lockIn: 'Confirmar',
    lockInLeft: (n) => `Confirmar · faltan ${n}`,
    next: (name) => `Siguiente · ${name}`,
    chug: '¡Fondo!',
    chugBadge: 'FONDO',
    chugSub: (name) => `Todas mal. ${name} se bebe un vaso de un trago`,
    perfect: '¡Perfecto!',
    perfectSub: (name, n) => `${name} reparte ${n} ${plural(n, 'trago', 'tragos')}`,
    gives: (n) => `reparte ${n}`,
    wrong: 'Mal',
    cardA11y: (name, n) => `${name}, número ${n}`,
    wrongA11y: ', mal',
    belongedA11y: (seat) => `, iba en el asiento ${seat}`,
    revealA11y: (name) => `Descubrir a ${name}`,
  },

  dialogs: {
    notPlacedTitle: 'No están todos colocados',
    notPlacedBody: (names) =>
      `${listNamesEs(names)} ${plural(names.length, 'sigue', 'siguen')} en la bandeja. ¿Confirmar igualmente? ${plural(
        names.length,
        'Esa carta se queda',
        'Esas cartas se quedan',
      )} fuera esta ronda.`,
    keepRanking: 'Seguir ordenando',
    lockAnyway: 'Confirmar igualmente',
    perfectRound: '¡Ronda perfecta!',
    perfectOrder: '¡Orden perfecto!',
    drinkUp: '¡A beber!',
    drinksThisRound: 'Tragos de esta ronda',
    handsOut: (name, n) =>
      `${name} lo ha clavado y reparte ${n} ${plural(n, 'trago', 'tragos')} a quien quiera.`,
    nobodyDrinks: 'Esta ronda no bebe nadie.',
    chug: 'FONDO',
    backToBoard: 'Volver al tablero',
  },
};
