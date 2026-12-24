import { afterEach, describe, expect, it, vi } from 'vitest';
import { doorPuzzle } from '../src/puzzles/door.js';
import { executeCode } from '../src/terminal/executeCode.js';
import { getFeedback } from '../src/terminal/getFeedback.js';
import { runCode } from '../src/terminal/runCode.js';

function solveDoor(code) {
  const argsList = doorPuzzle.cases.map(({ args }) => args);
  return getFeedback(doorPuzzle, executeCode({ code, functionName: doorPuzzle.functionName, argsList }));
}

const withCondition = (condition) => `const canOpenDoor = (power, pressure) => ${condition};`;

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
