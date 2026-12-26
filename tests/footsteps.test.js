import { describe, expect, it } from 'vitest';
import { createFootsteps } from '../src/sound/footsteps.js';

// Keeps the notes and the noise of each step instead of playing them.
function listen(count, isRunning) {
  const steps = [];
  const save = (type, frequency, options) => steps.at(-1).push({ frequency, ...options });
  const playStep = createFootsteps({ playNoise: save, playTone: save });
  for (let i = 0; i < count; i++) {
    steps.push([]);
    playStep(isRunning);
  }
  return steps;
}
const getLast = (step) => Math.max(...step.map(({ delay = 0 }) => delay));

describe('footsteps', () => {
  it('never sound twice the same', () => {
    const heels = listen(20, false).map(([heel]) => heel.frequency);
    expect(new Set(heels).size).toBe(20);
  });

  it('are shorter when the player runs', () => {
    const walking = Math.min(...listen(50, false).map(getLast));
    const running = Math.max(...listen(50, true).map(getLast));
    expect(running).toBeLessThan(walking);
  });

  it('fade in before they end, so the browser can play them', () => {
    for (const sound of listen(50, true).flat()) expect(sound.attack).toBeLessThan(sound.seconds);
  });
});
