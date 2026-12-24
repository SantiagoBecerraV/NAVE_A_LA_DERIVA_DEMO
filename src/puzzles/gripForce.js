export const gripForcePuzzle = {
  title: 'Brazos sin fuerza',
  tip: 'Una función se escribe así: `function`, su nombre, los parámetros entre paréntesis y el código entre llaves. El orden de los parámetros importa.',
  challenge:
    'Escribe completa la función `getGripForce`. Recibe el peso (`weight`) y después la cantidad de dedos (`fingers`). Devuelve la fuerza de cada dedo: el peso dividido entre los dedos.',
  example: `function getArea(width, height) {
  return width * height;
}

getArea(3, 2); // 6`,
  success:
    'Escribiste una función completa y el robot ya mueve los brazos. La terminal de la ruta, al fondo a la derecha, tiene energía.',
  functionName: 'getGripForce',
  starterCode: `// Write your function here

`,
  cases: [
    {
      args: [100, 5],
      expected: 20,
      hint: 'Cada dedo hace 100 entre 5. Dividir se escribe con /. Si recibo 0.05, los parámetros están al revés. Si recibo undefined, falta el return.',
    },
    {
      args: [90, 3],
      expected: 30,
      hint: 'Ahora el peso es 90 y hay 3 dedos, así que un número fijo no sirve siempre. Usa los dos parámetros.',
    },
  ],
};
