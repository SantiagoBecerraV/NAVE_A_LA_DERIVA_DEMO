import { describe, expect, it } from 'vitest';
import { HALLWAYS } from '../src/world/hallways.js';
import { getShockAt } from '../src/world/impact.js';
import { movePlayer, PLAYER_RADIUS, RUN_SPEED } from '../src/world/movement.js';
import { getPlace, getWalls } from '../src/world/tunnel.js';

const FRAME = 0.05; // seconds, the longest one of the game

describe('hallways', () => {
  it.each(HALLWAYS.map((hallway, i) => [i + 1, hallway]))('number %i has its exit in front of its entry', (_, hallway) => {
    const tunnel = { ...hallway, startZ: 0 };
    expect(getPlace(0, 0, tunnel).x).toBeCloseTo(0);
    expect(getPlace(hallway.length, 0, tunnel).x).toBeCloseTo(0);
    // The last part is straight.
    expect(getPlace(hallway.length - hallway.chamber, 0, tunnel).x).toBeCloseTo(0);
  });

  // The player only presses W and slides along the walls.
  it.each(HALLWAYS.map((hallway, i) => [i + 1, hallway]))('a player can run through number %i without crossing a wall', (_, hallway) => {
    const tunnel = { ...hallway, startZ: 0 };
    const walls = getWalls(tunnel);
    for (const x of [-0.6, 0, 0.6]) {
      let position = { x, z: 0 };
      for (let time = 0; time < 12 && position.z > -hallway.length; time += FRAME) {
        position = movePlayer(position, { x: 0, z: -RUN_SPEED * FRAME }, walls);
        const { x: middle, turn } = getPlace(-position.z, 0, tunnel);
        const side = Math.abs(position.x - middle) * Math.cos(turn);
        expect(side).toBeLessThan(hallway.walkWidth - PLAYER_RADIUS + 0.1);
      }
      expect(position.z).toBeLessThanOrEqual(-hallway.length);
    }
  });

  it('only the second one has bends, and they hide the exit', () => {
    expect(HALLWAYS.map(({ bend }) => Boolean(bend))).toEqual([false, true, false, false]);
    // It is also the one with the hit, so nobody runs there.
    expect(HALLWAYS.map(({ noRunning }) => Boolean(noRunning))).toEqual([false, true, false, false]);
    const tunnel = { ...HALLWAYS[1], startZ: 0 };
    // In the middle, the left wall is more to the right than any place of the door.
    expect(getPlace(7.7, -tunnel.outline[1][0], tunnel).x).toBeGreaterThan(1);
  });
});

describe('impact', () => {
  it('starts strong, and later there is light and nothing moves', () => {
    expect(getShockAt(-0.1)).toEqual({ shake: 0, dark: 0 });
    expect(getShockAt(0)).toEqual({ shake: 1, dark: 0 }); // the glass breaks with light
    expect(getShockAt(0.5).dark).toBe(1);
    expect(getShockAt(2)).toEqual({ shake: 0, dark: 0 });
  });

  it('never flashes more than three times', () => {
    let changes = 0;
    for (let time = 0; time < 3; time += 0.01) if (getShockAt(time).dark - getShockAt(time + 0.01).dark > 0.5) changes += 1;
    expect(changes).toBeLessThanOrEqual(3);
  });
});
