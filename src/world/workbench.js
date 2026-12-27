import * as THREE from 'three';
import { COLORS } from './builder.js';
import { addControlBoard, BOARD } from './controlBoard.js';
import { joinMeshes } from './join.js';
import { addCable, addGauge, addHandle, addScrew, createStand } from './parts.js';
import { createBatteryTexture } from './surfaces.js';
import { makeTexture } from './textures.js';
import { createZoneScreenTexture } from './zoneScreen.js';

// The computers of level 3: benches of a mechanic, with drawers, tools and a strong tablet on an arm. On the bench there
// is the part of the robot that each one repairs.
// Inside a bench, x goes to the right, y up and z to the player.
const HALF_TURN = Math.PI / 2;
const WIDTH = 1.7;
const DEPTH = 0.66;
const TOP = 0.93;
const PART_X = 0.67; // from the middle to the parts at the sides
const OFF = 0x1b2426;

// A board with holes, to hang the tools
function createPegsTexture() {
  const texture = makeTexture(64, 64, (context) => {
    context.fillStyle = '#ffffff';
    context.fillRect(0, 0, 64, 64);
    context.fillStyle = '#1c2224';
    context.beginPath();
    context.arc(32, 32, 9, 0, Math.PI * 2);
    context.fill();
  });
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(22, 22); // the uv of a panel is in meters
  return texture;
}

function addTools({ add, box, cover, pipe, panel, materials }, bench) {
  cover([WIDTH, 1.14, 0.03], materials.dark, [0, 1.56, -0.42], undefined, bench);
  const pegs = new THREE.MeshStandardMaterial({ color: 0x6f8d8f, map: createPegsTexture(), roughness: 0.7 });
  panel([WIDTH - 0.05, 1.09], pegs, [0, 1.56, -0.403], undefined, bench);
  const z = -0.385;
  // Three wrenches at the left
  [0.34, 0.28, 0.22].forEach((length, i) => {
    const x = -0.78 + i * 0.09;
    const size = 0.032 - i * 0.005;
    box([size * 0.75, length, 0.012], materials.steel, [x, 2.03 - length / 2, z], undefined, bench);
    add(new THREE.TorusGeometry(size, size * 0.42, 8, 24, Math.PI * 1.5), materials.steel, [x, 2.05, z], [0, 0, HALF_TURN * 1.5], bench);
    add(new THREE.TorusGeometry(size * 0.8, size * 0.36, 8, 24), materials.steel, [x, 2.02 - length, z], undefined, bench);
  });
  // A hammer and three screwdrivers at the right
  box([0.13, 0.045, 0.045], materials.steel, [0.6, 2.04, z + 0.015], undefined, bench);
  pipe(0.013, 0.3, materials.wood, [0.6, 1.88, z + 0.015], undefined, bench);
  [materials.orange, materials.rail, materials.orange].forEach((paint, i) => {
    const x = 0.7 + i * 0.05;
    pipe(0.014, 0.11, paint, [x, 2.02, z + 0.01], undefined, bench);
    pipe(0.005, 0.16 - i * 0.03, materials.steel, [x, 1.89 + i * 0.015, z + 0.01], undefined, bench);
  });
  // Tape, and a coil of cable
  for (const [x, y, radius, paint] of [[-0.69, 1.6, 0.06, materials.rail], [0.72, 1.62, 0.075, materials.rubber]]) {
    add(new THREE.TorusGeometry(radius, 0.022, 10, 32), paint, [x, y, z + 0.012], undefined, bench);
  }
}

// The empty battery, with its two cables, and the machine that fills it
function addBatteryPart(builder, bench) {
  const { add, box, pipe, cover, label, materials } = builder;
  const red = new THREE.MeshStandardMaterial({ color: 0xc02a1c, roughness: 0.5 });
  box([0.26, 0.33, 0.21], materials.dark, [-PART_X, TOP + 0.165, -0.13], undefined, bench);
  const paper = new THREE.MeshStandardMaterial({ map: createBatteryTexture(4), roughness: 0.5 });
  add(new THREE.PlaneGeometry(0.17, 0.2975), paper, [-PART_X, TOP + 0.165, -0.024], undefined, bench);
  for (const y of [0.03, 0.3]) box([0.27, 0.02, 0.22], materials.orange, [-PART_X, TOP + y, -0.13], undefined, bench);

  cover([0.29, 0.36, 0.24], materials.orange, [PART_X, TOP + 0.19, -0.13], undefined, bench, 0.025);
  cover([0.25, 0.31, 0.01], materials.dark, [PART_X, TOP + 0.19, -0.007], undefined, bench);
  addGauge(builder, 1, [PART_X, TOP + 0.26, -0.006], 0.062, bench);
  addHandle(builder, materials.rubber, [PART_X, TOP + 0.4, -0.13], 0.2, bench, 0.01);
  const levels = Array.from({ length: 5 }, (_, i) => {
    const level = new THREE.MeshBasicMaterial({ color: OFF });
    box([0.034, 0.022, 0.012], level, [PART_X + (i - 2) * 0.044, TOP + 0.13, 0], undefined, bench);
    return level;
  });
  label('Cargador', [0.16, 0.035], [PART_X, TOP + 0.085, -0.001], undefined, { background: '#f4c542' }, bench);
  for (const [side, paint] of [[-1, red], [1, materials.rubber]]) {
    const x = -PART_X + side * 0.075;
    pipe(0.017, 0.035, materials.brass, [x, TOP + 0.345, -0.13], undefined, bench);
    // The clamp: two jaws, and two handles like scissors
    for (const lean of [-0.16, 0.16]) box([0.016, 0.13, 0.03], paint, [x + lean * 0.1, TOP + 0.42, -0.13], [0, 0, lean], bench);
    pipe(0.013, 0.036, materials.steel, [x, TOP + 0.385, -0.13], [HALF_TURN, 0, 0], bench);
    const low = TOP + 0.016;
    addCable(builder, paint, [[x, TOP + 0.47, -0.13], [x + 0.06, TOP + 0.5, -0.18], [-0.46 + side * 0.02, TOP + 0.3, -0.24], [-0.36, low, -0.2 + side * 0.03], [0, low, -0.24 + side * 0.03], [0.36, low, -0.17 + side * 0.03], [PART_X - 0.15, TOP + 0.07, -0.1 + side * 0.03]], 0.0135, bench);
  }
  return (state) => {
    levels.forEach((level, i) => {
      const color = state === 'repaired' ? COLORS.green : i === 0 ? COLORS.red : OFF;
      level.color.set(state === 'off' ? OFF : color);
    });
  };
}

// A hand of the robot in the vice, and the instrument that measures its force
function addArmsPart(builder, bench) {
  const { add, box, pipe, label, materials } = builder;
  // The vice, with its long screw
  pipe(0.085, 0.03, materials.dark, [-PART_X, TOP + 0.015, -0.1], undefined, bench);
  box([0.11, 0.09, 0.24], materials.petrol, [-PART_X, TOP + 0.07, -0.08], undefined, bench);
  for (const z of [-0.145, -0.02]) {
    box([0.17, 0.09, 0.045], materials.petrol, [-PART_X, TOP + 0.145, z], undefined, bench);
    box([0.17, 0.04, 0.01], materials.steel, [-PART_X, TOP + 0.165, z < -0.1 ? -0.119 : -0.046], undefined, bench);
  }
  pipe(0.013, 0.13, materials.steel, [-PART_X, TOP + 0.075, 0.09], [HALF_TURN, 0, 0], bench);
  pipe(0.007, 0.2, materials.steel, [-PART_X, TOP + 0.075, 0.145], [0, 0, 0.9], bench);

  // The hand. Its fingers fall when it has no force.
  const arm = [-PART_X, TOP, -0.082];
  pipe(0.036, 0.17, materials.steel, [arm[0], TOP + 0.2, arm[2]], undefined, bench);
  pipe(0.056, 0.05, materials.orange, [arm[0], TOP + 0.29, arm[2]], undefined, bench);
  box([0.17, 0.13, 0.08], materials.enamel, [arm[0], TOP + 0.38, arm[2]], undefined, bench);
  box([0.1, 0.06, 0.012], materials.dark, [arm[0], TOP + 0.38, arm[2] + 0.04], undefined, bench);
  const fingers = [-0.058, 0, 0.058].map((x) => {
    const finger = new THREE.Group();
    finger.userData.moves = true;
    finger.position.set(arm[0] + x, TOP + 0.45, arm[2]);
    bench.add(finger);
    pipe(0.019, 0.044, materials.orange, [0, 0, 0], [0, 0, HALF_TURN], finger);
    box([0.036, 0.075, 0.036], materials.enamel, [0, 0.045, 0], undefined, finger);
    pipe(0.015, 0.038, materials.steel, [0, 0.088, 0.002], [0, 0, HALF_TURN], finger);
    box([0.03, 0.07, 0.03], materials.enamel, [0, 0.122, 0.012], [0.3, 0, 0], finger);
    return finger;
  });
  box([0.035, 0.09, 0.04], materials.enamel, [arm[0] + 0.105, TOP + 0.4, arm[2] + 0.02], [0.3, 0, -0.5], bench);

  // The instrument: the spring goes down when something pulls from its hook.
  box([0.28, 0.03, 0.22], materials.dark, [PART_X, TOP + 0.015, -0.13], undefined, bench);
  for (const side of [-1, 1]) pipe(0.012, 0.56, materials.steel, [PART_X + side * 0.11, TOP + 0.3, -0.15], undefined, bench);
  box([0.28, 0.05, 0.08], materials.orange, [PART_X, TOP + 0.58, -0.15], undefined, bench);
  addGauge(builder, 3, [PART_X, TOP + 0.45, -0.17], 0.085, bench);
  const spring = Array.from({ length: 91 }, (_, i) => new THREE.Vector3(PART_X + Math.cos(i * 0.6) * 0.032, TOP + 0.335 - i * 0.0018, -0.13 + Math.sin(i * 0.6) * 0.032));
  add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(spring), 260, 0.0055, 6), materials.steel, [0, 0, 0], undefined, bench);
  add(new THREE.TorusGeometry(0.024, 0.006, 8, 24, Math.PI * 1.5), materials.steel, [PART_X, TOP + 0.13, -0.13], [0, 0, HALF_TURN], bench);
  label('Fuerza', [0.13, 0.035], [PART_X, TOP + 0.58, -0.108], undefined, { background: '#f4c542' }, bench);
  const light = new THREE.MeshBasicMaterial({ color: OFF });
  pipe(0.011, 0.012, light, [PART_X + 0.1, TOP + 0.58, -0.108], [HALF_TURN, 0, 0], bench);

  return (state) => {
    for (const finger of fingers) finger.rotation.x = state === 'repaired' ? 0.1 : 1.75;
    light.color.set({ off: OFF, broken: COLORS.red, repaired: COLORS.green }[state]);
  };
}

// A small robot on a plan of the workshop, and the remote control that moves the big one
function addRoutePart(builder, bench) {
  const { add, box, pipe, materials } = builder;
  const plan = new THREE.Group();
  plan.position.set(-PART_X + 0.02, TOP + 0.11, -0.09);
  plan.rotation.x = 0.42;
  bench.add(plan);
  box([0.36, 0.025, 0.36], materials.dark, [0, 0, 0], undefined, plan);
  const paper = new THREE.MeshStandardMaterial({ color: 0x1d5a86, roughness: 0.8 });
  box([0.33, 0.006, 0.33], paper, [0, 0.014, 0], undefined, plan);
  for (let i = -2; i <= 2; i++) {
    box([0.33, 0.002, 0.002], materials.enamel, [0, 0.018, i * 0.066], undefined, plan);
    box([0.002, 0.002, 0.33], materials.enamel, [i * 0.066, 0.018, 0], undefined, plan);
  }
  for (const x of [-0.13, 0.13]) box([0.03, 0.16, 0.03], materials.steel, [-PART_X + 0.02 + x, TOP + 0.08, -0.22], undefined, bench);
  // The way: one light for each step
  const way = new THREE.MeshBasicMaterial({ color: OFF });
  for (const [x, z] of [[-0.099, 0.066], [-0.099, 0.022], [-0.099, -0.033], [-0.05, -0.033], [0, -0.033], [0.033, -0.033], [0.033, -0.08], [0.033, -0.125], [0.08, -0.125]]) {
    box([0.024, 0.006, 0.024], way, [x, 0.02, z], undefined, plan);
  }
  pipe(0.02, 0.008, materials.orange, [0.13, 0.021, -0.125], undefined, plan);
  const robot = new THREE.Group();
  robot.position.set(-0.099, 0.018, 0.115);
  plan.add(robot);
  for (const x of [-0.018, 0.018]) box([0.022, 0.045, 0.028], materials.enamel, [x, 0.022, 0], undefined, robot);
  box([0.075, 0.055, 0.045], materials.enamel, [0, 0.075, 0], undefined, robot);
  box([0.04, 0.034, 0.036], materials.enamel, [0, 0.122, 0], undefined, robot);
  box([0.032, 0.012, 0.006], materials.dark, [0, 0.124, 0.018], undefined, robot);
  for (const x of [-0.047, 0.047]) box([0.018, 0.06, 0.024], materials.orange, [x, 0.07, 0], undefined, robot);

  // The remote control
  const remote = new THREE.Group();
  remote.position.set(PART_X, TOP + 0.09, -0.06);
  remote.rotation.x = 0.4;
  bench.add(remote);
  box([0.32, 0.07, 0.2], materials.orange, [0, 0, 0], undefined, remote);
  box([0.29, 0.012, 0.17], materials.dark, [0, 0.037, 0], undefined, remote);
  for (const [x, lean] of [[-0.09, 0.25], [0.09, -0.2]]) {
    add(new THREE.TorusGeometry(0.03, 0.006, 8, 28), materials.steel, [x, 0.044, 0.025], [HALF_TURN, 0, 0], remote);
    add(new THREE.SphereGeometry(0.024, 16, 10), materials.rubber, [x, 0.04, 0.025], undefined, remote);
    pipe(0.007, 0.07, materials.steel, [x - lean * 0.035, 0.08, 0.025], [0, 0, lean], remote);
    add(new THREE.SphereGeometry(0.016, 16, 12), materials.orange, [x - lean * 0.075, 0.118, 0.025], undefined, remote);
  }
  const light = new THREE.MeshBasicMaterial({ color: OFF });
  box([0.1, 0.006, 0.04], light, [0, 0.045, -0.05], undefined, remote);
  for (const x of [-0.02, 0.02]) pipe(0.009, 0.014, materials.rail, [x, 0.047, 0.03], undefined, remote);
  for (const [y, radius, length] of [[0.09, 0.007, 0.16], [0.25, 0.005, 0.18], [0.41, 0.003, 0.16]]) pipe(radius, length, materials.steel, [0.13, y, -0.08], undefined, remote);
  add(new THREE.SphereGeometry(0.008, 12, 8), materials.steel, [0.13, 0.49, -0.08], undefined, remote);
  box([0.32, 0.05, 0.05], materials.rubber, [PART_X, TOP + 0.025, -0.14], undefined, bench);
  for (const x of [-0.14, 0.14]) box([0.02, 0.05, 0.1], materials.rubber, [PART_X + x, TOP + 0.02, -0.04], undefined, bench);

  return (state) => {
    way.color.set({ off: OFF, broken: 0x5a4a1e, repaired: COLORS.green }[state]);
    light.color.set({ off: OFF, broken: COLORS.amber, repaired: COLORS.green }[state]);
  };
}

const PARTS = { battery: addBatteryPart, arms: addArmsPart, route: addRoutePart };

// "kind" is one of the names of PARTS. Turn is 0 when the bench looks back, to the start of the ship.
export function createWorkbench(builder, group, place, kind, title) {
  const { add, box, pipe, cover, block, materials } = builder;
  const bench = createStand(group, place);
  const hasWall = place.turn !== 0;
  if (hasWall) block(place.x, place.z, DEPTH + 0.04, WIDTH);
  else block(place.x, place.z, WIDTH, DEPTH + 0.04);

  // Table of wood with corners of steel
  cover([WIDTH, 0.06, DEPTH], materials.wood, [0, TOP - 0.03, 0], undefined, bench, 0.008);
  cover([WIDTH - 0.06, 0.05, DEPTH - 0.08], materials.dark, [0, TOP - 0.085, 0], undefined, bench);
  for (const x of [-1, 1]) for (const z of [-1, 1]) {
    box([0.1, 0.07, 0.1], materials.steel, [x * (WIDTH / 2 - 0.045), TOP - 0.032, z * (DEPTH / 2 - 0.045)], undefined, bench);
  }
  // Four drawers at the left, and an open shelf at the right
  const paint = new THREE.MeshStandardMaterial({ color: 0xa63a1e, roughness: 0.4, metalness: 0.25 });
  box([0.68, 0.76, 0.56], paint, [-0.47, 0.47, -0.01], undefined, bench);
  box([0.64, 0.1, 0.5], materials.dark, [-0.47, 0.05, -0.01], undefined, bench);
  [[0.75, 0.13], [0.605, 0.13], [0.435, 0.18], [0.23, 0.2]].forEach(([y, height], i) => {
    cover([0.63, height, 0.02], paint, [-0.47, y, 0.278], undefined, bench);
    box([0.63, 0.012, 0.012], materials.rubber, [-0.47, y - height / 2 - 0.007, 0.272], undefined, bench);
    addHandle(builder, materials.steel, [-0.47, y + height / 2 - 0.045, 0.288], 0.4, bench, 0.03);
    if (i > 1) for (const x of [-0.28, 0.28]) addScrew(builder, [-0.47 + x, y, 0.29], bench, 0.007);
  });
  for (const z of [-0.26, 0.26]) box([0.06, 0.86, 0.06], materials.steel, [0.78, 0.43, z], undefined, bench);
  box([0.92, 0.03, 0.56], materials.steel, [0.35, 0.24, -0.01], undefined, bench);
  box([0.3, 0.2, 0.32], materials.petrol, [0.1, 0.355, 0], [0, 0.12, 0], bench);
  box([0.31, 0.03, 0.33], materials.orange, [0.1, 0.45, 0], [0, 0.12, 0], bench);
  const gear = new THREE.Shape();
  for (let i = 0; i < 48; i++) {
    const [angle, radius] = [(i / 48) * Math.PI * 2, i % 4 < 2 ? 0.135 : 0.11];
    gear[i ? 'lineTo' : 'moveTo'](Math.cos(angle) * radius, Math.sin(angle) * radius);
  }
  gear.holes.push(new THREE.Path().absarc(0, 0, 0.035, 0, Math.PI * 2));
  add(new THREE.ExtrudeGeometry(gear, { depth: 0.04, bevelEnabled: false }), materials.steel, [0.47, 0.385, 0.06], [-0.25, 0.2, 0], bench);
  pipe(0.055, 0.17, materials.rail, [0.68, 0.34, 0.12], undefined, bench); // oil
  add(new THREE.ConeGeometry(0.055, 0.12, 20), materials.steel, [0.68, 0.485, 0.12], undefined, bench);

  const board = new THREE.Group();
  board.position.set(0, TOP + 0.055, 0.17);
  board.rotation.x = 0.28 - HALF_TURN;
  board.scale.setScalar(0.68);
  bench.add(board);
  box([BOARD.width + 0.09, BOARD.height + 0.08, 0.09], materials.rubber, [0, 0, -0.0455], undefined, board);
  const lights = addControlBoard(builder, board, kind);

  // The tablet: rubber corners, a handle and an arm with two joints
  const tablet = new THREE.Group();
  tablet.position.set(0, 1.49, -0.08);
  tablet.rotation.x = -0.1;
  bench.add(tablet);
  box([1.03, 0.69, 0.05], materials.dark, [0, 0, 0], undefined, tablet);
  for (const x of [-1, 1]) for (const y of [-1, 1]) box([0.13, 0.13, 0.075], materials.orange, [x * 0.49, y * 0.325, 0], undefined, tablet);
  for (const x of [-1, 1]) box([0.03, 0.4, 0.06], materials.rubber, [x * 0.518, 0, 0], undefined, tablet);
  pipe(0.018, 0.42, materials.rubber, [0, 0.415, 0], [0, 0, HALF_TURN], tablet);
  for (const x of [-0.2, 0.2]) box([0.03, 0.09, 0.03], materials.orange, [x, 0.38, 0], undefined, tablet);
  const screen = new THREE.MeshBasicMaterial({ toneMapped: false });
  add(new THREE.PlaneGeometry(0.88, 0.55), screen, [0, 0, 0.0385], undefined, tablet).castShadow = false;
  box([0.92, 0.59, 0.02], materials.rubber, [0, 0, 0.0275], undefined, tablet);
  pipe(0.045, 0.05, materials.steel, [0, 0, -0.045], [HALF_TURN, 0, 0], tablet);
  pipe(0.05, 0.04, materials.dark, [0, TOP + 0.02, -0.26], undefined, bench);
  pipe(0.022, 0.42, materials.steel, [0, TOP + 0.22, -0.26], undefined, bench);
  for (const y of [1.36, 1.49]) pipe(0.034, 0.08, materials.orange, [0, y, y > 1.4 ? -0.17 : -0.25], [0, 0, HALF_TURN], bench);
  box([0.04, 0.17, 0.035], materials.steel, [0, 1.425, -0.21], [0.55, 0, 0], bench);

  if (hasWall) addTools(builder, bench);
  const setPart = PARTS[kind](builder, bench);
  joinMeshes(bench, true);

  return {
    // State: "off", "broken" or "repaired".
    setState(state) {
      screen.map?.dispose();
      screen.map = createZoneScreenTexture('workshop', kind, title, state);
      screen.needsUpdate = true;
      lights.setPower(state === 'off' ? 0 : 1);
      setPart(state);
    },
  };
}
