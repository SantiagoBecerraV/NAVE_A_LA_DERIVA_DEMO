export const routeStepsPuzzle = {
  title: 'Robot sin ruta',
  tip: 'Una función puede llamar a otra: escribe su nombre y, entre paréntesis, el dato que necesita. La llamada vale lo que esa función devuelve.',
  challenge:
    'El robot irá a la carga que bloquea la salida (`toLoad`, en metros) y después la apartará (`toSide`, en metros). Llama a `getSteps` una vez para cada tramo y devuelve el total de pasos.',
  example: `function getDouble(number) {
  return number * 2;
}

function getDoublePlusOne(number) {
  return getDouble(number) + 1;
}

getDoublePlusOne(5); // 11`,
  success: 'El robot ya conoce su ruta. Vuelve a la nave y mira cómo aparta la carga de la salida.',
  functionName: 'getRouteSteps',
  starterCode: `// This function already works
function getSteps(meters) {
  return meters * 4;
}

function getRouteSteps(toLoad, toSide) {
  // Write your code here

}
`,
  cases: [
    {
      args: [5, 3],
      expected: 32,
      hint: 'getSteps(5) da 20 pasos y getSteps(3) da 12. Si recibo undefined, falta el return. Si recibo 8, sumaste metros en lugar de pasos.',
    },
    {
      args: [1, 9],
      expected: 40,
      hint: 'Ahora los tramos son de 1 y 9 metros. En cada llamada usa un parámetro distinto, no un número fijo.',
    },
  ],
};
