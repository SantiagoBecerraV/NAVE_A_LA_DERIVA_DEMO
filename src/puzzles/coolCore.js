export const coolCorePuzzle = {
  title: 'Núcleo sobrecalentado',
  tip: 'Un `while` repite su código mientras la condición sea verdadera. Dentro tiene que cambiar algo, o el ciclo nunca termina.',
  challenge:
    'Escribe un `while`: mientras `temperature` sea mayor que 300, resta 50 a `temperature` y suma 1 a `discharges`. Así sabremos cuántas descargas de refrigerante hacen falta.',
  example: `let water = 10;
let glasses = 0;

while (water > 0) {
  water -= 2;
  glasses += 1;
}
// glasses is 5`,
  success: 'El núcleo se está enfriando. La salida, detrás del reactor, se está abriendo.',
  functionName: 'coolCore',
  starterCode: `function coolCore(temperature) {
  let discharges = 0;

  // Write your while here

  return discharges;
}
`,
  cases: [
    {
      args: [300],
      expected: 0,
      hint: 'El núcleo está justo a 300, y 300 no es mayor que 300: no hace falta ninguna descarga. Revisa tu condición.',
    },
    {
      args: [400],
      expected: 2,
      hint: 'De 400 a 300 hacen falta 2 descargas de 50 grados. Escribe un while que, en cada vuelta, reste 50 a temperature y sume 1 a discharges.',
    },
    {
      args: [310],
      expected: 1,
      hint: '310 todavía es mayor que 300, así que hace falta una descarga. Revisa el número de tu condición.',
    },
    {
      args: [1000],
      expected: 14,
      hint: 'El núcleo está muy caliente y hay que repetir más veces. Deja que el while decida cuántas, no un número fijo.',
    },
  ],
};
