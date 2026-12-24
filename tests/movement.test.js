import { describe, expect, it } from 'vitest';
import { canUse, getWalkDirection, movePlayer, PLAYER_RADIUS } from '../src/world/movement.js';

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

  it('slides along a wall', () => {
    expect(movePlayer(nearWall, { x: 0.1, z: -0.1 }, [wall])).toEqual({ x: 0.1, z: nearWall.z });
  });
});
