import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { DURATION, EVENTS, LINES, getMoment } from '../src/intro/timeline.js';
import { START_POSITION, TERMINAL_POSITIONS } from '../src/world/room.js';

describe('opening scene', () => {
  it('starts asleep inside the closed capsule', () => {
    expect(getMoment(0)).toMatchObject({ eyes: 0, capsule: 0, bands: 1, line: '' });
  });

  it('leaves the ship ready to play: dark, locked and with the player at the start', () => {
    const moment = getMoment(DURATION);
    expect(moment).toMatchObject({ eyes: 1, blur: 0, capsule: 1, lights: 0, alert: 0, door: 0, shake: 0, bands: 0, line: '' });
    expect(moment.camera).toEqual([START_POSITION.x, 1.65, START_POSITION.z, 0, 0]);
  });

  it('looks at the first terminal when the voice asks to repair them', () => {
    const [x, , z, turn] = getMoment(19).camera;
    const [target] = TERMINAL_POSITIONS;
    expect(turn).toBeCloseTo(Math.atan2(x - target.x, z - target.z), 1);
  });

  it('never moves the camera in jumps', () => {
    for (let time = 0; time < DURATION; time += 0.02) {
      const before = getMoment(time).camera;
      getMoment(time + 0.02).camera.forEach((value, i) => expect(Math.abs(value - before[i])).toBeLessThan(0.08));
    }
  });

  // Three flashes per second can cause seizures.
  it('never flashes fast', () => {
    const turnsOn = [];
    for (let time = 0; time < DURATION; time += 0.01) {
      const [before, now, after] = [time - 0.01, time, time + 0.01].map((moment) => getMoment(moment).lights);
      if (now > before && now >= after) turnsOn.push(time);
    }
    for (const time of turnsOn) expect(turnsOn.filter((other) => other >= time && other < time + 1).length).toBeLessThan(3);
  });

  it('has an audio file for every line of the ship', () => {
    for (const { id } of LINES) expect(existsSync(new URL(`../src/sound/voice/${id}.mp3`, import.meta.url)), id).toBe(true);
  });

  it('has every event inside the scene', () => {
    for (const { time } of EVENTS) {
      expect(time).toBeGreaterThan(0);
      expect(time).toBeLessThan(DURATION);
    }
  });
});
