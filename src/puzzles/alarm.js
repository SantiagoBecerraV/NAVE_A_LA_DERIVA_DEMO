export const alarmPuzzle = {
  title: 'Alarma confundida',
  instructions: [
    'Con else if pruebas otra condición cuando la anterior es falsa. Con else cubres todo lo que queda. Mira el ejemplo.',
    'Devuelve el color de la alarma según la presión (pressure): "red" si es menor que 30, "yellow" si es menor que 70 y "green" en los demás casos.',
  ],
  example: `if (age < 12) {
  return "child";
} else if (age < 18) {
  return "teen";
} else {
  return "adult";
}`,
  success: 'La alarma ya distingue el peligro: ahora está en verde. La terminal de la puerta tiene energía.',
  functionName: 'getAlarmColor',
  starterCode: `function getAlarmColor(pressure) {
  // Write your if, else if and else here

}
`,
  cases: [
    {
      args: [10],
      expected: 'red',
      hint: 'La presión es menor que 30. Empieza con un if para ese caso. Si recibo undefined, tu función no llegó a ningún return.',
    },
    {
      args: [50],
      expected: 'yellow',
      hint: 'No es menor que 30, pero sí menor que 70. Añade un else if para ese caso.',
    },
    {
      args: [90],
      expected: 'green',
      hint: 'No se cumple ninguna de las dos condiciones. Usa else para cubrir lo que queda.',
    },
    {
      args: [29],
      expected: 'red',
      hint: '29 es menor que 30. Revisa el número de tu primera condición.',
    },
    {
      args: [30],
      expected: 'yellow',
      hint: 'La presión es justo 30, y 30 no es menor que 30. Revisa si tu primera condición incluye el 30.',
    },
    {
      args: [69],
      expected: 'yellow',
      hint: '69 es menor que 70. Revisa el número de tu segunda condición.',
    },
    {
      args: [70],
      expected: 'green',
      hint: 'La presión es justo 70, y 70 no es menor que 70. Revisa si tu segunda condición incluye el 70.',
    },
  ],
};
