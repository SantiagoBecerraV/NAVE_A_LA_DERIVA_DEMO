import * as THREE from 'three';
import { addDoorWall } from './airlock.js';
import { COLORS, createBuilder } from './builder.js';
import { createConsole } from './console.js';
import {
  CARGO_LENGTH,
  CARGO_SIDE,
  CONTAINER,
  getBridge,
  getCranePose,
  getTripSeconds,
  PIT_DEPTH,
  PITS,
  PLATFORMS,
  TRIPS,
} from './crane.js';
import { createRepairs } from './repairs.js';

// Room of level 4: a cargo bay without most of its floor. The crane puts the containers like bridges.
// Inside this file, z = 0 is the entrance and the exit is at z = -CARGO_LENGTH.
const HEIGHT = 6.5;
const WALL = 0.3;
const HALF_TURN = Math.PI / 2;
const RAIL_HEIGHT = 1.05;
// The edges of the platforms without a bridge: x, z, to x, to z
const RAILS = [
  [-6, -4, -5.2, -4], [-3, -4, 6, -4],
  [-6, -8.4, -5.2, -8.4], [-3, -8.4, -2.2, -8.4], [2.2, -8.4, 6, -8.4],
  [-2.2, -8.4, -2.2, -9.6], [-2.2, -11.8, -2.2, -13], [2.2, -8.4, 2.2, -9.6], [2.2, -11.8, 2.2, -13],
  [-6, -13, -2.2, -13], [2.2, -13, 3, -13], [5.2, -13, 6, -13],
  [-6, -17.4, 3, -17.4], [5.2, -17.4, 6, -17.4],
];

function addHull(builder) {
  const { box, panel, block, label, materials } = builder;
  for (const { minX, maxX, minZ, maxZ } of PLATFORMS) {
    const [width, length] = [maxX - minX, maxZ - minZ];
    const [x, z] = [(minX + maxX) / 2, (minZ + maxZ) / 2];
    panel([width, length], materials.floor, [x, 0, z], [-HALF_TURN, 0, 0]);
    box([width, PIT_DEPTH, length], materials.petrol, [x, -PIT_DEPTH / 2 - 0.01, z]);
  }
  panel([CARGO_SIDE * 2, CARGO_LENGTH], materials.dark, [0, -PIT_DEPTH, -CARGO_LENGTH / 2], [-HALF_TURN, 0, 0]);
  panel([CARGO_SIDE * 2, CARGO_LENGTH], materials.ceiling, [0, HEIGHT, -CARGO_LENGTH / 2], [HALF_TURN, 0, 0]);
  for (const side of [-1, 1]) {
    const wall = [side * CARGO_SIDE, (HEIGHT - PIT_DEPTH) / 2, -CARGO_LENGTH / 2];
    panel([CARGO_LENGTH, HEIGHT + PIT_DEPTH], materials.hull, wall, [0, -side * HALF_TURN, 0]);
    block(side * (CARGO_SIDE + WALL / 2), -CARGO_LENGTH / 2, WALL, CARGO_LENGTH);
  }
  addDoorWall(builder, CARGO_SIDE * 2, HEIGHT, WALL / 2);
  addDoorWall(builder, CARGO_SIDE * 2, HEIGHT, -CARGO_LENGTH - WALL / 2);
  label('Salida al puente de mando', [2.6, 0.28], [0, 2.86, -CARGO_LENGTH + 0.03], undefined, { background: '#17393f', color: '#f3ead6' });

  for (const [x, z, toX, toZ] of RAILS) {
    const [sizeX, sizeZ] = [Math.abs(toX - x), Math.abs(toZ - z)];
    const middle = [(x + toX) / 2, (z + toZ) / 2];
    for (const y of [RAIL_HEIGHT, 0.55]) box([sizeX + 0.06, 0.06, sizeZ + 0.06], materials.orange, [middle[0], y, middle[1]]);
    const posts = Math.ceil((sizeX + sizeZ) / 1.5);
    for (let i = 0; i <= posts; i++) {
      const part = i / posts;
      box([0.06, RAIL_HEIGHT, 0.06], materials.steel, [x + (toX - x) * part, RAIL_HEIGHT / 2, z + (toZ - z) * part]);
    }
  }
}

// Its origin is the middle of its top.
function createContainer({ box, panel, label, materials }, group, { x, y, z }, isTurned, code, paint) {
  const { width, height, length } = CONTAINER;
  const container = new THREE.Group();
  container.position.set(x, y, z);
  container.rotation.y = isTurned ? HALF_TURN : 0;
  group.add(container);
  box([width, height, length], paint, [0, -height / 2 - 0.01, 0], undefined, container);
  for (const end of [-1, 0, 1]) box([width + 0.04, height - 0.1, 0.16], materials.dark, [0, -height / 2, end * (length / 2 - 0.2)], undefined, container);
  panel([width, length], materials.path, [0, 0, 0], [-HALF_TURN, 0, 0], container);
  label(code, [1.1, 0.55], [0, 0.012, 0], [-HALF_TURN, 0, 0], { background: '#f4c542' }, container);
  return container;
}

// Two bars that close the ends of a bridge until its container arrives. Returns what moves them: 0 is up and 1 is down.
function createGates({ box, panel, materials }, group, trip) {
  const gates = [-1, 1].map((end) => {
    const gate = new THREE.Group();
    const along = (end * CONTAINER.length) / 2;
    gate.position.set(trip.to.x + (trip.isTurned ? along : 0), 0, trip.to.z + (trip.isTurned ? 0 : along));
    gate.rotation.y = trip.isTurned ? HALF_TURN : 0;
    group.add(gate);
    box([CONTAINER.width, 0.3, 0.05], materials.dark, [0, 0.85, 0], undefined, gate);
    for (const face of [-1, 1]) panel([CONTAINER.width, 0.26], materials.hazard, [0, 0.85, face * 0.028], [0, face === 1 ? 0 : Math.PI, 0], gate);
    return gate;
  });
  return (value) => {
    for (const gate of gates) gate.position.y = -1.1 * value;
  };
}

// The girder goes along the room, the trolley goes from side to side, and the cable goes up and down.
function createCrane({ box, materials }, group) {
  const railY = HEIGHT - 0.5;
  for (const side of [-1, 1]) box([0.24, 0.3, CARGO_LENGTH], materials.petrol, [side * (CARGO_SIDE - 0.12), railY - 0.35, -CARGO_LENGTH / 2]);
  const girder = new THREE.Group();
  group.add(girder);
  box([CARGO_SIDE * 2 - 0.1, 0.4, 0.5], materials.orange, [0, railY, 0], undefined, girder);
  const trolley = new THREE.Group();
  girder.add(trolley);
  box([1, 0.3, 0.8], materials.dark, [0, railY - 0.3, 0], undefined, trolley);
  const cable = box([0.07, 1, 0.07], materials.steel, [0, 0, 0], undefined, trolley);
  const hook = box([1.3, 0.16, 1.3], materials.steel, [0, 0, 0], undefined, trolley);

  return ({ x, y, z }) => {
    girder.position.z = z;
    trolley.position.x = x;
    hook.position.y = y + 0.1;
    cable.scale.y = railY - 0.3 - y;
    cable.position.y = (railY - 0.3 + y) / 2;
  };
}

export function createCargo(scene, colliders, materials, startZ, titles, play) {
  const group = new THREE.Group();
  group.position.z = startZ;
  scene.add(group);
  const parts = createBuilder(group, colliders, materials);
  const builder = { ...parts, block: (x, z, width, depth) => parts.block(x, startZ + z, width, depth) };
  const { label, lamp } = builder;
  const place = ({ minZ, maxZ, ...sides }) => ({ ...sides, minZ: startZ + minZ, maxZ: startZ + maxZ });

  addHull(builder);
  colliders.push(...PITS.map(place));

  // In the order the player repairs them: next to the entrance, left and right.
  const terminals = [
    { x: 1.8, z: -3.3, turn: 0 },
    { x: -CARGO_SIDE + 0.6, z: -11.6, turn: HALF_TURN },
    { x: CARGO_SIDE - 0.6, z: -10.7, turn: -HALF_TURN },
  ];
  const consoles = terminals.map((position, i) => {
    const terminal = createConsole(builder, position, titles[i]);
    terminal.setState('off');
    group.add(terminal.group);
    return terminal;
  });
  for (const [text, i] of [['Seguro del contenedor', 1], ['Inventario', 2]]) {
    const { x, z, turn } = terminals[i];
    label(text, [1.8, 0.24], [Math.sign(x) * (CARGO_SIDE - 0.02), 2.4, z], [0, turn, 0], { background: '#f4c542' });
  }
  label('Zona A', [1.6, 0.4], [CARGO_SIDE - 0.02, 1.8, TRIPS[1].from.z], [0, -HALF_TURN, 0], { background: '#d9601f', color: '#fff4e6' });

  // The containers of the bridges, and two more in the row of the last one
  const paints = [materials.orange, materials.enamel, materials.cloth];
  const containers = TRIPS.map(({ from, isTurned }, i) => createContainer(builder, group, from, isTurned, ['B2', 'D1', 'C5'][i], paints[i]));
  for (const [x, code] of [[-4.8, 'A7'], [0, 'F9']]) createContainer(builder, group, { ...TRIPS[2].from, x }, false, code, materials.orange);
  const lock = lamp(new THREE.BoxGeometry(CONTAINER.width - 0.4, 0.02, 0.14), COLORS.red, [0, 0.01, 0.9], undefined, containers[1]);

  const setHook = createCrane(builder, group);
  const effects = TRIPS.map((trip, i) => {
    const setGates = createGates(builder, group, trip);
    const barrier = place(getBridge(trip));
    colliders.push(barrier);
    return {
      duration: getTripSeconds(i),
      show(progress) {
        const { hook, container } = getCranePose(i, progress);
        setHook(hook);
        containers[i].position.copy(container);
        setGates(THREE.MathUtils.smoothstep(progress, 0.92, 1));
        if (i === 1) lock.material.color.set(COLORS.green);
        // The player can cross only when the container is in its place.
        if (progress === 1) colliders.splice(colliders.indexOf(barrier), 1);
      },
    };
  });
  setHook(getCranePose(0, 0).hook);

  // Four lights and one with shadow, like the other levels (reactor.js explains why).
  const lamps = [
    [0xfff1dc, 60, [0, 5.4, -10.7]],
    [0xcfe6ff, 24, [0, 4.6, -2.4]],
    [0xcfe6ff, 24, [0, 4.6, -18.6]],
    [COLORS.amber, 18, [0, -2.6, -10.7]],
  ].map(([color, strength, position]) => {
    const light = new THREE.PointLight(color, strength);
    light.position.set(...position);
    group.add(light);
    return light;
  });
  lamps[0].castShadow = true;
  lamps[0].shadow.mapSize.set(1024, 1024);
  lamps[0].shadow.bias = -0.002;
  lamps[0].shadow.normalBias = 0.03;
  group.add(new THREE.HemisphereLight(0xcfe3ff, 0x3a3428, 0.9));

  const repairs = createRepairs(effects, play);
  return {
    group,
    terminals: terminals.map(({ x, z }) => ({ x, z: startZ + z })),
    setTerminal: (index, state) => consoles[index].setState(state),
    repair: repairs.start,
    update: repairs.update,
  };
}
