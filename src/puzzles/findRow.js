export const findRowPuzzle = {
  title: 'Inventario perdido',
  tip: '`for (const container of containers)` toma un objeto distinto de la lista en cada vuelta. Para saber si dos valores son iguales se usa `===`.',
  challenge:
    'La grúa busca un contenedor por su código. Escribe un `if` dentro del ciclo: cuando el código (`code`) del contenedor sea igual al `code` que recibes, devuelve su fila (`row`).',
  example: `const robots = [
  { name: "Nova", energy: 100 },
  { name: "Rex", energy: 35 },
];
let ready = 0;

for (const robot of robots) {
  if (robot.energy === 100) {
    ready += 1;
  }
}
// ready is 1`,
  success: 'La grúa encontró el último contenedor. Crúzalo: la salida al puente de mando se está abriendo.',
  functionName: 'findRow',
  starterCode: `// Each container is an object, for example: { code: "A7", row: 3 }
function findRow(containers, code) {
  for (const container of containers) {
    // Write your code here

  }

  return 0; // it is not in the list
}
`,
  cases: [
    {
      args: [[{ code: 'A7', row: 3 }, { code: 'C5', row: 8 }], 'C5'],
      expected: 8,
      hint: 'El contenedor "C5" está en la fila 8. Compara container.code con code y devuelve container.row. Si recibo 3, revisa que uses === y no un solo =.',
    },
    {
      args: [[{ code: 'B2', row: 6 }, { code: 'D1', row: 2 }, { code: 'F9', row: 4 }], 'B2'],
      expected: 6,
      hint: 'Ahora la lista y el código son otros, así que un valor fijo no sirve siempre. Usa el parámetro code en tu comparación.',
    },
    {
      args: [[{ code: 'A7', row: 3 }], 'Z9'],
      expected: 0,
      hint: 'El código "Z9" no está en la lista. Devuelve la fila solo dentro del if y deja el return 0 después del ciclo.',
    },
  ],
};
