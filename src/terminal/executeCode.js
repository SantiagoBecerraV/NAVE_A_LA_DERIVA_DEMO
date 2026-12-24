// Runs the player's code. Only worker.js calls this, never the main thread.
// Returns one value per list of arguments, or the error that stopped the code.
export function executeCode({ code, functionName, argsList }) {
  try {
    // eval gives the value of the last line: the player's function.
    const playerFunction = globalThis.eval(
      `"use strict";\n${code}\n;typeof ${functionName} === 'function' ? ${functionName} : null;`,
    );
    if (!playerFunction) return { error: { name: 'MissingFunction', message: functionName } };
    return { values: argsList.map((args) => playerFunction(...args)) };
  } catch (error) {
    return { error: { name: error?.name, message: String(error?.message ?? error) } };
  }
}
