import { describe, expect, it } from 'vitest';
import { findRowPuzzle } from '../src/puzzles/findRow.js';
import { totalWeightPuzzle } from '../src/puzzles/totalWeight.js';
import { unlockContainerPuzzle } from '../src/puzzles/unlockContainer.js';
import {
  BACK_BARRIER,
  CARGO_LENGTH,
  CONTAINER,
  getBridge,
  getBrokenPose,
  getCranePose,
  getDrop,
  HANG_SECONDS,
  isOnWeakPart,
  isOutOfBridge,
  PITS,
  PLATFORMS,
  TRIPS,
} from '../src/world/crane.js';
import { movePlayer } from '../src/world/movement.js';

const PLAYER_HEIGHT = 1.8;
import { expectHint, solve } from './solve.js';

describe('total weight puzzle', () => {
  const withReturn = (value) => totalWeightPuzzle.starterCode.replace('boxes * boxWeight', value);

  it('starts broken, and the error says where the data is', () => {
    const feedback = solve(totalWeightPuzzle, totalWeightPuzzle.starterCode);
    expectHint(feedback, 'están dentro de container');
    expectHint(feedback, 'boxes is not defined');
  });

  it.each(['container.boxes * container.boxWeight', 'container["boxWeight"] * container.boxes'])('accepts %s', (value) => {
    expect(solve(totalWeightPuzzle, withReturn(value)).solved).toBe(true);
  });

  it.each([
    ['container.boxes * container.weight', 'recibí NaN'],
    ['container.boxes + container.boxWeight', 'multiplicar se escribe con *'],
    ['container', 'recibí { boxes: 4, boxWeight: 20 }'],
    ['80', 'un número fijo'],
  ])('rejects %s', (value, hint) => {
    expectHint(solve(totalWeightPuzzle, withReturn(value)), hint);
  });
});

describe('unlock container puzzle', () => {
  const withLines = (lines) => unlockContainerPuzzle.starterCode.replace('// Write your code here', lines);

  it('starts broken and shows the whole object', () => {
    expectHint(
      solve(unlockContainerPuzzle, unlockContainerPuzzle.starterCode),
      'esperaba { zone: "B", isLocked: false, weight: 80 } y recibí { zone: "A", isLocked: true, weight: 80 }',
    );
  });

  it.each([
    'container.isLocked = false; container.zone = "B";',
    "container.zone = 'B'; container.isLocked = false;",
    'return { weight: container.weight, isLocked: false, zone: "B" };', // in another order
  ])('accepts %s', (lines) => {
    expect(solve(unlockContainerPuzzle, withLines(lines)).solved).toBe(true);
  });

  it.each([
    ['container.isLocked = false;', 'Hacen falta dos cambios'],
    ['container.isLocked = "false"; container.zone = "B";', 'isLocked: "false"'],
    ['container.islocked = false; container.zone = "B";', 'islocked: false'],
    ['zone = "B"; container.isLocked = false;', 'zone is not defined'],
    ['return { zone: "B", isLocked: false, weight: 80 };', 'no escribas uno fijo'],
    ['container.me = container;', 'me: { zone: "A"'], // it has itself inside
    ['return null;', 'recibí null'],
  ])('rejects %s', (lines, hint) => {
    expectHint(solve(unlockContainerPuzzle, withLines(lines)), hint);
  });
});

describe('find row puzzle', () => {
  const withLines = (lines) => findRowPuzzle.starterCode.replace('// Write your code here', lines);

  it('starts broken and shows the list', () => {
    expectHint(
      solve(findRowPuzzle, findRowPuzzle.starterCode),
      'findRow([{ code: "A7", row: 3 }, { code: "C5", row: 8 }], "C5"): esperaba 8 y recibí 0',
    );
  });

  it.each([
    withLines('if (container.code === code) { return container.row; }'),
    withLines('if (container.code == code) return container.row;'),
    'const findRow = (list, code) => list.find((item) => item.code === code)?.row ?? 0;',
  ])('accepts %s', (code) => {
    expect(solve(findRowPuzzle, code).solved).toBe(true);
  });

  it.each([
    ['if (container.code = code) { return container.row; }', 'no un solo ='],
    ['if (container.code === "C5") { return container.row; }', 'Usa el parámetro code'],
    ['if (container.code === code) { return container.row; } else { return 0; }', 'esperaba 8 y recibí 0'],
    ['if (container.code === code) { return container; }', 'recibí { code: "C5", row: 8 }'],
    ['if (code === code) { return 8; }', 'un valor fijo'],
  ])('rejects %s', (lines, hint) => {
    expectHint(solve(findRowPuzzle, withLines(lines)), hint);
  });
});

describe('bridges of the cargo bay', () => {
  // From the entrance to the exit, through the three bridges
  const WAY = [[-4.1, -2], [-4.1, -10.7], [4.1, -10.7], [4.1, -19], [0, -20]];

  // The player walks to each point in a straight line and stops at the obstacles.
  function walk(obstacles) {
    let position = { x: 0, z: -1 };
    for (const [x, z] of WAY) {
      for (let i = 0; i < 400; i++) {
        const distance = Math.hypot(x - position.x, z - position.z);
        if (distance < 0.05) break;
        const step = { x: ((x - position.x) / distance) * 0.05, z: ((z - position.z) / distance) * 0.05 };
        position = movePlayer(position, step, obstacles);
      }
    }
    return position;
  }

  it('lets the player cross only with the three containers', () => {
    expect(walk(PITS).z).toBeCloseTo(-20, 1);
    for (const trip of TRIPS) expect(walk([...PITS, getBridge(trip)]).z).toBeGreaterThan(-13);
  });

  // The floor of the room without holes: platforms, pits and bridges
  it('has no hole without a barrier', () => {
    const areas = [...PLATFORMS, ...PITS, ...TRIPS.map(getBridge)];
    for (let x = -5.95; x < 6; x += 0.1) {
      for (let z = -0.05; z > -CARGO_LENGTH; z -= 0.1) {
        const found = areas.filter(({ minX, maxX, minZ, maxZ }) => x > minX && x < maxX && z > minZ && z < maxZ);
        expect(found.length, `${x}, ${z}`).toBe(1);
      }
    }
  });

  it.each([0, 1, 2])('container %i goes from its place to the gap, and never through the floor', (index) => {
    const { from, to } = TRIPS[index];
    expect(getCranePose(index, 0).container).toEqual(from);
    expect(getCranePose(index, 1).container).toEqual(to);
    let last = getCranePose(index, 0);
    // The crane starts where it finished the last trip.
    if (index > 0) {
      const { x, y, z } = getCranePose(index - 1, 1);
      expect(last).toMatchObject({ x, y, z });
    }

    for (let progress = 0.001; progress <= 1; progress += 0.001) {
      const pose = getCranePose(index, progress);
      const { container } = pose;
      const jump = Math.hypot(container.x - last.container.x, container.y - last.container.y, container.z - last.container.z);
      expect(jump).toBeLessThan(0.15);
      const moves = Math.hypot(container.x - last.container.x, container.z - last.container.z) > 1e-6;
      if (moves) expect(container.y - CONTAINER.height).toBeGreaterThan(PLAYER_HEIGHT);
      // The claw opens only when the platforms hold the container.
      if (pose.grip < last.grip) expect(pose.latch).toBe(1);
      last = pose;
    }
    // When the player crosses, the claw is far above.
    expect(last.y).toBeGreaterThan(PLAYER_HEIGHT + 1);
    expect(last).toMatchObject({ grip: 0, latch: 1 });
  });
});

describe('the bridge that falls', () => {
  const FRAME = 1 / 60;

  // Walks to the right like in the game: at each frame the bridge looks where the player is.
  function cross(speed) {
    const obstacles = [...PITS];
    let position = { x: -4, z: -10.7 };
    let strain = null;
    for (let time = 0; time < 20; time += FRAME) {
      position = movePlayer(position, { x: speed * FRAME, z: 0 }, obstacles);
      if (strain === null && isOnWeakPart(position)) {
        strain = 0;
        obstacles.push(BACK_BARRIER);
      }
      if (strain !== null && isOutOfBridge(position)) return { position, obstacles: [...obstacles, getBridge(TRIPS[1])] };
    }
    return null;
  }

  it.each([['slowly', 0.5], ['walking', 3.5], ['running', 5.2]])('lets the player pass %s, and then nobody can go back', (_, speed) => {
    const { position, obstacles } = cross(speed);
    // The player is not trapped in the barrier.
    expect(movePlayer(position, { x: 0.1, z: 0 }, obstacles).x).toBeGreaterThan(position.x);
    let back = position;
    for (let i = 0; i < 200; i++) back = movePlayer(back, { x: -0.05, z: 0 }, obstacles);
    expect(back.x).toBeGreaterThan(2.2);
  });

  it('starts level with the floor, hangs, and then goes far away', () => {
    const start = getBrokenPose(0, null);
    expect(start).toMatchObject({ x: 0, angle: 0, isGone: false });
    expect(start.y).toBeCloseTo(0);
    expect(start.z).toBeCloseTo(TRIPS[1].to.z);
    // The step down is small while the player is on it.
    for (let time = 0; time < 5; time += 0.05) {
      expect(getDrop({ x: -1.1, z: -10.7 }, getBrokenPose(time, null))).toBeLessThan(0.45);
    }
    expect(getBrokenPose(3, HANG_SECONDS).angle).toBeGreaterThan(0.4);
    expect(getBrokenPose(20, 15).y).toBeLessThan(-80);
  });

  it('falls faster and faster, without jumps in its movement', () => {
    const FRAME = 0.01;
    let last = getBrokenPose(3, 0);
    for (let time = FRAME; time < 6; time += FRAME) {
      const pose = getBrokenPose(3 + time, time);
      for (const name of ['x', 'y', 'z']) expect(Math.abs(pose[name] - last[name])).toBeLessThan(0.13);
      for (const name of ['angle', 'twist', 'turn']) expect(Math.abs(pose[name] - last[name])).toBeLessThan(0.03);
      if (time > HANG_SECONDS + FRAME) expect(pose.y).toBeLessThan(last.y);
      last = pose;
    }
    const getSpeed = (time) => getBrokenPose(9, time).y - getBrokenPose(9, time + 0.1).y;
    expect(getSpeed(HANG_SECONDS + 1.2)).toBeGreaterThan(getSpeed(HANG_SECONDS + 0.6) * 1.5);
  });
});
