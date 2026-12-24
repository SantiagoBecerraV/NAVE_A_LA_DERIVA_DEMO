export const chargePuzzle = {
  title: 'Batería vacía',
  tip: 'Una función recibe datos en sus parámetros y entrega un resultado con `return`. Si no hay `return`, entrega `undefined`.',
  challenge:
    'El cargador calcula la carga (`charge`), pero nunca la entrega. Además, cada celda (`cells`) da 25 de carga, no 20. Corrige las dos cosas.',
  example: `function getDouble(number) {
  const result = number * 2;
  return result;
}

getDouble(4); // 8`,
  success: 'El robot ya tiene batería. La terminal de los brazos, al fondo a la izquierda, tiene energía.',
  functionName: 'getCharge',
  starterCode: `function getCharge(cells) {
  const charge = cells * 20;

  // Return the charge here

}
`,
  // The player sees the hint of the first case that fails.
  cases: [
    {
      args: [4],
      expected: 100,
      hint: 'Son 4 celdas de 25. Si recibo undefined, tu función no entrega nada: usa return. Si recibo 80, revisa cuánto da cada celda.',
    },
    {
      args: [2],
      expected: 50,
      hint: 'Ahora son 2 celdas, así que un número fijo no sirve siempre. Usa el parámetro cells.',
    },
  ],
};
