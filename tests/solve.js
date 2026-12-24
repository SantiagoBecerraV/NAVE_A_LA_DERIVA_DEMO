import { expect } from 'vitest';
import { executeCode } from '../src/terminal/executeCode.js';
import { getFeedback } from '../src/terminal/getFeedback.js';

// Checks a solution like the game does.
export function solve(puzzle, code) {
  // A copy, like the one that the worker gets: the player's code can change the array.
  const argsList = structuredClone(puzzle.cases.map(({ args }) => args));
  return getFeedback(puzzle, executeCode({ code, functionName: puzzle.functionName, argsList }));
}

export function expectHint(feedback, hint) {
  expect(feedback.solved).toBe(false);
  expect(feedback.message).toContain(hint);
}
