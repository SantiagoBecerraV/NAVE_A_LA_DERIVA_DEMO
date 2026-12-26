export const totalWeightPuzzle = {
  title: 'Báscula dañada',
  tip: 'Un objeto guarda varios datos juntos. Cada dato tiene un nombre y se llama propiedad. Para leerla escribe el objeto, un punto y el nombre.',
  challenge:
    'Antes de moverlo, la grúa debe saber cuánto pesa el contenedor: la cantidad de cajas (`boxes`) por el peso de cada una (`boxWeight`). Los dos datos están dentro del objeto `container`, pero el código los busca sueltos. Corrígelo.',
  example: `const robot = { name: "Nova", energy: 80 };

robot.name; // "Nova"
robot.energy + 5; // 85`,
  success: 'La grúa ya sabe cuánto pesa y está bajando el primer contenedor. Crúzalo para llegar a la terminal del seguro, a la izquierda.',
  functionName: 'getTotalWeight',
  starterCode: `// container is an object, for example: { boxes: 4, boxWeight: 20 }
function getTotalWeight(container) {
  return boxes * boxWeight;
}
`,
  errorHints: {
    ReferenceError:
      'Usas un nombre que no existe. boxes y boxWeight no están sueltos, están dentro de container: escribe el objeto, un punto y el nombre.',
  },
  // The player sees the hint of the first case that fails.
  cases: [
    {
      args: [{ boxes: 4, boxWeight: 20 }],
      expected: 80,
      hint: 'Son 4 cajas de 20 cada una, y multiplicar se escribe con *. Si recibo NaN, leíste una propiedad que no existe: revisa cómo se llama.',
    },
    {
      args: [{ boxes: 10, boxWeight: 5 }],
      expected: 50,
      hint: 'Ahora es otro contenedor, así que un número fijo no sirve siempre. Lee las dos propiedades del objeto.',
    },
  ],
};
