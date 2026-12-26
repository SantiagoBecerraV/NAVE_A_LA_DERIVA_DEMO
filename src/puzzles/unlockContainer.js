export const unlockContainerPuzzle = {
  title: 'Contenedor asegurado',
  tip: 'También puedes cambiar una propiedad: escribe el objeto, un punto, el nombre, `=` y el valor nuevo. Las demás propiedades quedan igual.',
  challenge:
    'El siguiente contenedor tiene el seguro puesto y está en otra zona. Escribe dos líneas: una cambia `isLocked` a `false` y la otra cambia `zone` a `"B"`.',
  example: `const robot = { name: "Nova", energy: 80 };

robot.energy = 100;
// robot is { name: "Nova", energy: 100 }`,
  success: 'El segundo contenedor quedó libre y ya une los dos lados de la bodega. Crúzalo para llegar a la terminal del inventario.',
  functionName: 'unlockContainer',
  starterCode: `// For example: { zone: "A", isLocked: true, weight: 80 }
function unlockContainer(container) {
  // Write your code here


  return container;
}
`,
  cases: [
    {
      args: [{ zone: 'A', isLocked: true, weight: 80 }],
      expected: { zone: 'B', isLocked: false, weight: 80 },
      hint: 'Hacen falta dos cambios. false va sin comillas y "B" va con comillas, porque es un texto. Cambia la propiedad del objeto, por ejemplo container.zone, y no solo zone.',
    },
    {
      args: [{ zone: 'C', isLocked: true, weight: 30 }],
      expected: { zone: 'B', isLocked: false, weight: 30 },
      hint: 'Este contenedor pesa 30 y debe seguir pesando 30. Cambia solo dos propiedades del objeto que recibes, no escribas uno fijo.',
    },
  ],
};
