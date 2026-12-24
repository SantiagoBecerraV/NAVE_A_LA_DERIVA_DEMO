import * as THREE from 'three';
import { addDoorWall, createWallShape } from './airlock.js';
import { COLORS, createBuilder } from './builder.js';
import { createConsole } from './console.js';

// Room of level 2. It is a cross: a tall square with the reactor, and one small room at each side.
const SIZE = 11;
const HEIGHT = 5;
const WALL = 0.3;
const SIDE_ROOM = { width: 4.4, depth: 3, height: 3 };
const RAIL = 2.3; // radius
const RODS = 5;
const HALF_TURN = Math.PI / 2;
const HOT = new THREE.Color(0xff5a1f);
const COLD = new THREE.Color(0x4fc3ff);

export const REACTOR_LENGTH = SIZE;

function addHull(builder, startZ, centerZ) {
  const { panel, plate, block, label, materials } = builder;
  panel([SIZE, SIZE], materials.floor, [0, 0, centerZ], [-HALF_TURN, 0, 0]);
  panel([SIZE, SIZE], materials.ceiling, [0, HEIGHT, centerZ], [HALF_TURN, 0, 0]);
  addDoorWall(builder, SIZE, HEIGHT, startZ + WALL / 2);
  addDoorWall(builder, SIZE, HEIGHT, startZ - SIZE - WALL / 2);
  label('Salida al taller', [2.1, 0.28], [0, 2.86, startZ - SIZE + 0.03], undefined, { background: '#17393f', color: '#f3ead6' });

  const { width, depth, height } = SIDE_ROOM;
  for (const side of [-1, 1]) {
    const turn = [0, -side * HALF_TURN, 0];
    const innerX = (side * SIZE) / 2;
    const middleX = innerX + (side * depth) / 2;
    plate(createWallShape(SIZE, HEIGHT, width, height), WALL, materials.hull, [innerX + side * WALL, 0, centerZ], turn);
    panel([depth, width], materials.path, [middleX, 0.004, centerZ], [-HALF_TURN, 0, 0]);
    panel([depth, width], materials.ceiling, [middleX, height, centerZ], [HALF_TURN, 0, 0]);
    panel([width, height], materials.hull, [innerX + side * depth, height / 2, centerZ], turn);
    block(innerX + side * (depth + WALL / 2), centerZ, WALL, width);
    for (const end of [-1, 1]) {
      panel([depth, height], materials.hull, [middleX, height / 2, centerZ + (end * width) / 2], [0, end === 1 ? Math.PI : 0, 0]);
      block(innerX + side * (depth / 2), centerZ + end * (width / 2 + 0.5), depth, 1);
      const wallLength = (SIZE - width) / 2;
      block(innerX + side * (WALL / 2), centerZ + (end * (width + wallLength)) / 2, WALL, wallLength);
    }
  }
}

// The core, its rail and the fuel rods with their positions: the first one is number 0.
function createCore({ add, pipe, lamp, glow, label, materials }, group, colliders, centerZ) {
  const core = lamp(new THREE.CylinderGeometry(0.95, 0.95, HEIGHT, 40), HOT, [0, HEIGHT / 2, centerZ]);
  const halo = glow(HOT, 7, [0, 2.4, centerZ]);
  const light = new THREE.PointLight(HOT, 60);
  light.position.set(0, 2.6, centerZ);
  light.castShadow = true;
  light.shadow.mapSize.set(1024, 1024);
  light.shadow.bias = -0.002;
  light.shadow.normalBias = 0.03;
  group.add(light);

  for (const y of [0.25, HEIGHT - 0.25]) pipe(1.95, 0.5, materials.petrol, [0, y, centerZ]);
  add(new THREE.TorusGeometry(RAIL - 0.1, 0.04, 10, 64), materials.orange, [0, 1, centerZ], [HALF_TURN, 0, 0]);
  for (let i = 0; i < 12; i++) {
    const angle = (i / 12) * Math.PI * 2;
    pipe(0.03, 1, materials.steel, [Math.sin(angle) * (RAIL - 0.1), 0.5, centerZ + Math.cos(angle) * (RAIL - 0.1)]);
  }
  colliders.push({ x: 0, z: centerZ, radius: RAIL });

  const rods = Array.from({ length: RODS }, (_, i) => {
    const angle = (i - 2) * 0.5;
    const position = [Math.sin(angle) * 1.65, 1.9, centerZ + Math.cos(angle) * 1.65];
    label(String(i), [0.32, 0.32], [Math.sin(angle) * 1.8, 2.4, centerZ + Math.cos(angle) * 1.8], [0, angle, 0], { background: '#1c2527', color: '#f3ead6' });
    return lamp(new THREE.CylinderGeometry(0.12, 0.12, 2.8, 20), COLORS.amber, position);
  });

  return {
    // The last rod: from 0 (out of its place) to 1 (in its place)
    setLastRod(value) {
      rods.at(-1).position.y = 1.9 + (1 - value) * 1.1;
      rods.at(-1).material.color.set(value === 1 ? COLORS.amber : COLORS.red);
    },
    // How many rods the meter already counted
    setCounted(count) {
      rods.forEach((rod, i) => i < count && rod.material.color.set(COLORS.green));
    },
    // From 0 (hot) to 1 (cold)
    setCooling(value) {
      for (const { color } of [core.material, halo.material, light]) color.lerpColors(HOT, COLD, value);
    },
  };
}

export function createReactor(scene, colliders, materials, startZ, titles) {
  const group = new THREE.Group();
  scene.add(group);
  const builder = createBuilder(group, colliders, materials);
  const centerZ = startZ - SIZE / 2;
  const sideX = SIZE / 2 + SIDE_ROOM.depth - 0.6;

  addHull(builder, startZ, centerZ);
  const core = createCore(builder, group, colliders, centerZ);

  // In the order the player repairs them: left, right and in front of the core.
  const terminals = [
    { x: -sideX, z: centerZ, turn: HALF_TURN },
    { x: sideX, z: centerZ, turn: -HALF_TURN },
    { x: 0, z: centerZ + RAIL + 0.5, turn: 0 },
  ];
  const consoles = terminals.map((position, i) => {
    const terminal = createConsole(builder, position, titles[i]);
    terminal.setState('off');
    group.add(terminal.group);
    return terminal;
  });

  // Four lights and one with shadow, like level 1. With another number, Three.js has to prepare
  // all the materials again and the game stops for a moment when the level changes.
  const lamps = [
    [0xbfe0ff, 9, [-sideX + 1.2, 2.6, centerZ]],
    [0xbfe0ff, 9, [sideX - 1.2, 2.6, centerZ]],
    [0xfff1dc, 14, [0, 4.4, startZ - 1.5]],
  ];
  for (const [color, strength, position] of lamps) {
    const light = new THREE.PointLight(color, strength);
    light.position.set(...position);
    group.add(light);
  }
  group.add(new THREE.HemisphereLight(0xcfe3ff, 0x3a3428, 0.9));

  // Each repair moves one of these from 0 to 1. The second number is how many seconds it takes.
  const effects = [
    [core.setLastRod, 1.2],
    [(value) => core.setCounted(Math.floor(value * RODS)), 2.5],
    [core.setCooling, 4],
  ].map(([show, duration]) => ({ show, duration, progress: 0, isOn: false }));
  effects[0].show(0);

  return {
    group,
    terminals,
    setTerminal: (index, state) => consoles[index].setState(state),
    repair(index) {
      effects[index].isOn = true;
    },
    update(seconds) {
      for (const effect of effects) {
        if (!effect.isOn || effect.progress === 1) continue;
        effect.progress = Math.min(1, effect.progress + seconds / effect.duration);
        effect.show(effect.progress);
      }
    },
  };
}
