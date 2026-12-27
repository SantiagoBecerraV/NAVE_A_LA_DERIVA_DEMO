import { describe, expect, it } from 'vitest';
import { bridgePowerPuzzle } from '../src/puzzles/bridgePower.js';
import { countdownPuzzle } from '../src/puzzles/countdown.js';
import { nearestStationPuzzle } from '../src/puzzles/nearestStation.js';
import { getFeedback } from '../src/terminal/getFeedback.js';
import { CHAIR, DESK_WALLS, getLaunch, getRide, OBSTACLES, OUTLINE, PILOT, RIBS, STOPS, TERMINALS, TURN } from '../src/world/bridgePlan.js';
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

const FRAME = 0.05; // seconds, the longest one of the game

function walk(position, target, obstacles, seconds = 6) {
  for (let time = 0; time < seconds; time += FRAME) {
    const [x, z] = [target.x - position.x, target.z - position.z];
    const distance = Math.hypot(x, z);
    if (distance < 0.3) break;
    const step = Math.min(distance, RUN_SPEED * FRAME) / distance;
    position = movePlayer(position, { x: x * step, z: z * step }, obstacles);
  }
  return position;
}

describe('bridge', () => {
  // True if the place is inside of the walls. They are the outline of a shape without hollows.
  const isInside = ({ x, z }) =>
    OUTLINE.slice(1).every((to, i) => {
      const from = OUTLINE[i];
      return (to.x - from.x) * (z - from.z) - (to.z - from.z) * (x - from.x) < 0;
    });

  it('is wider in the middle than at the door and than at the nose', () => {
    const widths = RIBS.map(({ floor: [x] }) => x);
    const widest = Math.max(...widths);
    expect(widest).toBeGreaterThan(widths[0] * 2);
    expect(widest).toBeGreaterThan(widths.at(-1) * 2);
  });

  it('nobody can run out of it through the walls or the windows', () => {
    const middle = { x: 0, z: -9.4 };
    expect(isInside(middle)).toBe(true);
    // The door is behind, and it has its own wall.
    for (let angle = -2.4; angle <= 2.4; angle += 0.1) {
      const end = walk(middle, { x: Math.sin(angle) * 30, z: -9.4 - Math.cos(angle) * 30 }, OBSTACLES);
      expect(isInside(end), `angle ${angle.toFixed(1)}`).toBe(true);
    }
  });

  it('the player can go around the table and sit in the chair', () => {
    const end = [{ x: 0, z: -1 }, { x: 3, z: -4.4 }, { x: 0, z: -6.7 }].reduce((position, target) => walk(position, target, OBSTACLES), { x: 0, z: -0.5 });
    expect(canUse(end, 0, CHAIR)).toBe(true);
  });

  it.each([1, 2, 3])('from stop %i the player can use only that terminal', (stop) => {
    const ride = getRide(stop - 1, stop);
    const { angle, ...place } = ride.getPlace(ride.duration);
    expect(TERMINALS.map((terminal) => canUse(place, -angle, terminal))).toEqual([1, 2, 3].map((number) => number === stop));
  });

  it('the chair stays on its rails, turns only in the middle and hits nothing', () => {
    for (let stop = 1; stop < STOPS.length; stop++) {
      const ride = getRide(stop - 1, stop);
      let before = ride.getPlace(0);
      for (let time = 0; time <= ride.duration; time += 0.02) {
        const place = ride.getPlace(time);
        const fromMiddle = Math.hypot(place.x - PILOT.x, place.z - PILOT.z);
        if (Math.abs(place.angle - before.angle) > 0.0001) expect(fromMiddle).toBeCloseTo(0);
        // Without jumps
        expect(Math.hypot(place.x - before.x, place.z - before.z)).toBeLessThan(0.06);
        for (const { x, z, toX, toZ, radius } of DESK_WALLS) {
          expect(Math.hypot(place.x - (x + toX) / 2, place.z - (z + toZ) / 2)).toBeGreaterThan(radius + 0.4);
        }
        before = place;
      }
    }
  });

  it('hides the station behind the wall of the door until the ship turns', () => {
    const { floor, middle } = RIBS[2]; // where the windows start
    expect(Math.PI - TURN).toBeLessThan(Math.atan2(floor[0], 9.7 + middle[2]));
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
