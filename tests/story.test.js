import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { getPlace } from '../src/start/solarSystem.js';
import { COVER, DURATION, EVENTS, getMoment, LINES, SETUP } from '../src/start/storyTimeline.js';

const getDistance = (a, b) => Math.hypot(...a.slice(0, 3).map((value, i) => value - b[i]));

describe('story before the game', () => {
  it('starts where the screen to choose the difficulty ends', () => {
    expect(getMoment(0).camera).toEqual(SETUP);
    expect(getMoment(0)).toMatchObject({ dark: 0, blast: 0, shake: 0, lines: 0 });
  });

  it('ends in black with every sentence told, like the closed eyes of the next scene', () => {
    expect(getMoment(DURATION)).toMatchObject({ dark: 1, blast: 0, push: 0, lines: LINES.length });
  });

  it('has an audio file for every sentence, and time to say it', () => {
    LINES.forEach(({ id, from }, i) => {
      expect(existsSync(new URL(`../src/sound/voice/${id}.mp3`, import.meta.url)), id).toBe(true);
      expect((LINES[i + 1]?.from ?? DURATION) - from, id).toBeGreaterThan(2.5);
    });
  });

  it('has every event inside the story', () => {
    for (const { time } of EVENTS) {
      expect(time).toBeGreaterThan(0);
      expect(time).toBeLessThan(DURATION);
    }
  });

  it('never goes through a planet', () => {
    for (let time = 0; time < DURATION; time += 0.05) {
      const { camera, place } = getMoment(time);
      for (const [name, size] of [['earth', 1.6], ['jupiter', 5.6], ['saturn', 5.4]]) {
        expect(getDistance(camera, getPlace(name)), `camera and ${name} at ${time}`).toBeGreaterThan(size);
        expect(getDistance(place, getPlace(name)), `ship and ${name} at ${time}`).toBeGreaterThan(size);
      }
    }
  });

  it('keeps the camera still in each shot for the people who asked for less movement', () => {
    const places = new Set();
    for (let time = 0; time < DURATION; time += 0.1) places.add(String(getMoment(time, true).camera));
    expect(places.size).toBe(4);
    expect(COVER).toHaveLength(6);
  });
});
