export const totalEnergyPuzzle = {
  title: 'Medidor dañado',
  tip: 'Un `for` repite su código. Aquí `i` empieza en 0 y sube de uno en uno, así que `rods[i]` es una barra distinta en cada vuelta.',
  challenge:
    'Suma la energía de todas las barras. Escribe dentro del ciclo la línea que añade cada barra a `total` y corrige el límite: ahora solo da 3 vueltas, aunque haya más barras.',
  example: `const names = ["Ana", "Leo", "Sam", "Eva"];
let letters = 0;

for (let i = 0; i < names.length; i++) {
  letters += names[i].length;
}
// letters is 12`,
  steps: [
    'Ponte en la línea vacía que está debajo del comentario, dentro de las llaves del `for`.',
    'Escribe `total` y después `+=`. Ese signo significa: súmale esto a lo que ya tenías.',
    'Después de `+=` escribe `rods` y, entre corchetes, la letra `i`: es la barra de esta vuelta. Termina con punto y coma.',
    'Sube a la línea del `for` y borra el 3. En su lugar escribe `rods`, un punto y `length`. No cambies el signo `<`.',
  ],
  success: 'El medidor ya cuenta todas las barras. La terminal del núcleo, frente al reactor, tiene energía.',
  functionName: 'getTotalEnergy',
  starterCode: `function getTotalEnergy(rods) {
  let total = 0;

  for (let i = 0; i < 3; i++) {
    // Add each rod to total here

  }

  return total;
}
`,
  cases: [
    {
      args: [[10, 20, 30]],
      expected: 60,
      hint: 'El total debe crecer en cada vuelta: súmale la barra de la posición i. Si recibo NaN, leíste una barra que no existe: revisa si usas <= en lugar de <.',
    },
    {
      args: [[10, 20, 30, 40, 50]],
      expected: 150,
      hint: 'Hay 5 barras y tu ciclo no las lee todas. ¿Qué dato te dice cuántas barras hay?',
    },
    {
      args: [[25, 5]],
      expected: 30,
      hint: 'Aquí solo hay 2 barras. Usa rods.length como límite en lugar de un número fijo.',
    },
    {
      args: [[]],
      expected: 0,
      hint: 'Sin barras, el total es 0. Revisa con qué valor empieza total.',
    },
  ],
};
