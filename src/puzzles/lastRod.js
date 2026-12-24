export const lastRodPuzzle = {
  title: 'Barra suelta',
  tip: 'Un arreglo (array) guarda varios valores en orden. Las posiciones empiezan en 0: `rods[0]` es el primero. `rods.length` dice cuántos hay.',
  challenge:
    'La última barra del reactor está suelta, pero el código lee la primera. Devuelve la última barra de `rods`, sin importar cuántas haya.',
  example: `const colors = ["red", "green", "blue"];

colors[0];     // "red"
colors[2];     // "blue"
colors.length; // 3`,
  // The second hint: what to write, without the code.
  steps: [
    'Solo tienes que cambiar lo que está entre los corchetes de `rods[0]`. Ese número es la posición que se lee.',
    'Borra el 0. En su lugar escribe `rods`, un punto y `length`: así sabes cuántas barras hay.',
    'Las posiciones empiezan en 0. Con 3 barras, la última está en la posición 2: siempre una menos que la cantidad.',
    'Por eso, sin salir de los corchetes, réstale 1 a lo que acabas de escribir.',
  ],
  success: 'La última barra encajó en su sitio. La terminal del medidor, al otro lado de la sala, tiene energía.',
  functionName: 'getLastRod',
  starterCode: `function getLastRod(rods) {
  return rods[0];
}
`,
  // The player sees the hint of the first case that fails.
  cases: [
    {
      args: [[40, 75, 60]],
      expected: 60,
      hint: 'Hay 3 barras y la primera es la 0. ¿Qué posición tiene la última? Si recibo undefined, leíste una posición que no existe.',
    },
    {
      args: [[10, 20, 30, 40, 50]],
      expected: 50,
      hint: 'Ahora hay 5 barras, así que un número fijo no sirve siempre. Calcula la posición a partir de rods.length.',
    },
    {
      args: [[90]],
      expected: 90,
      hint: 'Con una sola barra, la primera también es la última. Revisa qué posición calculas cuando rods.length es 1.',
    },
  ],
};
