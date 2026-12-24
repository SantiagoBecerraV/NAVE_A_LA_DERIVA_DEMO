export const doorPuzzle = {
  title: 'Puerta bloqueada',
  tip: 'Una condición puede unir dos reglas. El operador que va entre ellas decide si basta con una o hacen falta las dos.',
  challenge:
    'Corrige la condición: la puerta solo se abre (`true`) si la energía (`power`) es de 50 o más y, además, la presión (`pressure`) es de 90 o más.',
  example: `if (age >= 18 && tickets >= 1) {
  return true;
}`,
  success: 'Condición correcta. Vuelve a la nave: la puerta se está abriendo.',
  functionName: 'canOpenDoor',
  starterCode: `function canOpenDoor(power, pressure) {
  if (power > 50 || pressure > 90) {
    return true;
  }

  return false;
}
`,
  // The player sees the hint of the first case that fails.
  cases: [
    {
      args: [80, 100],
      expected: true,
      hint: 'Aquí hay energía y presión de sobra. Revisa que devuelvas true cuando se cumplen las dos reglas.',
    },
    {
      args: [20, 100],
      expected: false,
      hint: 'Falta energía. || significa "o": basta con que se cumpla una regla. ¿Qué operador exige que se cumplan las dos?',
    },
    {
      args: [80, 40],
      expected: false,
      hint: 'Falta presión. Las dos reglas deben cumplirse a la vez, no solo la de la energía.',
    },
    {
      args: [50, 100],
      expected: true,
      hint: 'La energía es justo 50 y eso ya es suficiente. > significa "mayor que" y deja fuera el 50. ¿Cómo se escribe "mayor o igual que"?',
    },
    {
      args: [80, 90],
      expected: true,
      hint: 'La presión es justo 90 y eso ya es suficiente. Revisa si tu comparación incluye el 90.',
    },
  ],
};
