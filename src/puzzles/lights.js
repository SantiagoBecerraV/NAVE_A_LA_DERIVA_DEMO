export const lightsPuzzle = {
  title: 'Luces apagadas',
  // Words between ` marks are shown as code.
  tip: 'Un `if` ejecuta lo que está entre sus llaves solo cuando la condición es verdadera.',
  challenge:
    'Escribe un `if`: cuando el brillo (`brightness`) sea menor que 20, devuelve `true` para encender las luces. En los demás casos debe seguir en `false`.',
  example: `if (speed > 100) {
  return true;
}`,
  success: 'Bien, escribiste tu primer if. Las luces están encendidas y la terminal de la alarma tiene energía.',
  functionName: 'shouldTurnOnLights',
  starterCode: `function shouldTurnOnLights(brightness) {
  // Write your if here

  return false;
}
`,
  // The player sees the hint of the first case that fails.
  cases: [
    {
      args: [5],
      expected: true,
      hint: 'Está casi a oscuras y las luces deben encenderse. Escribe un if que devuelva true cuando brightness sea menor que 20.',
    },
    {
      args: [80],
      expected: false,
      hint: 'Ya hay mucha luz. Revisa el sentido de la comparación: < significa "menor que" y > significa "mayor que".',
    },
    {
      args: [20],
      expected: false,
      hint: 'El brillo es justo 20, y 20 no es menor que 20. ¿Tu comparación incluye el 20 por error?',
    },
    {
      args: [19],
      expected: true,
      hint: '19 es menor que 20, así que las luces deben encenderse. Revisa el número de tu condición.',
    },
  ],
};
