export const countdownPuzzle = {
  title: 'Motores apagados',
  tip: '`push` añade un valor al final de un arreglo: `list.push(5)`. Dentro de un `while` puedes llenar un arreglo vuelta por vuelta.',
  challenge:
    'Los motores esperan la cuenta regresiva: con 3 segundos es `[3, 2, 1]`. Escribe un `while`: mientras `seconds` sea mayor que 0, añade `seconds` a `countdown` con `push` y después réstale 1.',
  example: `const steps = [];
let meters = 10;

while (meters < 40) {
  steps.push(meters);
  meters += 10;
}
// steps is [10, 20, 30]`,
  success: 'Cuenta regresiva lista. Vuelve a la nave y mira al frente: los motores van a arrancar.',
  functionName: 'getCountdown',
  starterCode: `function getCountdown(seconds) {
  const countdown = [];

  // Write your while here

  return countdown;
}
`,
  errorHints: {
    Timeout: 'El ciclo nunca termina y lo detuve. En cada vuelta réstale 1 a seconds, para que la condición llegue a ser falsa.',
    TypeError: 'Escribe countdown.push(seconds), en minúsculas y sin countdown = delante: push ya cambia la lista.',
  },
  cases: [
    {
      args: [3],
      expected: [3, 2, 1],
      hint: 'La cuenta empieza en 3 y termina en 1. Primero añade seconds con push y después réstale 1. Si aparece el 0, revisa el signo de la condición.',
    },
    {
      args: [5],
      expected: [5, 4, 3, 2, 1],
      hint: 'Ahora son 5 segundos, así que una lista fija no sirve siempre. Usa seconds dentro del ciclo.',
    },
    {
      args: [0],
      expected: [],
      hint: 'Con 0 segundos no hay nada que contar. La condición se revisa antes de añadir el primer número.',
    },
  ],
};
