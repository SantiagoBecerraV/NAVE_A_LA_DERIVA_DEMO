const ERROR_HINTS = {
  Timeout:
    'Tu código tardó demasiado y lo detuve. Puede ser un ciclo infinito: revisa que la condición del ciclo llegue a ser falsa.',
  SyntaxError: 'JavaScript no entiende el código. Revisa que cada paréntesis, llave y comilla tenga su pareja.',
  ReferenceError: 'Usas un nombre que no existe. Revisa que esté bien escrito, incluidas las mayúsculas.',
  TypeError: 'Usas un valor de una forma que no permite, por ejemplo llamar como función a algo que no lo es.',
  RangeError: 'Un valor se salió del límite. Revisa si una función se llama a sí misma sin parar.',
  UnreadableValue: 'Tu función devolvió algo que la nave no puede leer. Devuelve un valor simple, como true o false.',
};

function describeError({ name, message }, errorHints) {
  if (name === 'MissingFunction') return `No encuentro la función ${message}. Revisa que exista y que se llame exactamente así.`;
  const hint = errorHints?.[name] ?? ERROR_HINTS[name] ?? 'El código se detuvo por un error.';
  return message ? `${hint}\nDetalle: ${message}` : hint;
}

// Shows texts, arrays and objects as they are written in the code.
function formatValue(value, depth = 0) {
  if (typeof value === 'string') return `"${value}"`;
  if (typeof value !== 'object' || value === null) return String(value);
  if (depth === 2) return '…'; // the player's object can have itself inside
  const format = (item) => formatValue(item, depth + 1);
  if (Array.isArray(value)) return `[${value.map(format).join(', ')}]`;
  return `{ ${Object.entries(value).map(([name, item]) => `${name}: ${format(item)}`).join(', ')} }`;
}

// Two objects are equal if they have the same properties, in any order.
function isEqual(value, expected) {
  if (typeof expected !== 'object' || typeof value !== 'object' || value === null) return value === expected;
  const names = Object.keys(expected);
  return names.length === Object.keys(value).length && names.every((name) => isEqual(value[name], expected[name]));
}

// Turns the result of the code into a message for the player.
export function getFeedback(puzzle, result) {
  if (result.error) return { solved: false, message: describeError(result.error, puzzle.errorHints) };

  const index = puzzle.cases.findIndex(({ expected }, i) => !isEqual(result.values[i], expected));
  if (index === -1) return { solved: true, message: puzzle.success };

  const { args, expected, hint } = puzzle.cases[index];
  return {
    solved: false,
    message: `Probé ${puzzle.functionName}(${args.map((arg) => formatValue(arg)).join(', ')}): esperaba ${formatValue(expected)} y recibí ${formatValue(result.values[index])}.\nPista: ${hint}`,
  };
}
