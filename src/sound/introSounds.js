import { playChime } from './speaker.js';

// The sounds of the opening scene. The names are the events of intro/timeline.js.
export function createIntroSounds(context, { createFilter, play, playNoise, playTone }, speaker) {
  let alarmFilter = null;

  return {
    chime: () => playChime(context, speaker),
    engine: () => playNoise('lowpass', 130, { loudness: 0.4, attack: 2, seconds: 20, hold: 16 }),
    alarm() {
      const siren = context.createOscillator();
      siren.type = 'sawtooth';
      // Two notes, one after the other
      for (let i = 0; i < 28; i++) siren.frequency.setValueAtTime(i % 2 ? 440 : 587, context.currentTime + i * 0.55);
      // It sounds far away until the capsule opens.
      alarmFilter = createFilter('lowpass', 320);
      play(siren, [alarmFilter], { loudness: 0.2, attack: 0.4, seconds: 15.4, hold: 12 });
    },
    steam() {
      alarmFilter?.frequency.linearRampToValueAtTime(1800, context.currentTime + 1.4);
      playNoise('highpass', 2600, { loudness: 0.22, attack: 0.05, seconds: 2.2 });
      playTone('triangle', 90, { to: 160, loudness: 0.3, seconds: 1.5 });
    },
    explosion() {
      playNoise('lowpass', 420, { loudness: 1, seconds: 2.6 });
      playTone('sine', 110, { to: 28, loudness: 0.65, seconds: 1.8 });
      playTone('sawtooth', 240, { to: 30, loudness: 0.12, seconds: 1.6 }); // the power goes down
    },
    door() {
      playNoise('lowpass', 900, { loudness: 0.8, attack: 0.005, seconds: 0.5 });
      playTone('square', 130, { to: 60, loudness: 0.15, seconds: 0.35 });
    },
    terminal: () => playTone('sine', 660, { to: 990, loudness: 0.15, seconds: 0.3 }),
  };
}
