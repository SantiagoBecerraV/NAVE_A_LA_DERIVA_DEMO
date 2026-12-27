import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { addPlayTime, getScore, loadPlayTime, savePlayTime } from '../src/game/playTime.js';
import { DOCKED, getMoment, SCENES } from '../src/finale/timeline.js';
import { HALL_BUTTONS, HALL_OBSTACLES, HALL_START } from '../src/world/hall.js';
import { canUse, movePlayer, RUN_SPEED } from '../src/world/movement.js';
import { PORT_Z, SHUTTLE_PORT } from '../src/world/station.js';

describe('time of the whole game', () => {
  const createStorage = () => {
    const values = {};
    return { getItem: (key) => values[key] ?? null, setItem: (key, value) => (values[key] = value) };
  };

  it('adds all the levels, and the total is the sum of the rows', () => {
    const times = [];
    addPlayTime(times, 0, 40.6);
    addPlayTime(times, 0, 30.2); // another attempt
    addPlayTime(times, 1, 125.9);
    expect(getScore(times, ['A', 'B'])).toEqual({ rows: [{ name: 'A', time: '1:10', seconds: 70 }, { name: 'B', time: '2:05', seconds: 125 }], total: '3:15' });
  });

  it('shows a line for the levels that nobody played', () => {
    const times = [];
    addPlayTime(times, 2, 61);
    expect(getScore(times, ['A', 'B', 'C'])).toEqual({
      rows: [{ name: 'A', time: '—', seconds: 0 }, { name: 'B', time: '—', seconds: 0 }, { name: 'C', time: '1:01', seconds: 61 }],
      total: '1:01',
    });
  });

  it('survives a restart of the level, and starts from zero in a new game', () => {
    const storage = createStorage();
    expect(loadPlayTime(storage, 0)).toEqual([]);
    savePlayTime(storage, [50]);
    expect(loadPlayTime(storage, 0)).toEqual([50]); // the first level again
    savePlayTime(storage, [50, 20]);
    expect(loadPlayTime(storage, 1)).toEqual([50, 20]);
    expect(loadPlayTime(storage, 0)).toEqual([]);
  });

  it('keeps the levels that nobody played after saving', () => {
    const storage = createStorage();
    const times = [];
    addPlayTime(times, 4, 12);
    savePlayTime(storage, times);
    expect(getScore(loadPlayTime(storage, 4), ['A', 'B', 'C', 'D', 'E']).total).toBe('0:12');
  });
});

describe.each(Object.entries(SCENES))('scene "%s"', (name, scene) => {
  const at = (time) => getMoment(scene, time);

  it('has its rows in order and inside of the scene', () => {
    for (const track of Object.values(scene.tracks)) {
      const times = track.map(([time]) => time);
      expect(times).toEqual([...times].sort((a, b) => a - b));
      expect(times.at(-1)).toBeLessThanOrEqual(scene.duration);
    }
    for (const { time } of scene.events) expect(time).toBeLessThan(scene.duration);
    for (const { from, to } of scene.lines) expect(from).toBeLessThan(to);
  });

  it('starts in black, and ends without bands, without shaking and without text', () => {
    expect(at(0).eyes).toBe(0);
    expect(at(scene.duration)).toMatchObject({ eyes: 1, bands: 0, shake: 0, line: '' });
  });

  it('the camera only jumps between two shots', () => {
    const STEP = 1 / 60;
    let jumps = 0;
    for (let time = STEP; time < scene.duration; time += STEP) {
      const [before, after] = [at(time - STEP).camera, at(time).camera];
      if (Math.hypot(after[0] - before[0], after[1] - before[1], after[2] - before[2]) > 1) jumps += 1;
    }
    expect(jumps).toBe({ docking: 3, home: 2 }[name]);
  });
});

describe('scene of the arrival', () => {
  it('the ship only goes forward in each shot, and stops with its nose at the door of the station', () => {
    const { ship } = SCENES.docking.tracks;
    for (let i = 1; i < ship.length; i++) expect(ship[i][1]).toBeLessThan(ship[i - 1][1]);
    expect(getMoment(SCENES.docking, 31).ship).toBe(DOCKED);
    // The ship is 10 units long, and each unit is 4.4 meters.
    expect(DOCKED - 5 * 4.4).toBeGreaterThan(PORT_Z);
    expect(DOCKED - 5 * 4.4).toBeLessThan(PORT_Z + 1);
  });

  // The narrator says every line, and its file must exist.
  it.each(Object.keys(SCENES))('each line of "%s" has its audio', (name) => {
    for (const { id } of SCENES[name].lines) expect(existsSync(new URL(`../src/sound/voice/${id}.mp3`, import.meta.url)), id).toBe(true);
  });

  it('ends where the player can walk', () => {
    const [x, , z] = getMoment(SCENES.docking, SCENES.docking.duration).camera;
    expect({ x, z }).toEqual(HALL_START);
  });
});

describe('scene of the return', () => {
  it('the shuttle waits in front of its door, and leaves without crossing the station', () => {
    const TAIL = 3.4; // meters from the middle of the shuttle
    let lastX = -Infinity;
    for (let time = 0; time < 6.5; time += 0.05) {
      const [x, y, z] = getMoment(SCENES.home, time).shuttle;
      expect(z - TAIL).toBeGreaterThan(SHUTTLE_PORT.z);
      // It goes up over the two arms before it moves to a side.
      if (x > SHUTTLE_PORT.x) expect(y).toBeGreaterThan(2);
      expect(x).toBeGreaterThanOrEqual(lastX);
      lastX = x;
    }
  });
});

describe('hall of the station', () => {
  it.each(HALL_BUTTONS)('the player can press "$text"', ({ x, z }) => {
    let position = HALL_START;
    for (let i = 0; i < 200; i++) {
      const [wayX, wayZ] = [x - position.x, z - position.z];
      const distance = Math.hypot(wayX, wayZ);
      position = movePlayer(position, { x: (wayX / distance) * RUN_SPEED * 0.05, z: (wayZ / distance) * RUN_SPEED * 0.05 }, HALL_OBSTACLES);
    }
    const yaw = Math.atan2(position.x - x, position.z - z);
    expect(HALL_BUTTONS.filter((button) => canUse(position, yaw, button))).toEqual([expect.objectContaining({ x, z })]);
  });
});
