export const nearestStationPuzzle = {
  title: 'Rumbo perdido',
  tip: 'Para buscar el mejor de una lista, guarda en una variable el mejor que has visto hasta ahora. Cuando aparezca uno mejor, cámbiala.',
  challenge:
    'La nave debe ir a la estación más cercana. `nearest` empieza con la primera estación. Escribe un `if` dentro del ciclo: si la distancia (`distance`) de `station` es menor que la de `nearest`, guarda `station` en `nearest`.',
  example: `const robots = [
  { name: "Nova", energy: 35 },
  { name: "Rex", energy: 100 },
];
let strongest = robots[0];

for (const robot of robots) {
  if (robot.energy > strongest.energy) {
    strongest = robot;
  }
}
// strongest.name is "Rex"`,
  success: 'Rumbo encontrado. Vuelve a la nave y mira por la ventana: está girando hacia la estación. La terminal de los motores, al frente, tiene energía.',
  functionName: 'getNearest',
  starterCode: `// Each station is an object, for example: { name: "Alfa", distance: 90 }
function getNearest(stations) {
  let nearest = stations[0];

  for (const station of stations) {
    // Write your if here

  }

  return nearest.name;
}
`,
  cases: [
    {
      args: [[{ name: 'Alfa', distance: 90 }, { name: 'Beta', distance: 40 }, { name: 'Gama', distance: 70 }]],
      expected: 'Beta',
      hint: 'Beta está a 40 y es la más cercana. Si recibo "Alfa", nearest nunca cambió. Si recibo "Gama", compara con nearest.distance, que es la mejor hasta ahora.',
    },
    {
      args: [[{ name: 'Faro', distance: 20 }, { name: 'Nexo', distance: 60 }]],
      expected: 'Faro',
      hint: 'Aquí la primera ya es la más cercana, así que nearest no debe cambiar. Revisa el signo de tu comparación.',
    },
    {
      args: [[{ name: 'Delta', distance: 80 }, { name: 'Eco', distance: 50 }, { name: 'Zeta', distance: 10 }]],
      expected: 'Zeta',
      hint: 'La más cercana es la última. Hay que mirar todas antes de responder: no pongas un return dentro del ciclo.',
    },
  ],
};
