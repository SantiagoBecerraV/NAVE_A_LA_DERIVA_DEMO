import { describe, expect, it } from 'vitest';
import { coolCorePuzzle } from '../src/puzzles/coolCore.js';
import { lastRodPuzzle } from '../src/puzzles/lastRod.js';
import { totalEnergyPuzzle } from '../src/puzzles/totalEnergy.js';
import { executeCode } from '../src/terminal/executeCode.js';
import { getFeedback } from '../src/terminal/getFeedback.js';

function solve(puzzle, code) {
  // A copy, like the one that the worker gets: the player's code can change the array.
  const argsList = structuredClone(puzzle.cases.map(({ args }) => args));
  return getFeedback(puzzle, executeCode({ code, functionName: puzzle.functionName, argsList }));
}

function expectHint(feedback, hint) {
  expect(feedback.solved).toBe(false);
  expect(feedback.message).toContain(hint);
}

describe('last rod puzzle', () => {
  const withPosition = (position) => lastRodPuzzle.starterCode.replace('rods[0]', `rods[${position}]`);

  it('starts broken and shows the array with brackets', () => {
    expectHint(solve(lastRodPuzzle, lastRodPuzzle.starterCode), 'getLastRod([40, 75, 60]): esperaba 60 y recibí 40');
  });

  it.each(['rods[rods.length - 1]', 'rods.at(-1)', 'rods.pop()'])('accepts %s', (answer) => {
    expect(solve(lastRodPuzzle, lastRodPuzzle.starterCode.replace('rods[0]', answer)).solved).toBe(true);
  });

  it.each([
    ['rods.length', 'recibí undefined'],
    ['2', 'un número fijo no sirve'],
    ['Math.max(1, rods.length - 1)', 'una sola barra'],
  ])('rejects position %s with its own hint', (position, hint) => {
    expectHint(solve(lastRodPuzzle, withPosition(position)), hint);
  });
});

describe('total energy puzzle', () => {
  const withLoop = (limit, line) =>
    totalEnergyPuzzle.starterCode.replace('i < 3', limit).replace('// Add each rod to total here', line);

  it('starts broken and accepts the right loop', () => {
    expectHint(solve(totalEnergyPuzzle, totalEnergyPuzzle.starterCode), 'debe crecer');
    expect(solve(totalEnergyPuzzle, withLoop('i < rods.length', 'total += rods[i];')).solved).toBe(true);
    expect(solve(totalEnergyPuzzle, withLoop('i < rods.length', 'total = total + rods[i];')).solved).toBe(true);
  });

  it.each([
    ['i < rods.length', 'total = rods[i];', 'debe crecer'],
    ['i <= rods.length', 'total += rods[i];', 'recibí NaN'],
    ['i < 3', 'total += rods[i];', 'no las lee todas'],
    ['i < 5', 'total += rods[i] ?? 0; if (rods.length === 2) total = NaN;', 'solo hay 2 barras'],
  ])('rejects %s with %s', (limit, line, hint) => {
    expectHint(solve(totalEnergyPuzzle, withLoop(limit, line)), hint);
  });
});

describe('cool core puzzle', () => {
  const withLoop = (loop) => coolCorePuzzle.starterCode.replace('// Write your while here', loop);
  const body = '{ temperature -= 50; discharges += 1; }';

  it('starts broken and accepts the right loop', () => {
    expectHint(solve(coolCorePuzzle, coolCorePuzzle.starterCode), 'Escribe un while');
    expect(solve(coolCorePuzzle, withLoop(`while (temperature > 300) ${body}`)).solved).toBe(true);
  });

  it.each([
    [`while (temperature >= 300) ${body}`, 'justo a 300'],
    [`if (temperature > 300) ${body}`, 'Escribe un while'],
    ['while (temperature > 300) { temperature -= 100; discharges += 1; }', 'descargas de 50 grados'],
    [`while (temperature > 310) ${body}`, '310 todavía'],
    [`for (let i = 0; i < 5; i++) if (temperature > 300) ${body}`, 'repetir más veces'],
  ])('rejects %s with its own hint', (loop, hint) => {
    expectHint(solve(coolCorePuzzle, withLoop(loop)), hint);
  });
});
