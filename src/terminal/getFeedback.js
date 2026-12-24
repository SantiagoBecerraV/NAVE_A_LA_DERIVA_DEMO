const ERROR_HINTS = {
  Timeout:
    'Tu código tardó demasiado y lo detuve. Puede ser un ciclo infinito: revisa que la condición del ciclo llegue a ser falsa.',
  SyntaxError: 'JavaScript no entiende el código. Revisa que cada paréntesis, llave y comilla tenga su pareja.',
  ReferenceError: 'Usas un nombre que no existe. Revisa que esté bien escrito, incluidas las mayúsculas.',
  TypeError: 'Usas un valor de una forma que no permite, por ejemplo llamar como función a algo que no lo es.',
  RangeError: 'Un valor se salió del límite. Revisa si una función se llama a sí misma sin parar.',
  UnreadableValue: 'Tu función devolvió algo que la nave no puede leer. Devuelve un valor simple, como true o false.',
};

function describeError({ name, message }) {
  if (name === 'MissingFunction') return `No encuentro la función ${message}. Revisa que exista y que se llame exactamente así.`;
  const hint = ERROR_HINTS[name] ?? 'El código se detuvo por un error.';
  return message ? `${hint}\nDetalle: ${message}` : hint;
}

// Shows texts with quotes and arrays with brackets, as they are written in the code.
function formatValue(value) {
  if (Array.isArray(value)) return `[${value.join(', ')}]`;
  return typeof value === 'string' ? `"${value}"` : String(value);
}

// Turns the result of the code into a message for the player.
export function getFeedback(puzzle, result) {
  if (result.error) return { solved: false, message: describeError(result.error) };

  const index = puzzle.cases.findIndex(({ expected }, i) => result.values[i] !== expected);
  if (index === -1) return { solved: true, message: puzzle.success };

  const { args, expected, hint } = puzzle.cases[index];
  return {
    solved: false,
    message: `Probé ${puzzle.functionName}(${args.map(formatValue).join(', ')}): esperaba ${formatValue(expected)} y recibí ${formatValue(result.values[index])}.\nPista: ${hint}`,
  };
}
