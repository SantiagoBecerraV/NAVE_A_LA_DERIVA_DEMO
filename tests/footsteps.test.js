import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { createFootsteps } from '../src/sound/footsteps.js';

// Keeps what each step would play.
function listen(count, isRunning, recording = {}) {
  const played = [];
  const connect = (node) => node;
  const context = {
    createGain: () => ({ gain: {}, connect }),
    createBufferSource() {
      const source = { playbackRate: {}, connect, start: (delay, from, seconds) => played.push({ from, seconds, speed: source.playbackRate.value }) };
      return source;
    },
  };
  const playStep = createFootsteps(context, {}, () => recording);
  for (let i = 0; i < count; i++) playStep(isRunning);
  return played;
}

describe('footsteps', () => {
  it('go through the whole recording, and then start again', () => {
    const file = readFileSync('src/sound/steps.wav');
    const seconds = (file.length - 44) / 2 / 44100; // 44 bytes of header, and 2 bytes for each sample
    const steps = listen(9, false);
    expect(new Set(steps.map(({ from }) => from)).size).toBe(8);
    expect(steps[8].from).toBe(steps[0].from);
    expect(steps[7].from + steps[7].seconds).toBeCloseTo(seconds, 2);
  });

  it('are faster when the player runs', () => {
    const [walking, running] = [false, true].map((isRunning) => listen(50, isRunning).map(({ speed }) => speed));
    expect(Math.min(...running)).toBeGreaterThan(Math.max(...walking));
  });

  it('are silent while the recording is not ready', () => {
    expect(listen(1, false, null)).toEqual([]);
  });
});
