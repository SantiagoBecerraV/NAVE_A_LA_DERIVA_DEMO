import { describe, expect, it } from 'vitest';
import { chargePuzzle } from '../src/puzzles/charge.js';
import { gripForcePuzzle } from '../src/puzzles/gripForce.js';
import { routeStepsPuzzle } from '../src/puzzles/routeSteps.js';
import { PLAYER_RADIUS } from '../src/world/movement.js';
import { getRobotPose, isInTheWay, LOAD_RADIUS, ROBOT_RADIUS, ROUTE_SECONDS, WORKSHOP_LENGTH } from '../src/world/route.js';
import { expectHint, solve } from './solve.js';

describe('charge puzzle', () => {
  const withCode = (number, line) =>
    chargePuzzle.starterCode.replace('20', number).replace('// Return the charge here', line);

  it('starts broken and accepts the right function', () => {
    expectHint(solve(chargePuzzle, chargePuzzle.starterCode), 'getCharge(4): esperaba 100 y recibí undefined');
    expect(solve(chargePuzzle, withCode('25', 'return charge;')).solved).toBe(true);
    expect(solve(chargePuzzle, 'const getCharge = (cells) => cells * 25;').solved).toBe(true);
  });

  it.each([
    ['20', 'return charge;', 'recibí 80'],
    ['25', 'charge;', 'usa return'],
    ['25', 'return 100;', 'un número fijo'],
  ])('rejects %s with %s', (number, line, hint) => {
    expectHint(solve(chargePuzzle, withCode(number, line)), hint);
  });
});

describe('grip force puzzle', () => {
  it('starts without the function', () => {
    expectHint(solve(gripForcePuzzle, gripForcePuzzle.starterCode), 'No encuentro la función getGripForce');
  });

  it.each([
    'function getGripForce(weight, fingers) { return weight / fingers; }',
    'const getGripForce = (a, b) => a / b;',
  ])('accepts %s', (code) => {
    expect(solve(gripForcePuzzle, code).solved).toBe(true);
  });

  it.each([
    ['function getGripForce(fingers, weight) { return weight / fingers; }', 'recibí 0.05'],
    ['function getGripForce(weight, fingers) { weight / fingers; }', 'falta el return'],
    ['function getGripForce(weight, fingers) { return weight * fingers; }', 'se escribe con /'],
    ['function getGripForce(weight, fingers) { return 20; }', 'un número fijo'],
    ['function getGripforce(weight, fingers) { return weight / fingers; }', 'No encuentro la función'],
  ])('rejects %s', (code, hint) => {
    expectHint(solve(gripForcePuzzle, code), hint);
  });
});

describe('route steps puzzle', () => {
  const withLine = (line) => routeStepsPuzzle.starterCode.replace('// Write your code here', line);

  it('starts broken and accepts two calls', () => {
    expectHint(solve(routeStepsPuzzle, routeStepsPuzzle.starterCode), 'recibí undefined');
    expect(solve(routeStepsPuzzle, withLine('return getSteps(toLoad) + getSteps(toSide);')).solved).toBe(true);
    expect(solve(routeStepsPuzzle, withLine('return getSteps(toLoad + toSide);')).solved).toBe(true);
  });

  it.each([
    ['return toLoad + toSide;', 'recibí 8'],
    ['return getSteps(toLoad);', 'getSteps(3) da 12'],
    ['getSteps(toLoad) + getSteps(toSide);', 'falta el return'],
    ['return getSteps(5) + getSteps(3);', 'un parámetro distinto'],
  ])('rejects %s', (line, hint) => {
    expectHint(solve(routeStepsPuzzle, withLine(line)), hint);
  });
});

describe('route of the robot', () => {
  it('starts with the load in front of the exit and ends with the way free', () => {
    const start = getRobotPose(0);
    expect(start.robot).toMatchObject({ x: 0, dock: 0, swing: 0 });
    // Also at the edge of the door, there is no space for the player.
    const doorEdge = { x: 0.65, z: -WORKSHOP_LENGTH + PLAYER_RADIUS };
    expect(isInTheWay(doorEdge, [{ ...start.load, radius: LOAD_RADIUS }])).toBe(true);

    const { robot, load } = getRobotPose(ROUTE_SECONDS);
    // A player that walks out through the door does not touch them, also at its left edge.
    const nearest = { x: -1 + PLAYER_RADIUS, z: robot.z };
    const circles = [{ ...robot, radius: ROBOT_RADIUS }, { ...load, radius: LOAD_RADIUS }];
    expect(isInTheWay(nearest, circles)).toBe(false);
    // The robot has space to turn: its arms are wide.
    expect(robot.x - load.x).toBeGreaterThan(1.95);
    expect(load.y).toBe(0);
    expect(robot).toMatchObject({ dock: 1, free: 1, arms: 0, lift: 0 });
    expect(robot.swing).toBeCloseTo(0);
  });

  it('never moves the load in jumps, and only when the robot holds it', () => {
    let last = getRobotPose(0);
    for (let time = 0; time <= ROUTE_SECONDS; time += 0.05) {
      const pose = getRobotPose(time);
      const distance = Math.hypot(pose.load.x - last.load.x, pose.load.z - last.load.z);
      expect(distance).toBeLessThan(0.25);
      if (distance > 0.001) expect(pose.robot.arms).toBe(1);
      last = pose;
    }
  });
});
