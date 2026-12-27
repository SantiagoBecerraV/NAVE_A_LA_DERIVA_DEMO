import * as THREE from 'three';
import { COLORS } from './builder.js';
import { addControlBoard, BOARD } from './controlBoard.js';
import { joinMeshes } from './join.js';
import { addCable, addGauge, addScrew, addValve, createStand } from './parts.js';
import { FONT, makeTexture } from './textures.js';
import { createZoneScreenTexture } from './zoneScreen.js';

// The computers of level 2: heavy desks of a control room, with thick plates of lead at their sides. Next to the screen
// there is a small part of the machine that each one controls.
// Inside a desk, x goes to the right, y up and z to the player.
const HALF_TURN = Math.PI / 2;
const WIDTH = 1.86;
const TOP = 1.03;
const TILT = 0.4229; // of the board with the keys
const MACHINE_X = 0.745;
const OFF = 0x1b2426;
// The desk and its plates, from one side: z and y of each corner
const BODY = [[-0.3, 0.1], [0.18, 0.1], [0.18, 0.6], [0.36, 0.78], [0.36, 0.85], [-0.04, TOP], [-0.3, TOP]];
const PLATE = [[-0.35, 0], [0.25, 0], [0.25, 0.57], [0.41, 0.74], [0.41, 0.88], [-0.03, 1.08], [-0.35, 1.08]];

function createProfile(corners, width) {
  const shape = new THREE.Shape(corners.map((corner) => new THREE.Vector2(...corner)));
  return new THREE.ExtrudeGeometry(shape, { depth: width, bevelEnabled: false }).translate(0, 0, -width / 2).rotateY(-HALF_TURN);
}

// The sign of radiation
function createRadiationTexture() {
  return makeTexture(256, 256, (context) => {
    context.fillStyle = '#e8b923';
    context.fillRect(0, 0, 256, 256);
    context.fillStyle = '#17191a';
    for (let i = 0; i < 3; i++) {
      const angle = Math.PI / 3 + (i * Math.PI * 2) / 3;
      context.beginPath();
      context.arc(128, 110, 84, angle - 0.52, angle + 0.52);
      context.arc(128, 110, 26, angle + 0.52, angle - 0.52, true);
      context.fill();
    }
    context.beginPath();
    context.arc(128, 110, 16, 0, Math.PI * 2);
    context.fill();
    context.font = `700 34px ${FONT}`;
    context.textAlign = 'center';
    context.fillText('Radiación', 128, 236);
  });
}

// Five small rods like the ones of the core, and a map of the core. The last rod is loose.
function addRodMachine(builder, desk, paint) {
  const { add, box, pipe, cover, label, materials } = builder;
  const rod = new THREE.MeshBasicMaterial({ color: 0xffb347 });
  const lastRod = new THREE.MeshBasicMaterial({ color: COLORS.red });
  cover([0.36, 0.66, 0.03], materials.shell, [-MACHINE_X, 1.36, -0.27], undefined, desk);
  for (const y of [TOP + 0.03, 1.6]) box([0.36, 0.05, 0.17], materials.dark, [-MACHINE_X, y, -0.17], undefined, desk);
  const addRod = (material, x, y, parent) => {
    pipe(0.0175, 0.46, material, [x, y, 0], undefined, parent);
    for (const end of [-0.25, 0.25]) pipe(0.022, 0.05, materials.steel, [x, y + end, 0], undefined, parent);
  };
  const rack = new THREE.Group();
  rack.position.set(-MACHINE_X, 1.34, -0.14);
  desk.add(rack);
  for (let i = 0; i < 4; i++) addRod(rod, (i - 2) * 0.064, 0, rack);
  const loose = new THREE.Group();
  loose.userData.moves = true;
  loose.position.set(-MACHINE_X + 0.128, 1.34, -0.14);
  desk.add(loose);
  addRod(lastRod, 0, 0, loose);

  // The core from above: one square for each place, and five of them are the rods.
  const [dim, bright] = [new THREE.MeshBasicMaterial({ color: OFF }), new THREE.MeshBasicMaterial({ color: OFF })];
  cover([0.37, 0.64, 0.05], paint, [MACHINE_X, 1.36, -0.22], undefined, desk);
  pipe(0.17, 0.03, materials.dark, [MACHINE_X, 1.44, -0.19], [HALF_TURN, 0, 0], desk);
  add(new THREE.TorusGeometry(0.17, 0.011, 8, 48), materials.steel, [MACHINE_X, 1.44, -0.175], undefined, desk);
  const places = { '-2,2': rod, '2,2': rod, '-2,-2': rod, '0,0': rod, '2,-2': lastRod };
  for (let x = -4; x <= 4; x++) {
    for (let y = -4; y <= 4; y++) {
      if (x * x + y * y > 20) continue;
      const material = places[`${x},${y}`] ?? ((x * 7 + y * 5) % 3 ? dim : bright);
      box([0.027, 0.027, 0.012], material, [MACHINE_X + x * 0.032, 1.44 + y * 0.032, -0.17], undefined, desk);
    }
  }
  label('Mapa del núcleo', [0.26, 0.04], [MACHINE_X, 1.21, -0.194], undefined, { background: '#1c2527', color: '#e6e8e0' }, desk);
  for (const x of [-0.1, 0, 0.1]) pipe(0.02, 0.02, x ? materials.dark : materials.orange, [MACHINE_X + x, 1.13, -0.19], [HALF_TURN, 0, 0], desk);

  return (state) => {
    const isOn = state !== 'off';
    loose.position.y = state === 'repaired' ? 1.34 : 1.47;
    lastRod.color.set(state === 'repaired' ? COLORS.green : COLORS.red);
    dim.color.set(isOn ? 0x1f5a4d : OFF);
    bright.color.set(isOn ? 0x74e6c2 : OFF);
  };
}

// What measures the energy: two instruments, and a transformer with its coils of copper.
function addMeterMachine(builder, desk, paint) {
  const { add, box, pipe, cover, label, materials } = builder;
  const copper = new THREE.MeshStandardMaterial({ color: 0xc07a45, roughness: 0.3, metalness: 0.85 });
  const ceramic = new THREE.MeshStandardMaterial({ color: 0xd9d2c0, roughness: 0.25, metalness: 0 });
  cover([0.36, 0.66, 0.05], paint, [-MACHINE_X, 1.37, -0.24], undefined, desk);
  addGauge(builder, 1, [-MACHINE_X, 1.55, -0.215], 0.105, desk);
  addGauge(builder, 2, [-MACHINE_X, 1.27, -0.215], 0.105, desk);
  for (const x of [-0.15, 0.15]) for (const y of [1.08, 1.41, 1.67]) addScrew(builder, [-MACHINE_X + x, y, -0.212], desk);

  for (const y of [TOP + 0.05, 1.49]) box([0.37, 0.08, 0.15], materials.dark, [MACHINE_X, y, -0.17], undefined, desk);
  for (const x of [-0.095, 0.095]) {
    box([0.07, 0.38, 0.07], materials.dark, [MACHINE_X + x, 1.28, -0.17], undefined, desk);
    for (let i = 0; i < 13; i++) add(new THREE.TorusGeometry(0.066, 0.0115, 8, 28), copper, [MACHINE_X + x, 1.145 + i * 0.0235, -0.17], [HALF_TURN, 0, 0], desk);
    // The insulators, with a cable to the wall
    for (let i = 0; i < 4; i++) {
      pipe(0.034, 0.012, ceramic, [MACHINE_X + x, 1.545 + i * 0.028, -0.17], undefined, desk);
      pipe(0.021, 0.028, ceramic, [MACHINE_X + x, 1.55 + i * 0.028, -0.17], undefined, desk);
    }
    add(new THREE.SphereGeometry(0.02, 16, 12), copper, [MACHINE_X + x, 1.67, -0.17], undefined, desk);
    addCable(builder, materials.rubber, [[MACHINE_X + x, 1.67, -0.17], [MACHINE_X + x, 1.74, -0.24], [MACHINE_X + x * 0.6, 1.7, -0.38], [MACHINE_X + x * 0.6, 1.3, -0.5]], 0.013, desk);
  }
  label('Alta tensión', [0.24, 0.05], [MACHINE_X, 1.49, -0.094], undefined, { background: '#f4c542' }, desk);
  return () => {};
}

// The cold water of the core: its tank, and two pipes with their valves.
function addCoolingMachine(builder, desk) {
  const { add, box, pipe, label, materials } = builder;
  const blue = new THREE.MeshStandardMaterial({ color: 0x2d7fa8, roughness: 0.4, metalness: 0.25 });
  const water = new THREE.MeshBasicMaterial({ color: OFF });
  const glass = materials.glass.clone();
  glass.opacity = 0.22;
  for (const [y, height] of [[TOP + 0.03, 0.06], [1.6, 0.05]]) pipe(0.135, height, materials.steel, [-MACHINE_X, y, -0.15], undefined, desk);
  pipe(0.115, 0.5, glass, [-MACHINE_X, 1.33, -0.15], undefined, desk);
  for (let i = 0; i < 4; i++) {
    const angle = (i + 0.5) * HALF_TURN;
    pipe(0.008, 0.52, materials.steel, [-MACHINE_X + Math.cos(angle) * 0.124, 1.33, -0.15 + Math.sin(angle) * 0.124], undefined, desk);
  }
  for (let i = 0; i < 7; i++) box([i % 3 ? 0.03 : 0.055, 0.006, 0.004], materials.enamel, [-MACHINE_X, 1.12 + i * 0.07, -0.032], undefined, desk);
  const level = new THREE.Group();
  level.userData.moves = true;
  level.position.set(-MACHINE_X, 1.085, -0.15);
  desk.add(level);
  pipe(0.1, 0.49, water, [0, 0.245, 0], undefined, level).castShadow = false;
  label('Agua fría', [0.17, 0.035], [-MACHINE_X, TOP + 0.03, -0.0145], undefined, { background: '#1c2527', color: '#e6e8e0' }, desk);

  addCable(builder, blue, [[MACHINE_X - 0.09, 1.02, -0.17], [MACHINE_X - 0.09, 1.25, -0.17], [MACHINE_X - 0.09, 1.4, -0.17], [MACHINE_X - 0.04, 1.47, -0.17], [MACHINE_X + 0.04, 1.47, -0.17], [MACHINE_X + 0.09, 1.4, -0.17], [MACHINE_X + 0.09, 1.25, -0.17], [MACHINE_X + 0.09, 1.02, -0.17]], 0.03, desk);
  for (const side of [-1, 1]) {
    const x = MACHINE_X + side * 0.09;
    for (const y of [TOP + 0.02, 1.16, 1.32]) pipe(0.046, 0.022, materials.steel, [x, y, -0.17], undefined, desk);
    box([0.08, 0.1, 0.08], materials.steel, [x, 1.24, -0.17], undefined, desk);
    addValve(builder, side < 0 ? materials.orange : blue, [x, 1.24, -0.14], 0.062, desk);
    // The same water goes from here to the core.
    addCable(builder, blue, [[side * MACHINE_X, TOP - 0.1, -0.29], [side * MACHINE_X, TOP - 0.13, -0.4], [side * MACHINE_X, 0.4, -0.41], [side * MACHINE_X * 0.9, 0.08, -0.46]], 0.035, desk);
  }
  pipe(0.018, 0.1, materials.steel, [MACHINE_X, 1.52, -0.17], undefined, desk);
  addGauge(builder, 5, [MACHINE_X, 1.63, -0.19], 0.085, desk);

  return (state) => {
    water.color.set(state === 'off' ? OFF : 0x2fb4e6);
    level.scale.y = state === 'repaired' ? 0.92 : 0.28;
  };
}

const MACHINES = { rods: addRodMachine, meter: addMeterMachine, cooling: addCoolingMachine };

// "kind" is one of the names of MACHINES. Turn is 0 when the desk looks back, to the start of the ship.
export function createReactorDesk(builder, group, place, kind, title) {
  const { add, box, pipe, panel, cover, block, materials } = builder;
  const desk = createStand(group, place);
  if (place.turn === 0) block(place.x, place.z, WIDTH, 0.78);
  else block(place.x, place.z, 0.78, WIDTH);

  const paint = new THREE.MeshStandardMaterial({ color: 0x7fa393, roughness: 0.55, metalness: 0.2 });
  const lead = new THREE.MeshStandardMaterial({ color: 0x4c565b, roughness: 0.6, metalness: 0.6 });
  add(createProfile(BODY, WIDTH - 0.1), paint, [0, 0, 0], undefined, desk);
  box([WIDTH - 0.16, 0.1, 0.42], materials.dark, [0, 0.05, -0.07], undefined, desk);
  for (const side of [-1, 1]) {
    const x = side * (WIDTH / 2 - 0.04);
    add(createProfile(PLATE, 0.08), lead, [x, 0, 0], undefined, desk);
    for (const [z, y] of [[-0.27, 0.12], [0.17, 0.12], [-0.27, 0.95], [0.17, 0.52], [-0.05, 0.54]]) {
      pipe(0.017, 0.012, materials.steel, [x + side * 0.043, y, z], [0, 0, HALF_TURN], desk);
    }
    // Doors, in front and behind
    cover([0.52, 0.42, 0.02], materials.shell, [side * 0.55, 0.36, 0.188], undefined, desk);
    for (const screwX of [-0.23, 0.23]) for (const y of [0.18, 0.54]) addScrew(builder, [side * 0.55 + screwX, y, 0.2], desk);
    for (let i = 0; i < 6; i++) box([0.34, 0.014, 0.01], materials.rubber, [side * 0.55, 0.27 + i * 0.036, 0.2], undefined, desk);
    cover([0.8, 0.78, 0.02], materials.shell, [side * 0.43, 0.56, -0.305], undefined, desk);
    for (let i = 0; i < 9; i++) box([0.5, 0.016, 0.012], materials.rubber, [side * 0.43, 0.4 + i * 0.04, -0.317], undefined, desk);
  }
  add(new THREE.PlaneGeometry(0.34, 0.34), new THREE.MeshStandardMaterial({ map: createRadiationTexture(), roughness: 0.5 }), [0, 0.36, 0.186], undefined, desk);
  panel([WIDTH - 0.2, 0.05], materials.hazard, [0, 0.128, 0.184], undefined, desk);
  const strip = new THREE.MeshBasicMaterial({ color: OFF });
  box([WIDTH - 0.24, 0.014, 0.012], strip, [0, 0.815, 0.364], undefined, desk);

  const board = new THREE.Group();
  board.position.set(0, (0.85 + TOP) / 2 + 0.004, 0.164);
  board.rotation.x = TILT - HALF_TURN;
  board.scale.setScalar(1.08);
  desk.add(board);
  box([BOARD.width + 0.03, BOARD.height + 0.025, 0.02], materials.dark, [0, 0, -0.0105], undefined, board);
  const lights = addControlBoard(builder, board, kind);

  // The screen is behind a thick frame, and it has a big tube at its back like the old ones.
  const monitor = new THREE.Group();
  monitor.position.set(0, 1.47, -0.1);
  monitor.rotation.x = -0.09;
  desk.add(monitor);
  box([1.08, 0.75, 0.16], paint, [0, 0, -0.03], undefined, monitor);
  box([0.98, 0.65, 0.05], materials.rubber, [0, 0, 0.045], undefined, monitor);
  box([0.72, 0.5, 0.14], paint, [0, 0, -0.16], undefined, monitor);
  for (let i = 0; i < 7; i++) box([0.5, 0.014, 0.01], materials.rubber, [0, -0.12 + i * 0.04, -0.232], undefined, monitor);
  for (const x of [-0.515, 0.515]) for (const y of [-0.35, 0.35]) addScrew(builder, [x, y, 0.052], monitor, 0.012);
  const screen = new THREE.MeshBasicMaterial({ toneMapped: false });
  add(new THREE.PlaneGeometry(0.9, 0.5625), screen, [0, 0, 0.0715], undefined, monitor).castShadow = false;
  box([0.5, 0.12, 0.2], materials.dark, [0, TOP + 0.05, -0.17], undefined, desk);

  const setMachine = MACHINES[kind](builder, desk, paint);
  joinMeshes(desk, true);

  return {
    // State: "off", "broken" or "repaired".
    setState(state) {
      screen.map?.dispose();
      screen.map = createZoneScreenTexture('reactor', kind, title, state);
      screen.needsUpdate = true;
      strip.color.set({ off: OFF, broken: COLORS.amber, repaired: COLORS.green }[state]);
      lights.setPower(state === 'off' ? 0 : 1);
      setMachine(state);
    },
  };
}
