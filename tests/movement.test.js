import { describe, expect, it } from 'vitest';
import {
  canUse,
  createStamina,
  getWalkDirection,
  movePlayer,
  PLAYER_RADIUS,
  updateStamina,
} from '../src/world/movement.js';

describe('getWalkDirection', () => {
  it.each([
    ['KeyW', 0, -1],
    ['KeyS', 0, 1],
    ['KeyA', -1, 0],
    ['KeyD', 1, 0],
  ])('%s moves the right way', (key, x, z) => {
    const direction = getWalkDirection(new Set([key]), 0);
    expect(direction.x).toBeCloseTo(x);
    expect(direction.z).toBeCloseTo(z);
  });

  it('follows the camera when it turns left', () => {
    const direction = getWalkDirection(new Set(['KeyW']), Math.PI / 2);
    expect(direction.x).toBeCloseTo(-1);
    expect(direction.z).toBeCloseTo(0);
  });

  it('is not faster on the diagonal', () => {
    const { x, z } = getWalkDirection(new Set(['KeyW', 'KeyD']), 0);
    expect(Math.hypot(x, z)).toBeCloseTo(1);
  });

  it('stays still when opposite keys are pressed', () => {
    expect(getWalkDirection(new Set(['KeyW', 'KeyS']), 0)).toEqual({ x: 0, z: 0 });
  });
});

describe('canUse', () => {
  const terminal = { x: 0, z: -3 };

  it.each([
    ['close and in front', { x: 0, z: -1.5 }, 0, true],
    ['close but looking away', { x: 0, z: -1.5 }, Math.PI, false],
    ['in front but far', { x: 0, z: 2 }, 0, false],
  ])('%s', (_, position, yaw, expected) => {
    expect(canUse(position, yaw, terminal)).toBe(expected);
  });
});

describe('movePlayer', () => {
  const wall = { minX: -5, maxX: 5, minZ: -2, maxZ: -1 };
  const nearWall = { x: 0, z: -1 + PLAYER_RADIUS + 0.05 };

  it('moves freely in open space', () => {
    expect(movePlayer({ x: 0, z: 3 }, { x: 1, z: -1 }, [wall])).toEqual({ x: 1, z: 2 });
  });

  it('stops at a wall', () => {
    expect(movePlayer(nearWall, { x: 0, z: -0.1 }, [wall])).toEqual(nearWall);
  });

  describe('with a round obstacle', () => {
    const core = { x: 0, z: 0, radius: 2 };
    const reach = core.radius + PLAYER_RADIUS;
    const walk = (position, obstacles) => {
      for (let i = 0; i < 100; i++) position = movePlayer(position, { x: 0, z: -0.1 }, obstacles);
      return position;
    };

    it('stops in front of it', () => {
      const { x, z } = walk({ x: 0, z: 4 }, [core]);
      expect(x).toBe(0);
      expect(z).toBeCloseTo(reach);
    });

    it('goes around it when the player walks into its side', () => {
      const { x, z } = walk({ x: 1, z: 4 }, [core]);
      expect(x).toBeCloseTo(reach);
      expect(z).toBeLessThan(-reach);
    });

    it('does not push the player into a wall', () => {
      const wall = { minX: 1.8, maxX: 2, minZ: -5, maxZ: 5 };
      expect(walk({ x: 1, z: 4 }, [core, wall]).x).toBeLessThanOrEqual(wall.minX - PLAYER_RADIUS);
    });
  });

  it('slides along a diagonal wall without crossing it', () => {
    const wall = { x: 0, z: 0, toX: 4, toZ: -4, radius: 0.1 };
    let position = { x: 1, z: 1 };
    for (let i = 0; i < 100; i++) position = movePlayer(position, { x: 0, z: -0.26 }, [wall]);
    expect(position.x).toBeGreaterThan(3.9);
    // It went along the wall and passed its end.
    expect(position.z).toBeLessThan(-4);

    let stopped = { x: 2, z: 0 };
    for (let i = 0; i < 100; i++) stopped = movePlayer(stopped, { x: -0.18, z: -0.18 }, [wall]);
    expect((stopped.x + stopped.z) / Math.SQRT2).toBeCloseTo(0.1 + PLAYER_RADIUS);
  });

  it('slides along a wall', () => {
    expect(movePlayer(nearWall, { x: 0.1, z: -0.1 }, [wall])).toEqual({ x: 0.1, z: nearWall.z });
  });
});

describe('stamina', () => {
  const hold = (stamina, wantsToRun, seconds) => {
    let secondsRunning = 0;
    for (let i = 0; i < seconds * 100; i++) if (updateStamina(stamina, wantsToRun, 0.01)) secondsRunning += 0.01;
    return secondsRunning;
  };

  it('ends after three seconds, and then the player has to rest before running again', () => {
    const stamina = createStamina();
    expect(hold(stamina, true, 3.05)).toBeCloseTo(3, 1);
    expect(stamina.isTired).toBe(true);
    expect(hold(stamina, true, 1.5)).toBe(0);
    expect(hold(stamina, true, 2)).toBeGreaterThan(0.5);
  });

  it('comes back when the player does not run', () => {
    const stamina = createStamina();
    hold(stamina, true, 1.5);
    expect(stamina.energy).toBeCloseTo(0.5);
    hold(stamina, false, 3.1);
    expect(stamina.energy).toBe(1);
  });
});
