// Sound effects. Each sound is loaded once into its own player the first time
// any sound plays, then reused: replaying is just "rewind and play".

import { createAudioPlayer, setAudioModeAsync, type AudioPlayer } from 'expo-audio';

import { useSettings } from '../store/settings';

const SOURCES = {
  tap: require('../assets/sounds/tap.wav'),
  select: require('../assets/sounds/select.wav'),
  flip: require('../assets/sounds/flip.wav'),
  lock: require('../assets/sounds/lock.wav'),
  reveal: require('../assets/sounds/reveal.wav'),
  wrong: require('../assets/sounds/wrong.wav'),
  shot: require('../assets/sounds/shot.wav'),
  swipe: require('../assets/sounds/swipe.wav'),
  chime: require('../assets/sounds/chime.wav'),
} as const;

export type SoundName = keyof typeof SOURCES;

let players: Record<SoundName, AudioPlayer> | null = null;

function load(): Record<SoundName, AudioPlayer> {
  if (players) return players;
  // Mix with other audio, so music someone is playing at the party keeps going.
  void setAudioModeAsync({ interruptionMode: 'mixWithOthers', playsInSilentMode: false }).catch(() => {});
  const loaded = {} as Record<SoundName, AudioPlayer>;
  for (const name of Object.keys(SOURCES) as SoundName[]) loaded[name] = createAudioPlayer(SOURCES[name]);
  players = loaded;
  return loaded;
}

/** Plays a sound effect, unless sounds are switched off in Settings. */
export function playSound(name: SoundName) {
  if (!useSettings.getState().sound) return;
  try {
    const player = load()[name];
    void player.seekTo(0).catch(() => {});
    player.play();
  } catch {
    // A sound failing to play should never break the game.
  }
}
