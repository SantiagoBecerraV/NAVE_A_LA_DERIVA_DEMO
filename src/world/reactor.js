import * as THREE from 'three';
import { addDoorWall, createWallShape } from './airlock.js';
import { COLORS, createBuilder } from './builder.js';
import { createConsole } from './console.js';
import { createCore, RAIL, WELL } from './core.js';
import { createEnergy } from './energy.js';

// Room of level 2: a hall with eight walls, a glass dome and the reactor in the middle, and one small room at each side.
// Inside this file, the middle of the hall is x = 0 and z = 0.
const SIZE = 11;
const HALF = SIZE / 2;
const CUT = 2.6; // how much each corner is cut
const FLAT = SIZE - 2 * CUT; // length of the walls that are not diagonal
const HEIGHT = 5.4;
const WALL = 0.3;
const SIDE_ROOM = { width: 4.4, depth: 3, height: 3 };
const DOME = 3.7; // radius
const HALF_TURN = Math.PI / 2;
const OFF = 0x16292e; // a line without energy
const CORNERS = [
  [1, 1],
  [1, -1],
  [-1, -1],
  [-1, 1],
];

export const REACTOR_LENGTH = SIZE;

// The outline of the hall, with a round hole in the middle for the glass.
function createHallShape(holeRadius) {
  const edge = HALF - CUT;
  const shape = new THREE.Shape()
    .moveTo(-edge, -HALF)
    .lineTo(edge, -HALF)
    .lineTo(HALF, -edge)
    .lineTo(HALF, edge)
    .lineTo(edge, HALF)
    .lineTo(-edge, HALF)
    .lineTo(-HALF, edge)
    .lineTo(-HALF, -edge);
  shape.holes.push(new THREE.Path().absarc(0, 0, holeRadius, 0, Math.PI * 2));
  return new THREE.ShapeGeometry(shape, 40);
}

function addWalls(builder, colliders, centerZ) {
  const { panel, plate, box, lamp, block, label, materials } = builder;
  addDoorWall(builder, FLAT, HEIGHT, HALF + WALL / 2);
  addDoorWall(builder, FLAT, HEIGHT, -HALF - WALL / 2);
  label('Salida al taller', [2.1, 0.28], [0, 2.86, -HALF + 0.03], undefined, { background: '#17393f', color: '#f3ead6' });

  const edge = HALF - CUT;
  for (const [sideX, sideZ] of CORNERS) {
    // Diagonal wall
    const middle = HALF - CUT / 2;
    const turn = Math.atan2(-sideX, -sideZ);
    panel([CUT * Math.SQRT2, HEIGHT], materials.hull, [sideX * middle, HEIGHT / 2, sideZ * middle], [0, turn, 0]);
    colliders.push({
      x: sideX * edge,
      z: centerZ + sideZ * HALF,
      toX: sideX * HALF,
      toZ: centerZ + sideZ * edge,
      radius: 0,
    });
    // Where two walls meet: a column with a line of light, and a beam to the dome
    for (const [x, z] of [[edge, HALF], [HALF, edge]]) {
      const angle = Math.atan2(sideX * x, sideZ * z);
      const place = (distance, y) => [Math.sin(angle) * distance, y, Math.cos(angle) * distance];
      const distance = Math.hypot(x, z);
      box([0.34, HEIGHT, 0.34], materials.petrol, place(distance, HEIGHT / 2), [0, angle, 0]);
      lamp(new THREE.BoxGeometry(0.06, 3.4, 0.03), COLORS.blue, place(distance - 0.18, 2.4), [0, angle, 0]);
      box([0.26, 0.28, distance - DOME], materials.petrol, place((distance + DOME) / 2, HEIGHT - 0.12), [0, angle, 0]);
    }
  }

  // Side rooms
  const { width, depth, height } = SIDE_ROOM;
  for (const side of [-1, 1]) {
    const turn = [0, -side * HALF_TURN, 0];
    const middleX = side * (HALF + depth / 2);
    plate(createWallShape(FLAT, HEIGHT, width, height, 0.6), WALL, materials.hull, [side * (HALF + WALL), 0, 0], turn);
    panel([depth, width], materials.path, [middleX, 0.004, 0], [-HALF_TURN, 0, 0]);
    panel([depth, width], materials.ceiling, [middleX, height, 0], [HALF_TURN, 0, 0]);
    panel([width, height], materials.hull, [side * (HALF + depth), height / 2, 0], turn);
    lamp(new THREE.BoxGeometry(1.8, 0.04, 0.22), 0xd8ecf5, [middleX, height - 0.02, 0]);
    block(side * (HALF + depth + WALL / 2), 0, WALL, width);
    for (const end of [-1, 1]) {
      panel([depth, height], materials.hull, [middleX, height / 2, (end * width) / 2], [0, end === 1 ? Math.PI : 0, 0]);
      block(middleX, end * (width / 2 + 0.5), depth, 1);
      const wallLength = (FLAT - width) / 2;
      block(side * (HALF + WALL / 2), (end * (width + wallLength)) / 2, WALL, wallLength);
    }
  }
}

// Floor and ceiling, each one with a round window: the well of the reactor below and space above.
function addWindows({ add, box, panel, lamp, materials }) {
  add(createHallShape(WELL.radius), materials.floor, [0, 0, 0], [-HALF_TURN, 0, 0]);
  add(createHallShape(DOME), materials.ceiling, [0, HEIGHT, 0], [HALF_TURN, 0, 0]);

  // Glass floor, with its beams
  const { radius, depth } = WELL;
  const glassFloor = new THREE.MeshStandardMaterial({
    color: 0x9fd4e6,
    transparent: true,
    opacity: 0.14,
    roughness: 0.1,
    metalness: 0.3,
  });
  add(new THREE.RingGeometry(1.9, radius, 64), glassFloor, [0, 0, 0], [-HALF_TURN, 0, 0]);
  add(new THREE.TorusGeometry(radius, 0.05, 8, 64), materials.orange, [0, 0, 0], [HALF_TURN, 0, 0]);
  for (let i = 0; i < 8; i++) {
    const angle = ((i + 0.5) / 8) * Math.PI * 2;
    const middle = (radius + 1.9) / 2;
    box([0.12, 0.2, radius - 1.9], materials.steel, [Math.sin(angle) * middle, -0.14, Math.cos(angle) * middle], [0, angle, 0]);
  }

  // The well. The player sees it from inside.
  const wellMaterial = materials.hull.clone();
  wellMaterial.side = THREE.BackSide;
  wellMaterial.color.set(0x2c3c41); // dark, so the light of the reactor stands out
  const well = new THREE.CylinderGeometry(radius, radius, depth, 48, 1, true);
  const uv = well.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * Math.PI * 2 * radius, uv.getY(i) * depth);
  add(well, wellMaterial, [0, -depth / 2, 0]);
  add(new THREE.CircleGeometry(radius, 48), materials.dark, [0, -depth, 0], [-HALF_TURN, 0, 0]);

  // Dome
  const glass = new THREE.SphereGeometry(DOME, 48, 12, 0, Math.PI * 2, 0, HALF_TURN);
  const glassMaterial = materials.glass.clone();
  glassMaterial.side = THREE.BackSide;
  add(glass, glassMaterial, [0, HEIGHT, 0]).scale.y = 0.55;
  for (let i = 0; i < 4; i++) {
    const rib = add(new THREE.TorusGeometry(DOME, 0.06, 8, 48, Math.PI), materials.petrol, [0, HEIGHT, 0], [0, (i * Math.PI) / 4, 0]);
    rib.scale.y = 0.55;
  }
  add(new THREE.TorusGeometry(DOME, 0.14, 12, 64), materials.petrol, [0, HEIGHT, 0], [HALF_TURN, 0, 0]);
  lamp(new THREE.TorusGeometry(DOME - 0.13, 0.03, 8, 64), COLORS.blue, [0, HEIGHT - 0.1, 0], [HALF_TURN, 0, 0]);

  // Solid way from the entrance to the core
  panel([1.7, HALF - 1.9], materials.path, [0, 0.006, (HALF + 1.9) / 2], [-HALF_TURN, 0, 0]);
}

// Spare rods in the left room, and the energy meter in the right one. Returns the function that turns on the meter.
function addSideRooms({ box, pipe, lamp, label, materials }, rods) {
  const wallX = HALF + SIDE_ROOM.depth;
  for (const y of [2.12, 2.4]) {
    pipe(0.075, 2, materials.enamel, [-wallX + 0.16, y, 0], [HALF_TURN, 0, 0]);
    for (const z of [-1, 1]) pipe(0.1, 0.16, materials.steel, [-wallX + 0.16, y, z], [HALF_TURN, 0, 0]);
  }
  for (const z of [-0.6, 0.6]) box([0.2, 0.62, 0.1], materials.orange, [-wallX + 0.09, 2.26, z]);
  label('Barras de repuesto', [1.5, 0.2], [-wallX + 0.02, 2.72, 0], [0, HALF_TURN, 0], { background: '#f4c542' });

  box([0.1, 0.72, 2], materials.dark, [wallX - 0.05, 2.28, 0]);
  label('Energía de las barras', [1.6, 0.2], [wallX - 0.02, 2.78, 0], [0, -HALF_TURN, 0], { background: '#f4c542' });
  const bars = Array.from({ length: rods }, (_, i) => {
    const height = [0.34, 0.5, 0.42, 0.56, 0.38][i];
    // The first one is at the left of a player that looks at the meter.
    return lamp(new THREE.BoxGeometry(0.03, height, 0.24), OFF, [wallX - 0.11, 1.98 + height / 2, (i - 2) * 0.36]);
  });
  return (count) => bars.forEach(({ material }, i) => i < count && material.color.set(COLORS.green));
}

// Two lines on the floor that take the energy to a terminal, or to the exit. Returns the function that changes their color.
function addLines({ add }, energy, [x, z], turn, length, gap) {
  const material = energy.createFlow(OFF, length / 0.9);
  for (const side of [-gap / 2, gap / 2]) {
    const place = [x + Math.cos(turn) * side, 0.014, z - Math.sin(turn) * side];
    add(new THREE.PlaneGeometry(0.07, length), material, place, [-HALF_TURN, 0, turn]).castShadow = false;
  }
  return (color) => material.uniforms.color.value.set(color);
}

export function createReactor(scene, colliders, materials, startZ, titles, play) {
  const centerZ = startZ - HALF;
  const group = new THREE.Group();
  group.position.z = centerZ;
  scene.add(group);
  const parts = createBuilder(group, colliders, materials);
  const builder = { ...parts, block: (x, z, width, depth) => parts.block(x, centerZ + z, width, depth) };
  const energy = createEnergy();

  addWalls(builder, colliders, centerZ);
  addWindows(builder);
  const core = createCore(builder, group, colliders, energy, centerZ);
  const setMeter = addSideRooms(builder, core.rods);

  // In the order the player repairs them: left, right and in front of the core.
  const sideX = HALF + SIDE_ROOM.depth - 0.6;
  const terminals = [
    { x: -sideX, z: 0, turn: HALF_TURN },
    { x: sideX, z: 0, turn: -HALF_TURN },
    { x: 0, z: RAIL + 0.5, turn: 0 },
  ];
  const consoles = terminals.map((position, i) => {
    const terminal = createConsole(builder, position, titles[i]);
    terminal.setState('off');
    group.add(terminal.group);
    return terminal;
  });
  const lineLength = sideX - WELL.radius - 0.4;
  const lines = [
    addLines(builder, energy, [-(WELL.radius + lineLength / 2), 0], HALF_TURN, lineLength, 0.5),
    addLines(builder, energy, [WELL.radius + lineLength / 2, 0], -HALF_TURN, lineLength, 0.5),
    addLines(builder, energy, [0, (HALF + RAIL + 0.9) / 2], 0, HALF - RAIL - 0.9, 1.5),
  ];
  const setExitLine = addLines(builder, energy, [0, -(HALF + WELL.radius) / 2], 0, HALF - WELL.radius, 1.5);

  // Four lights and one with shadow, like level 1. With another number, Three.js has to prepare
  // all the materials again and the game stops for a moment when the level changes.
  const lamps = [
    [0xbfe0ff, 9, [-sideX + 1.2, 2.6, 0]],
    [0xbfe0ff, 9, [sideX - 1.2, 2.6, 0]],
    [0xfff1dc, 14, [0, 4.4, HALF - 1.5]],
  ];
  for (const [color, strength, position] of lamps) {
    const light = new THREE.PointLight(color, strength);
    light.position.set(...position);
    group.add(light);
  }
  group.add(new THREE.HemisphereLight(0xcfe3ff, 0x3a3428, 0.6));

  let counted = 0;
  function countRods(value) {
    const count = Math.floor(value * core.rods);
    core.setCounted(count);
    setMeter(count);
    if (count > counted) play('count', count);
    counted = count;
  }

  let heat = 1;
  function cool(value) {
    heat = 1 - value;
    core.setCooling(value);
    core.spray.setOn(value > 0 && value < 0.7);
    if (value === 1) setExitLine(COLORS.green);
  }

  // What each repair does. The game shows it when the player closes the terminal, to see it and hear it.
  const effects = [
    { show: core.setLastRod, duration: 1.2, sound: 'rod' },
    { show: countRods, duration: 2.5 },
    { show: cool, duration: 4.5, sound: 'cooling' },
  ].map((effect) => ({ ...effect, progress: 0, isOn: false }));
  effects[0].show(0);

  return {
    group,
    terminals: terminals.map(({ x, z }) => ({ x, z: centerZ + z })),
    setTerminal(index, state) {
      consoles[index].setState(state);
      lines[index]({ broken: COLORS.amber, repaired: COLORS.green }[state]);
    },
    repair(index) {
      effects[index].isOn = true;
    },
    animate: core.animate,
    // What the player hears: louder near the core and rougher when it is hot. Both go from 0 to 1.
    getHum: ({ x, z }) => ({ loudness: 1 / (1 + (Math.hypot(x, z - centerZ) / 5) ** 2), heat }),
    update(seconds) {
      core.spray.update(seconds);
      for (const effect of effects) {
        if (!effect.isOn || effect.progress === 1) continue;
        if (effect.progress === 0 && effect.sound) play(effect.sound);
        effect.progress = Math.min(1, effect.progress + seconds / effect.duration);
        effect.show(effect.progress);
      }
    },
  };
}
