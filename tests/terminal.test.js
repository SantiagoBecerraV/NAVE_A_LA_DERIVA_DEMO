import { afterEach, describe, expect, it, vi } from 'vitest';
import { alarmPuzzle } from '../src/puzzles/alarm.js';
import { doorPuzzle } from '../src/puzzles/door.js';
import { lightsPuzzle } from '../src/puzzles/lights.js';
import { executeCode } from '../src/terminal/executeCode.js';
import { getFeedback } from '../src/terminal/getFeedback.js';
import { runCode } from '../src/terminal/runCode.js';

function solve(puzzle, code) {
  const argsList = puzzle.cases.map(({ args }) => args);
  return getFeedback(puzzle, executeCode({ code, functionName: puzzle.functionName, argsList }));
}

const solveDoor = (code) => solve(doorPuzzle, code);

const withCondition = (condition) => `const canOpenDoor = (power, pressure) => ${condition};`;

describe('lights puzzle', () => {
  const withIf = (condition) =>
    lightsPuzzle.starterCode.replace('// Write your if here', `if (${condition}) { return true; }`);

  it('starts broken and accepts the right if', () => {
    expect(solve(lightsPuzzle, lightsPuzzle.starterCode).message).toContain('Escribe un if');
    expect(solve(lightsPuzzle, withIf('brightness < 20')).solved).toBe(true);
  });

  it.each([
    ['brightness > 20', 'a oscuras'],
    ['true', 'mucha luz'],
    ['brightness <= 20', 'justo 20'],
    ['brightness < 10', '19 es menor'],
  ])('rejects %s with its own hint', (condition, hint) => {
    const feedback = solve(lightsPuzzle, withIf(condition));
    expect(feedback.solved).toBe(false);
    expect(feedback.message).toContain(hint);
  });
});

describe('alarm puzzle', () => {
  const withLimits = (red, yellow) =>
    alarmPuzzle.starterCode.replace(
      '// Write your if, else if and else here',
      `if (${red}) { return "red"; } else if (${yellow}) { return "yellow"; } else { return "green"; }`,
    );

  it('starts broken and accepts the right branches', () => {
    expect(solve(alarmPuzzle, alarmPuzzle.starterCode).message).toContain('esperaba "red" y recibí undefined');
    expect(solve(alarmPuzzle, withLimits('pressure < 30', 'pressure < 70')).solved).toBe(true);
  });

  it.each([
    ['false', 'pressure < 70', 'Empieza con un if'],
    ['pressure < 30', 'false', 'Añade un else if'],
    ['pressure < 30', 'true', 'Usa else'],
    ['pressure < 20', 'pressure < 70', '29 es menor'],
    ['pressure <= 30', 'pressure < 70', 'justo 30'],
    ['pressure < 30', 'pressure < 60', '69 es menor'],
    ['pressure < 30', 'pressure <= 70', 'justo 70'],
  ])('rejects %s and %s with its own hint', (red, yellow, hint) => {
    const feedback = solve(alarmPuzzle, withLimits(red, yellow));
    expect(feedback.solved).toBe(false);
    expect(feedback.message).toContain(hint);
  });
});

describe('door puzzle', () => {
  it('starts broken and gives a hint', () => {
    const feedback = solveDoor(doorPuzzle.starterCode);
    expect(feedback.solved).toBe(false);
    expect(feedback.message).toContain('Pista:');
  });

  it('accepts the right condition', () => {
    const fixed = doorPuzzle.starterCode.replace('power > 50 || pressure > 90', 'power >= 50 && pressure >= 90');
    expect(solveDoor(fixed)).toEqual({ solved: true, message: doorPuzzle.success });
  });

  it.each([
    ['power > 50 && pressure >= 90', 'justo 50'],
    ['power >= 50 && pressure > 90', 'justo 90'],
    ['power >= 50', 'Falta presión'],
    ['pressure >= 90', 'Falta energía'],
    ['false', 'de sobra'],
  ])('rejects %s with its own hint', (condition, hint) => {
    const feedback = solveDoor(withCondition(condition));
    expect(feedback.solved).toBe(false);
    expect(feedback.message).toContain(hint);
  });

  it('does not accept a truthy value instead of true', () => {
    expect(solveDoor(withCondition('power >= 50 && pressure >= 90 && 1')).solved).toBe(false);
  });
});

describe('code errors', () => {
  it.each([
    ['function canOpenDoor( {', 'pareja'],
    ['function canOpenDoor() { return true;', 'end of input'],
    ['function canOpenDoor() { return powr; }', 'powr'],
    ['function canOpenDoor() { return null.x; }', 'Usas un valor'],
    ['function canOpenDoor() { return canOpenDoor(); }', 'a sí misma'],
    ['function other() {}', 'No encuentro la función canOpenDoor'],
    ['', 'No encuentro la función canOpenDoor'],
    ['throw null', 'se detuvo'],
  ])('explains %s', (code, text) => {
    const feedback = solveDoor(code);
    expect(feedback.solved).toBe(false);
    expect(feedback.message).toContain(text);
  });
});

describe('runCode', () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('stops a worker that never answers', async () => {
    vi.useFakeTimers();
    const terminate = vi.fn();
    let worker;
    vi.stubGlobal(
      'Worker',
      class {
        constructor() {
          worker = this;
        }
        postMessage() {}
        terminate = terminate;
      },
    );

    const result = runCode({});
    worker.onmessage({ data: 'ready' });
    vi.advanceTimersByTime(1000);

    expect(await result).toEqual({ error: { name: 'Timeout' } });
    expect(terminate).toHaveBeenCalledOnce();
  });
});
