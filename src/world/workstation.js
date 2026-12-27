import * as THREE from 'three';
import { COLORS } from './builder.js';
import { addControlBoard, BOARD } from './controlBoard.js';
import { addCable, addGauge, addScrew, addValve, createStand } from './parts.js';
import { createScreenTexture } from './textures.js';

// The computers of level 1. Each one is a desk against a wall, with the machine that it controls at its sides:
// the switches of the lights, the air of the ship, or the oil that moves the door.
// Inside a desk, x goes to the right, y up and z to the player. The wall is behind.
const HALF_TURN = Math.PI / 2;
const STATION = { width: 2.1, depth: 0.66 };
const TOP = 0.92; // height of the desk
const TILT = 0.55; // of the board with the keys
const OFF = 0x1b2426;

// Level 1, first computer. At the left, the big switches of each lamp. At the right, a lamp to work.
function addLightMachine(builder, desk) {
  const { add, box, pipe, cover, label, materials } = builder;
  const panel = new THREE.Group();
  panel.position.set(-0.82, TOP + 0.24, -0.16);
  desk.add(panel);
  box([0.38, 0.5, 0.14], materials.petrol, [0, 0, 0], undefined, panel);
  cover([0.35, 0.47, 0.012], materials.shell, [0, 0, 0.074], undefined, panel);
  for (const x of [-0.155, 0.155]) for (const y of [-0.215, 0.215]) addScrew(builder, [x, y, 0.082], panel, 0.007);
  const lights = [];
  ['SALA', 'TECHO', 'PASILLO', 'SEÑAL'].forEach((name, i) => {
    const [x, y] = [i % 2 ? 0.08 : -0.08, i < 2 ? 0.11 : -0.1];
    // A wide switch that moves up and down, inside its frame
    box([0.092, 0.13, 0.012], materials.dark, [x, y, 0.084], undefined, panel);
    box([0.06, 0.092, 0.03], i === 3 ? materials.orange : materials.enamel, [x, y, 0.092], [i === 3 ? -0.2 : 0.2, 0, 0], panel);
    label(name, [0.09, 0.022], [x, y - 0.082, 0.0815], undefined, { background: '#1c2527', color: '#e6e8e0' }, panel);
    const light = new THREE.MeshBasicMaterial({ color: i === 3 ? COLORS.amber : 0x4a1410 });
    if (i < 3) lights.push(light);
    pipe(0.007, 0.012, light, [x, y + 0.082, 0.084], [HALF_TURN, 0, 0], panel);
  });
  // The cables go up to the lamps of the ceiling, inside metal tubes.
  for (const x of [-0.1, 0, 0.1]) {
    pipe(0.017, 1.62, materials.steel, [-0.82 + x, 2.2, -0.2], undefined, desk);
    for (const y of [1.55, 2.3]) box([0.055, 0.02, 0.03], materials.dark, [-0.82 + x, y, -0.2], undefined, desk);
    pipe(0.024, 0.04, materials.dark, [-0.82 + x, TOP + 0.51, -0.18], undefined, desk);
  }

  // The lamp: a heavy foot, two arms with springs and a head
  const lamp = new THREE.Group();
  lamp.position.set(0.86, TOP, -0.06);
  lamp.rotation.y = 0.5;
  desk.add(lamp);
  pipe(0.075, 0.025, materials.dark, [0, 0.013, 0], undefined, lamp);
  pipe(0.012, 0.06, materials.steel, [0, 0.05, 0], undefined, lamp);
  for (const z of [-0.012, 0.012]) {
    box([0.01, 0.3, 0.008], materials.steel, [-0.03, 0.21, z], [0, 0, 0.2], lamp);
    box([0.26, 0.01, 0.008], materials.steel, [-0.175, 0.4, z], [0, 0, -0.3], lamp);
  }
  for (const [x, y] of [[0, 0.08], [-0.06, 0.355], [-0.295, 0.437]]) pipe(0.013, 0.04, materials.orange, [x, y, 0], [HALF_TURN, 0, 0], lamp);
  const bulb = new THREE.MeshBasicMaterial({ color: 0x2a3232 });
  const profile = [[0.022, 0.07], [0.026, 0.03], [0.05, 0], [0.068, -0.035], [0.064, -0.035], [0.045, 0]].map((point) => new THREE.Vector2(...point));
  add(new THREE.LatheGeometry(profile, 32), materials.orange, [-0.32, 0.395, 0], [0, 0, 0.12], lamp);
  add(new THREE.SphereGeometry(0.034, 20, 14), bulb, [-0.318, 0.375, 0], undefined, lamp);
  addCable(builder, materials.rubber, [[0, 0.03, -0.07], [0.03, 0.012, -0.13], [0.02, 0.012, -0.2], [0.02, -0.2, -0.27]], 0.006, lamp);
  // A notebook with a pencil
  box([0.13, 0.014, 0.18], materials.orange, [0.83, TOP + 0.008, 0.16], [0, 0.22, 0], desk);
  box([0.122, 0.01, 0.172], materials.enamel, [0.832, TOP + 0.014, 0.16], [0, 0.22, 0], desk);
  pipe(0.0035, 0.14, materials.rail, [0.84, TOP + 0.023, 0.16], [HALF_TURN, 0, 0.5], desk);

  return () => {
    bulb.color.set(0xfff0d2);
    for (const light of lights) light.color.set(COLORS.green);
  };
}

// Second computer: the air. The pipes come from the ceiling, and each one has its instrument and its valve.
function addAirMachine(builder, desk) {
  const { add, box, pipe, cover, label, materials } = builder;
  const blue = new THREE.MeshStandardMaterial({ color: 0x2d6d8c, roughness: 0.45, metalness: 0.2 });
  for (const side of [-1, 1]) {
    const x = side * 0.84;
    cover([0.36, 0.86, 0.02], materials.shell, [x, TOP + 0.47, -0.27], undefined, desk);
    for (const screwX of [-0.15, 0.15]) for (const y of [0.09, 0.85]) addScrew(builder, [x + screwX, TOP + y, -0.258], desk);
    addGauge(builder, side + 4, [x, TOP + 0.7, -0.26], 0.105, desk);
    // The pipe of the wall, with its two joints
    const pipeX = x + side * 0.02;
    pipe(0.028, 1.15, side < 0 ? blue : materials.orange, [pipeX, 2.36, -0.22], undefined, desk);
    pipe(0.028, 0.32, side < 0 ? blue : materials.orange, [pipeX, TOP + 0.3, -0.22], undefined, desk);
    for (const y of [TOP + 0.15, TOP + 0.45, 1.8]) {
      pipe(0.045, 0.02, materials.steel, [pipeX, y, -0.22], undefined, desk);
      pipe(0.045, 0.012, materials.dark, [pipeX, y + 0.018, -0.22], undefined, desk);
    }
    box([0.075, 0.09, 0.08], materials.steel, [pipeX, TOP + 0.3, -0.21], undefined, desk);
    addValve(builder, side < 0 ? blue : materials.orange, [pipeX, TOP + 0.3, -0.18], 0.06, desk);
    label(side < 0 ? 'ENTRADA' : 'SALIDA', [0.15, 0.03], [x, TOP + 0.545, -0.2585], undefined, { background: '#1c2527', color: '#e6e8e0' }, desk);
    // An arrow of the way of the air
    add(new THREE.ConeGeometry(0.022, 0.05, 3), materials.enamel, [pipeX, 2.05, -0.19], [side < 0 ? Math.PI : 0, 0, 0], desk);
  }
  addGauge(builder, 9, [-0.84, TOP + 0.05, 0.02], 0.07, desk);
  addGauge(builder, 11, [0.84, TOP + 0.05, 0.02], 0.07, desk);
  addCable(builder, materials.rubber, [[-0.66, TOP + 0.4, -0.23], [-0.62, TOP + 0.2, -0.14], [-0.72, TOP + 0.06, -0.02], [-0.8, TOP + 0.05, 0]], 0.009, desk);
  addCable(builder, materials.rubber, [[0.66, TOP + 0.4, -0.23], [0.62, TOP + 0.2, -0.14], [0.72, TOP + 0.06, -0.02], [0.8, TOP + 0.05, 0]], 0.009, desk);
  return () => {};
}

// Third computer: the door. The oil of two tanks pushes it, and a lever opens it by hand.
function addDoorMachine(builder, desk) {
  const { add, box, pipe, cover, label, materials } = builder;
  const red = new THREE.MeshStandardMaterial({ color: 0xb3261a, roughness: 0.4, metalness: 0.1 });
  // The tanks, held by metal belts
  for (const x of [0.75, 0.93]) {
    pipe(0.07, 0.34, materials.rail, [x, TOP + 0.25, -0.17], undefined, desk);
    for (const [y, turn] of [[TOP + 0.42, 0], [TOP + 0.08, Math.PI]]) add(new THREE.SphereGeometry(0.07, 24, 10, 0, Math.PI * 2, 0, HALF_TURN), materials.rail, [x, y, -0.17], [turn, 0, 0], desk);
    for (const y of [TOP + 0.16, TOP + 0.34]) pipe(0.0725, 0.022, materials.steel, [x, y, -0.17], undefined, desk);
    pipe(0.016, 0.06, materials.steel, [x, TOP + 0.51, -0.17], undefined, desk);
    box([0.04, 0.03, 0.04], materials.steel, [x, TOP + 0.53, -0.17], undefined, desk);
  }
  pipe(0.012, 0.18, materials.steel, [0.84, TOP + 0.53, -0.17], [0, 0, HALF_TURN], desk);
  box([0.42, 0.045, 0.24], materials.dark, [0.84, TOP + 0.02, -0.17], undefined, desk);
  label('ACEITE 180 bar', [0.12, 0.026], [0.84, TOP + 0.022, -0.048], undefined, { background: '#f4c542' }, desk);
  addGauge(builder, 0, [0.84, TOP + 0.13, 0.0], 0.055, desk);

  // The drawing of the door, with a light at each bolt
  cover([0.36, 0.44, 0.05], materials.dark, [-0.84, TOP + 0.27, -0.2], undefined, desk);
  for (const x of [-0.05, 0.05]) box([0.092, 0.24, 0.012], materials.enamel, [-0.84 + x, TOP + 0.25, -0.17], undefined, desk);
  for (const x of [-0.115, 0.115]) box([0.022, 0.27, 0.014], materials.orange, [-0.84 + x, TOP + 0.255, -0.17], undefined, desk);
  box([0.252, 0.024, 0.014], materials.orange, [-0.84, TOP + 0.395, -0.17], undefined, desk);
  const bolts = new THREE.MeshBasicMaterial({ color: COLORS.red });
  for (const x of [-0.15, 0.15]) for (const y of [0.16, 0.25, 0.34]) pipe(0.009, 0.012, bolts, [-0.84 + x, TOP + y, -0.17], [HALF_TURN, 0, 0], desk);
  label('PUERTA 1', [0.13, 0.03], [-0.84, TOP + 0.445, -0.1735], undefined, { background: '#1c2527', color: '#e6e8e0' }, desk);
  // The lever, between two plates
  for (const x of [-0.93, -0.8]) box([0.012, 0.09, 0.16], materials.steel, [x, TOP + 0.04, 0.06], undefined, desk);
  box([0.022, 0.26, 0.022], materials.steel, [-0.865, TOP + 0.15, 0.02], [-0.5, 0, 0], desk);
  add(new THREE.CapsuleGeometry(0.02, 0.09, 6, 16).rotateZ(HALF_TURN), red, [-0.865, TOP + 0.265, -0.045], undefined, desk);
  return () => bolts.color.set(COLORS.green);
}

const MACHINES = { lights: addLightMachine, pressure: addAirMachine, door: addDoorMachine };

// "kind" is one of the names of MACHINES. "name" is what the sign over the screen says.
export function addWorkstation(builder, group, place, { kind, name, title }) {
  const { add, box, pipe, cover, label, block, materials } = builder;
  const { width, depth } = STATION;
  const desk = createStand(group, place);
  block(place.x, place.z, depth, width); // it is always against a side wall

  // The body: a dark foot, two sides, three doors and an air vent
  box([width - 0.16, 0.1, depth - 0.2], materials.dark, [0, 0.05, -0.06], undefined, desk);
  box([width - 0.04, TOP - 0.16, depth - 0.14], materials.petrol, [0, 0.1 + (TOP - 0.16) / 2, -0.06], undefined, desk);
  const front = depth / 2 - 0.13;
  const door = (width - 0.14) / 3;
  for (const side of [-1, 0, 1]) {
    const doorX = side * door;
    cover([door - 0.014, TOP - 0.24, 0.022], materials.shell, [doorX, 0.47, front + 0.012], undefined, desk);
    for (const screwX of [-1, 1]) for (const y of [0.17, 0.77]) addScrew(builder, [doorX + screwX * (door / 2 - 0.035), y, front + 0.025], desk);
    if (side === 0) {
      box([0.4, 0.3, 0.008], materials.rubber, [0, 0.47, front + 0.024], undefined, desk);
      for (let i = 0; i < 8; i++) box([0.39, 0.024, 0.006], materials.steel, [0, 0.345 + i * 0.036, front + 0.031], [0.7, 0, 0], desk);
      continue;
    }
    pipe(0.007, 0.16, materials.steel, [doorX, 0.7, front + 0.055], [0, 0, HALF_TURN], desk);
    for (const part of [-0.07, 0.07]) pipe(0.006, 0.035, materials.steel, [doorX + part, 0.7, front + 0.038], [HALF_TURN, 0, 0], desk);
  }
  const strip = new THREE.MeshBasicMaterial({ color: OFF });
  box([width - 0.1, 0.01, 0.012], strip, [0, TOP - 0.052, front + 0.03], undefined, desk);
  cover([width, 0.04, depth], materials.shell, [0, TOP - 0.02, 0], undefined, desk, 0.008);
  pipe(0.023, width - 0.02, materials.rubber, [0, TOP - 0.021, depth / 2], [0, 0, HALF_TURN], desk);

  const board = new THREE.Group();
  board.position.set(0, TOP + 0.075, 0.1);
  board.rotation.x = TILT - HALF_TURN;
  board.scale.setScalar(0.88);
  desk.add(board);
  box([BOARD.width + 0.03, BOARD.height + 0.03, 0.1], materials.petrol, [0, 0, -0.0505], undefined, board);
  const lights = addControlBoard(builder, board, kind);

  // The screen: a thin metal case that hangs from an arm
  const monitor = new THREE.Group();
  monitor.position.set(0, 1.55, -0.12);
  monitor.rotation.x = -0.08;
  desk.add(monitor);
  box([1.13, 0.79, 0.06], materials.dark, [0, 0.015, 0], undefined, monitor);
  for (const side of [-1, 1]) {
    box([1.04, 0.01, 0.014], materials.steel, [0, side * 0.327, 0.031], undefined, monitor);
    box([0.01, 0.66, 0.014], materials.steel, [side * 0.519, 0, 0.031], undefined, monitor);
    for (const y of [-0.35, 0.38]) addScrew(builder, [side * 0.545, y, 0.032], monitor, 0.007);
  }
  for (let i = 0; i < 9; i++) box([0.038, 0.014, 0.01], materials.rubber, [(i - 4) * 0.06, -0.352, 0.032], undefined, monitor);
  label(name, [0.62, 0.04], [0, 0.368, 0.0312], undefined, { background: '#1c2527', color: '#f4c542' }, monitor);
  const screen = new THREE.MeshBasicMaterial({ toneMapped: false });
  add(new THREE.PlaneGeometry(1.03, 0.644), screen, [0, 0, 0.0315], undefined, monitor).castShadow = false;
  for (let i = 0; i < 22; i++) box([0.01, 0.4, 0.02], materials.steel, [(i - 10.5) * 0.034, 0.08, -0.036], undefined, monitor); // to cool it
  box([0.12, 0.66, 0.05], materials.steel, [0, 1.24, -0.22], undefined, desk);
  box([0.2, 0.16, 0.06], materials.dark, [0, 1.5, -0.18], undefined, desk);
  for (const cable of [-0.16, 0.15]) addCable(builder, materials.rubber, [[cable, 1.3, -0.15], [cable * 1.2, 1.14, -0.24], [cable * 0.7, TOP - 0.02, -0.25]], 0.01, desk);

  const turnOn = MACHINES[kind](builder, desk);

  return {
    // State: "off", "online", "broken" or "repaired".
    setState(state) {
      screen.map?.dispose();
      screen.map = createScreenTexture(title, state);
      screen.needsUpdate = true;
      strip.color.set({ off: OFF, online: COLORS.blue, broken: COLORS.amber, repaired: COLORS.green }[state]);
      lights.setPower(state === 'off' ? 0 : 1);
      if (state === 'repaired') turnOn();
    },
  };
}
