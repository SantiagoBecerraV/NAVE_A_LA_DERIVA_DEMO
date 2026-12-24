import { describe, expect, it } from 'vitest';
import { chargePuzzle } from '../src/puzzles/charge.js';
import { gripForcePuzzle } from '../src/puzzles/gripForce.js';
import { routeStepsPuzzle } from '../src/puzzles/routeSteps.js';
import { PLAYER_RADIUS } from '../src/world/movement.js';
import { BOX_RADIUS, getRobotPose, isInTheWay, ROUTE_SECONDS } from '../src/world/route.js';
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
    expect(solve(routeStepsPuzzle, withLine('return getSteps(toBox) + getSteps(toSide);')).solved).toBe(true);
    expect(solve(routeStepsPuzzle, withLine('return getSteps(toBox + toSide);')).solved).toBe(true);
  });

  it.each([
    ['return toBox + toSide;', 'recibí 8'],
    ['return getSteps(toBox);', 'getSteps(3) da 12'],
    ['getSteps(toBox) + getSteps(toSide);', 'falta el return'],
    ['return getSteps(5) + getSteps(3);', 'un parámetro distinto'],
  ])('rejects %s', (line, hint) => {
    expectHint(solve(routeStepsPuzzle, withLine(line)), hint);
  });
});

describe('route of the robot', () => {
  const EXIT_Z = -12;

  it('starts with the box in front of the exit and ends with the way free', () => {
    const start = getRobotPose(0).box;
    expect(isInTheWay({ x: 0, z: EXIT_Z + PLAYER_RADIUS }, [{ ...start, radius: BOX_RADIUS }])).toBe(true);

    const { robot, box } = getRobotPose(ROUTE_SECONDS);
    // A player that walks through the middle does not touch them.
    for (const { x } of [robot, box]) expect(Math.abs(x)).toBeGreaterThan(1 + BOX_RADIUS);
    expect(box.y).toBe(0);
  });

  it('never moves the box in jumps', () => {
    let last = getRobotPose(0).box;
    for (let time = 0; time <= ROUTE_SECONDS; time += 0.05) {
      const { box } = getRobotPose(time);
      expect(Math.hypot(box.x - last.x, box.z - last.z)).toBeLessThan(0.25);
      last = box;
    }
  });
});
