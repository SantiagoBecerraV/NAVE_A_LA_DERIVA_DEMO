import { describe, expect, it } from 'vitest';
import { bridgePowerPuzzle } from '../src/puzzles/bridgePower.js';
import { countdownPuzzle } from '../src/puzzles/countdown.js';
import { nearestStationPuzzle } from '../src/puzzles/nearestStation.js';
import { getFeedback } from '../src/terminal/getFeedback.js';
import { BRIDGE_RADIUS, CENTER_Z, getLaunch, TABLE, TERMINALS, WALLS } from '../src/world/bridgePlan.js';
import { canUse, movePlayer, RUN_SPEED } from '../src/world/movement.js';
import { expectHint, solve } from './solve.js';

describe('bridge power puzzle', () => {
  const withLine = (line) => bridgePowerPuzzle.starterCode.replace('power += battery.charge;', line);

  it('starts broken: it also counts the broken batteries', () => {
    const feedback = solve(bridgePowerPuzzle, bridgePowerPuzzle.starterCode);
    expectHint(feedback, 'esperaba 60 y recibí 90');
    expectHint(feedback, 'dentro de un if');
  });

  it.each([
    'if (battery.works) { power += battery.charge; }',
    'if (battery.works === true) power = power + battery.charge;',
    'if (!battery.works) { continue; } power += battery.charge;',
  ])('accepts %s', (line) => {
    expect(solve(bridgePowerPuzzle, withLine(line)).solved).toBe(true);
  });

  it.each([
    ['if (battery.works = true) { power += battery.charge; }', 'recibí 90'],
    ['if (battery.works) { power += battery.charge; } return power;', 'el return quedó dentro del ciclo'],
    ['if (battery.charge !== 30) { power += battery.charge; }', 'no por un número fijo'],
    ['if (works) { power += battery.charge; }', 'works is not defined'],
  ])('rejects %s', (line, hint) => {
    expectHint(solve(bridgePowerPuzzle, withLine(line)), hint);
  });
});

describe('nearest station puzzle', () => {
  const withIf = (code) => nearestStationPuzzle.starterCode.replace('// Write your if here', code);

  it('starts broken and gives a hint', () => {
    expectHint(solve(nearestStationPuzzle, nearestStationPuzzle.starterCode), 'nearest nunca cambió');
  });

  it.each([
    'if (station.distance < nearest.distance) { nearest = station; }',
    'if (nearest.distance > station.distance) nearest = station;',
    'if (station.distance <= nearest.distance) { nearest = station; }',
  ])('accepts %s', (code) => {
    expect(solve(nearestStationPuzzle, withIf(code)).solved).toBe(true);
  });

  it.each([
    ['nearest = station;', 'compara con nearest.distance'],
    ['if (station.distance > nearest.distance) { nearest = station; }', 'nearest nunca cambió'],
    ['if (station.distance < stations[0].distance) { nearest = station; }', 'compara con nearest.distance'],
    ['if (station.distance === 40) { nearest = station; }', 'La más cercana es la última'],
    ['if (station.distance < nearest.distance) { return station.name; }', 'no pongas un return dentro del ciclo'],
    ['if (station.distance !== 90 && station.distance !== 70) { nearest = station; }', 'nearest no debe cambiar'],
  ])('rejects %s', (code, hint) => {
    expectHint(solve(nearestStationPuzzle, withIf(code)), hint);
  });
});

describe('countdown puzzle', () => {
  const withWhile = (code) => countdownPuzzle.starterCode.replace('// Write your while here', code);

  it('starts broken and shows the lists', () => {
    expectHint(solve(countdownPuzzle, countdownPuzzle.starterCode), 'esperaba [3, 2, 1] y recibí []');
  });

  it.each([
    'while (seconds > 0) { countdown.push(seconds); seconds -= 1; }',
    'while (seconds >= 1) { countdown.push(seconds); seconds--; }',
    'for (let i = seconds; i > 0; i--) { countdown.push(i); }',
  ])('accepts %s', (code) => {
    expect(solve(countdownPuzzle, withWhile(code)).solved).toBe(true);
  });

  it.each([
    ['while (seconds >= 0) { countdown.push(seconds); seconds -= 1; }', 'Si aparece el 0'],
    ['while (seconds > 0) { seconds -= 1; countdown.push(seconds); }', 'recibí [2, 1, 0]'],
    ['return [3, 2, 1];', 'una lista fija no sirve'],
    ['do { countdown.push(seconds); seconds -= 1; } while (seconds > 0);', 'Con 0 segundos'],
    ['countdown = countdown.push(seconds);', 'push ya cambia la lista'],
  ])('rejects %s', (code, hint) => {
    expectHint(solve(countdownPuzzle, withWhile(code)), hint);
  });

  it('explains what is missing in a loop that never ends', () => {
    expectHint(getFeedback(countdownPuzzle, { error: { name: 'Timeout' } }), 'réstale 1 a seconds');
  });
});

describe('bridge', () => {
  const obstacles = [...WALLS, TABLE];
  const FRAME = 0.05; // seconds, the longest one of the game

  function walk(position, target, seconds) {
    for (let time = 0; time < seconds; time += FRAME) {
      const [x, z] = [target.x - position.x, target.z - position.z];
      const distance = Math.hypot(x, z);
      if (distance < 0.3) break;
      const step = (RUN_SPEED * FRAME) / distance;
      position = movePlayer(position, { x: x * step, z: z * step }, obstacles);
    }
    return position;
  }

  it('nobody can run out of it through the round wall', () => {
    for (const { angle } of WALLS) {
      const start = { x: Math.sin(angle) * 2, z: CENTER_Z - Math.cos(angle) * 2 };
      const end = walk(start, { x: Math.sin(angle) * 20, z: CENTER_Z - Math.cos(angle) * 20 }, 4);
      const distance = Math.hypot(end.x, end.z - CENTER_Z);
      expect(distance).toBeGreaterThan(BRIDGE_RADIUS - 1);
      expect(distance).toBeLessThan(BRIDGE_RADIUS - 0.3);
    }
  });

  it.each(TERMINALS)('the player can go around the table and use the terminal at $x, $z', ({ x, z, turn }) => {
    // One meter in front of the screen
    const place = { x: x + Math.sin(turn), z: z + Math.cos(turn) };
    const side = walk({ x: 0, z: -1 }, { x: 2.5 * (Math.sign(x) || 1), z: CENTER_Z }, 5);
    const end = walk(side, place, 5);
    expect(Math.hypot(end.x - place.x, end.z - place.z)).toBeLessThan(0.3);
    expect(canUse(end, turn, { x, z })).toBe(true);
  });

  it('counts 3, 2, 1, and then the ship flies to the station and calms down', () => {
    const moments = Array.from({ length: 101 }, (_, i) => getLaunch(i / 100));
    expect([...new Set(moments.map(({ number }) => number))]).toEqual([3, 2, 1, 0]);
    // It does not move before the end of the countdown.
    for (const { number, push, distance } of moments) if (number > 0) expect([push, distance]).toEqual([0, moments[0].distance]);
    for (let i = 1; i < moments.length; i++) expect(moments[i].distance).toBeLessThanOrEqual(moments[i - 1].distance);
    expect(moments[100].distance).toBeLessThan(moments[0].distance / 2);
    expect(moments[100].shake).toBeCloseTo(0);
  });
});
