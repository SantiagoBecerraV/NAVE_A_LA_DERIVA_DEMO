export const bridgePowerPuzzle = {
  title: 'Baterías mezcladas',
  tip: 'Dentro de un ciclo puedes poner un `if`. Así cada vuelta decide si ese dato cuenta o no.',
  challenge:
    'El puente necesita saber cuánta energía tiene de verdad, pero el ciclo suma la carga (`charge`) de todas las baterías, también de las dañadas. Haz que solo sume las que funcionan: las que tienen `works` en `true`.',
  example: `const doors = [
  { name: "A", isOpen: true },
  { name: "B", isOpen: false },
];
let openDoors = 0;

for (const door of doors) {
  if (door.isOpen) {
    openDoors += 1;
  }
}
// openDoors is 1`,
  success: 'El puente ya tiene energía y el mapa de la mesa se está encendiendo. La terminal del rumbo, a la derecha, funciona.',
  functionName: 'getPower',
  starterCode: `// Each battery is an object, for example: { charge: 40, works: true }
function getPower(batteries) {
  let power = 0;

  for (const battery of batteries) {
    power += battery.charge;
  }

  return power;
}
`,
  // The player sees the hint of the first case that fails.
  cases: [
    {
      args: [[{ charge: 40, works: true }, { charge: 30, works: false }, { charge: 20, works: true }]],
      expected: 60,
      hint: 'La batería de 30 está dañada y no cuenta. Pon la suma dentro de un if que pregunte por battery.works. Si recibo 40, el return quedó dentro del ciclo.',
    },
    {
      args: [[{ charge: 25, works: false }, { charge: 10, works: true }]],
      expected: 10,
      hint: 'Ahora las baterías son otras y la dañada es la primera. Pregunta por works en cada vuelta, no por un número fijo.',
    },
    {
      args: [[{ charge: 15, works: false }]],
      expected: 0,
      hint: 'Ninguna batería funciona, así que la energía es 0. Revisa con qué valor empieza power.',
    },
  ],
};
