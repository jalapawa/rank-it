// Sound effects. Every sound is loaded into its own player once, at app start
// (see preloadSounds in app/_layout.tsx), so it's ready the first time it's needed.
// Replaying a sound is "rewind to 0, then play".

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

const players: Partial<Record<SoundName, AudioPlayer>> = {};
let preloaded = false;

/** Loads every sound once. Safe to call more than once. */
export function preloadSounds() {
  if (preloaded) return;
  preloaded = true;
  // Mix with other audio, so music someone is playing at the party keeps going.
  setAudioModeAsync({ interruptionMode: 'mixWithOthers', playsInSilentMode: true }).catch((e) =>
    console.warn('[sound] audio mode failed', e),
  );
  for (const name of Object.keys(SOURCES) as SoundName[]) {
    try {
      const player = createAudioPlayer(SOURCES[name]);
      player.volume = 1;
      players[name] = player;
    } catch (e) {
      console.warn(`[sound] could not load ${name}`, e);
    }
  }
}

/** Plays a sound effect, unless sounds are switched off in Settings. */
export function playSound(name: SoundName) {
  if (!useSettings.getState().sound) return;
  preloadSounds();
  const player = players[name];
  if (!player) {
    console.warn(`[sound] ${name} isn't loaded`);
    return;
  }
  try {
    // Rewind first, then play once the rewind has happened; playing before the
    // seek completes can be ignored on Android.
    player
      .seekTo(0)
      .then(() => player.play())
      .catch((e) => {
        console.warn(`[sound] seek failed for ${name}, playing anyway`, e);
        player.play();
      });
  } catch (e) {
    console.warn(`[sound] could not play ${name}`, e);
  }
}

/** For debugging: true once the players exist. */
export const soundsReady = () => preloaded && Object.keys(players).length === Object.keys(SOURCES).length;
