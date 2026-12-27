import * as THREE from 'three';
import { CORNERS, DESK_WIDTH, DESKS } from './bridgePlan.js';
import { COLORS } from './builder.js';
import { addControlBoard, BOARD } from './controlBoard.js';
import { createBallTexture, createBatteryTexture, createGaugeTexture, createPushTexture } from './surfaces.js';
import { createBridgeScreenTexture } from './textures.js';

// The big computer of the bridge: three desks around the pilot. Each one repairs a different thing, so each one
// has its own machine: batteries, the balls that say where the ship looks, and the levers of the engines.
const HALF_TURN = Math.PI / 2;
const TILT = 0.62; // of the board with the keys, in radians
const OFF = 0x1a2a33;
const SCREEN_Y = 1.62; // meters
const TOP = 0.925; // height of the desk

const createPart = (parent, position = [0, 0, 0], rotation = [0, 0, 0]) => {
  const part = new THREE.Group();
  part.userData.moves = true;
  part.position.set(...position);
  part.rotation.set(...rotation);
  parent.add(part);
  return part;
};

const addCable = ({ add }, material, points, radius, parent) =>
  add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map((point) => new THREE.Vector3(...point))), 20, radius, 8), material, [0, 0, 0], undefined, parent);

// A handle to pull something out: a bar between two feet
function addHandle({ pipe }, material, [x, y, z], length, parent, out = 0.035) {
  pipe(0.008, length, material, [x, y, z + out], [0, 0, HALF_TURN], parent);
  for (const side of [-1, 1]) pipe(0.007, out, material, [x + side * (length / 2 - 0.008), y, z + out / 2], [HALF_TURN, 0, 0], parent);
}

// Two batteries at each side, with a line of lights that says how full they are
function addBatteries(builder, desk) {
  const { add, box, pipe, materials } = builder;
  const light = new THREE.MeshBasicMaterial({ color: OFF });
  const empty = new THREE.MeshBasicMaterial({ color: OFF });
  const orange = new THREE.MeshStandardMaterial({ color: 0xd8641c, roughness: 0.6 });
  for (const side of [-1, 1]) {
    const rack = new THREE.Group();
    rack.position.set(side * 0.985, TOP, 0.06);
    rack.rotation.x = 0.2;
    desk.add(rack);
    box([0.42, 0.05, 0.42], materials.dark, [0, 0.02, 0], undefined, rack);
    for (const i of [0, 1]) {
      const x = (i - 0.5) * 0.196;
      const label = new THREE.MeshStandardMaterial({ map: createBatteryTexture(side + i + 2), roughness: 0.5, metalness: 0.1 });
      box([0.182, 0.13, 0.37], materials.dark, [x, 0.105, 0], undefined, rack);
      for (let line = 0; line < 7; line++) box([0.187, 0.006, 0.36], materials.steel, [x, 0.062 + line * 0.014, 0], undefined, rack); // to cool it
      add(new THREE.PlaneGeometry(0.128, 0.224), label, [x - 0.018, 0.1712, 0.052], [-HALF_TURN, 0, 0], rack);
      for (let line = 0; line < 6; line++) {
        const isFull = line < [5, 3, 4, 6][side + 1 + i];
        box([0.014, 0.006, 0.026], isFull ? light : empty, [x + 0.069, 0.171, 0.142 - line * 0.036], undefined, rack);
      }
      // The two connectors, and their cables to the desk
      for (const [part, material] of [[-0.042, orange], [0.042, materials.rubber]]) {
        box([0.044, 0.012, 0.06], materials.steel, [x + part, 0.175, -0.12], undefined, rack);
        box([0.036, 0.036, 0.05], material, [x + part, 0.192, -0.122], undefined, rack);
        addCable(builder, material, [[x + part, 0.192, -0.14], [x + part, 0.19, -0.18], [x + part * 1.2, 0.15, -0.215], [x + part * 1.2, 0, -0.225]], 0.009, rack);
      }
      const handle = new THREE.Group();
      handle.position.set(x, 0.1, 0.185);
      rack.add(handle);
      addHandle(builder, materials.steel, [0, 0, 0], 0.12, handle, 0.026);
    }
  }
  return { turnOn: () => light.color.set(0x58d67f) };
}

// At each side, a ball inside a round window. It turns when the ship does.
function addBalls({ add, box, materials }, desk) {
  const skin = new THREE.MeshStandardMaterial({ map: createBallTexture(), roughness: 0.45 });
  const mark = new THREE.MeshStandardMaterial({ color: 0xf2b61f, roughness: 0.5 });
  const shine = new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.1, roughness: 0.02, metalness: 0.4, depthWrite: false });
  const balls = [-1, 1].map((side) => {
    const place = new THREE.Group();
    place.position.set(side * 0.985, TOP + 0.055, 0.07);
    place.rotation.x = 0.55 - HALF_TURN; // the player sees it from above
    desk.add(place);
    box([0.38, 0.34, 0.2], materials.dark, [0, 0, -0.07], undefined, place);
    add(new THREE.RingGeometry(0.108, 0.15, 48), materials.dark, [0, 0, 0.034], undefined, place);
    add(new THREE.TorusGeometry(0.13, 0.02, 14, 56), materials.steel, [0, 0, 0.034], undefined, place);
    add(new THREE.TorusGeometry(0.112, 0.009, 10, 56), materials.rubber, [0, 0, 0.048], undefined, place);
    for (let i = 0; i < 8; i++) {
      const angle = ((i + 0.5) / 8) * Math.PI * 2;
      add(new THREE.CylinderGeometry(0.005, 0.005, 0.006, 6), materials.dark, [Math.cos(angle) * 0.133, Math.sin(angle) * 0.133, 0.053], [HALF_TURN, 0, 0], place);
    }
    // Marks that do not move, and the glass
    for (const x of [-1, 1]) box([0.05, 0.005, 0.003], mark, [x * 0.062, 0, 0.062], undefined, place);
    box([0.005, 0.03, 0.003], mark, [0, -0.02, 0.062], undefined, place);
    add(new THREE.SphereGeometry(0.17, 32, 10, 0, Math.PI * 2, 0, 0.72).rotateX(HALF_TURN), shine, [0, 0, -0.072], undefined, place);
    for (const x of [-0.15, 0.15]) add(new THREE.CylinderGeometry(0.014, 0.017, 0.03, 12), materials.rubber, [x, -0.14, 0.04], [HALF_TURN, 0, 0], place);
    const ball = createPart(place, [0, 0, -0.045]);
    add(new THREE.SphereGeometry(0.1, 48, 32), skin, [0, 0, 0], undefined, ball);
    return ball;
  });
  let isOn = false;
  return {
    turnOn: () => (isOn = true),
    animate(time) {
      const [first, second] = balls;
      const part = isOn ? 1 : 0.12; // without power they almost do not move
      first.rotation.set(Math.sin(time * 0.5) * 0.4 * part, 0.4 + Math.sin(time * 0.31) * 0.6 * part, Math.sin(time * 0.43) * 0.3 * part);
      second.rotation.set(0.1, -0.6 + time * 0.22 * part, 0);
    },
  };
}

// At each side, two levers over a curved scale. They move forward when the engines push.
function addLevers({ add, box, pipe, materials }, desk) {
  const light = new THREE.MeshBasicMaterial({ color: OFF });
  const scale = new THREE.MeshStandardMaterial({ map: createPushTexture(), roughness: 0.55, metalness: 0.2 });
  const orange = new THREE.MeshStandardMaterial({ color: 0xc9541b, roughness: 0.5 });
  const radius = 0.2;
  const middle = [0, TOP - 0.06, 0.05];
  const levers = [-1, 1].flatMap((side) => {
    const place = new THREE.Group();
    place.position.set(side * 0.985, middle[1], middle[2]);
    desk.add(place);
    // A piece of a wheel, with the numbers around it and two slots
    const curve = (width, size, material, x, from = -0.95, to = 0.95) =>
      add(new THREE.CylinderGeometry(size, size, width, 40, 1, true, from, to - from).rotateZ(HALF_TURN).rotateX(-HALF_TURN), material, [x, 0, 0], undefined, place);
    box([0.4, 0.09, 0.42], materials.dark, [0, 0.075, 0], undefined, place);
    for (const x of [-0.17, 0.17]) add(new THREE.CylinderGeometry(radius + 0.006, radius + 0.006, 0.03, 48, 1, false, -1.1, 2.2).rotateZ(HALF_TURN).rotateX(-HALF_TURN), materials.dark, [x, 0, 0], undefined, place);
    curve(0.31, radius, scale, 0);
    for (const x of [-0.093, 0.093]) curve(0.02, radius + 0.0015, materials.rubber, x, -0.72, 0.72);
    for (const x of [-0.17, 0.17]) curve(0.006, radius + 0.0085, light, x, -0.8, 0.8);
    return [-0.093, 0.093].map((x) => {
      const lever = createPart(place);
      box([0.011, 0.2, 0.03], materials.steel, [x, radius + 0.03, 0], undefined, lever);
      add(new THREE.CapsuleGeometry(0.019, 0.075, 6, 16).rotateZ(HALF_TURN).scale(1, 1, 1.25), materials.rubber, [x, radius + 0.14, 0], undefined, lever);
      for (const part of [-0.034, 0, 0.034]) pipe(0.0205, 0.007, part ? materials.rubber : orange, [x + part, radius + 0.14, 0], [0, 0, HALF_TURN], lever);
      pipe(0.006, 0.014, orange, [x, radius + 0.118, 0.024], [HALF_TURN, 0, 0], lever);
      return lever;
    });
  });
  const setPush = (value) => levers.forEach((lever, i) => (lever.rotation.x = 0.5 - value * (i % 2 ? 0.97 : 1.03)));
  setPush(0);
  return { turnOn: () => light.color.set(0xff8a4c), setPush };
}

const KINDS = [
  { kind: 'energy', color: 0xffc24a, addMachine: addBatteries },
  { kind: 'course', color: 0x74d3f5, addMachine: addBalls },
  { kind: 'engines', color: 0xff8a4c, addMachine: addLevers },
];

// The front of a desk: three metal panels with their screws, an air vent in the middle and a rail for the feet
function addFront(builder, desk, number) {
  const { cover, box, pipe, label, materials } = builder;
  const width = (DESK_WIDTH - 0.06) / 3;
  for (const side of [-1, 0, 1]) {
    const x = side * width;
    cover([width - 0.012, 0.6, 0.024], materials.shell, [x, 0.5, 0.165], undefined, desk);
    for (const [screwX, screwY] of [[-1, -1], [1, -1], [-1, 1], [1, 1], [0, -1], [0, 1]]) {
      pipe(0.0095, 0.006, materials.steel, [x + screwX * (width / 2 - 0.035), 0.5 + screwY * 0.27, 0.179], [HALF_TURN, 0, 0], desk);
    }
    if (side) {
      addHandle(builder, materials.steel, [x, 0.7, 0.176], 0.2, desk);
      label(['ENERGÍA', 'RUMBO', 'MOTORES'][number] + (side < 0 ? '  A' : '  B'), [0.2, 0.036], [x, 0.61, 0.1785], undefined, { background: '#d9dcd6', color: '#232a2e' }, desk);
      continue;
    }
    box([0.56, 0.32, 0.01], materials.rubber, [0, 0.5, 0.178], undefined, desk);
    for (let i = 0; i < 9; i++) box([0.55, 0.026, 0.006], materials.steel, [0, 0.365 + i * 0.034, 0.186], [0.7, 0, 0], desk);
  }
  pipe(0.017, DESK_WIDTH - 0.3, materials.steel, [0, 0.17, 0.27], [0, 0, HALF_TURN], desk);
  for (const x of [-0.8, 0, 0.8]) pipe(0.012, 0.14, materials.steel, [x, 0.17, 0.2], [HALF_TURN, 0, 0], desk);
}

function createDesk(builder, group, { x, z, turn }, number, title) {
  const { add, box, pipe, label, materials } = builder;
  const { kind, color, addMachine } = KINDS[number];
  const desk = createPart(group, [x, 0, z], [0, turn, 0]);
  const width = DESK_WIDTH;

  box([width - 0.2, 0.14, 0.44], materials.dark, [0, 0.07, -0.1], undefined, desk);
  box([width, 0.75, 0.5], materials.navy, [0, 0.5, -0.09], undefined, desk);
  addFront(builder, desk, number);
  const strip = new THREE.MeshBasicMaterial({ color: OFF });
  box([width - 0.06, 0.012, 0.012], strip, [0, 0.852, 0.292], undefined, desk);
  box([width, 0.05, 0.64], materials.navy, [0, TOP - 0.025, -0.02], undefined, desk);
  pipe(0.027, width - 0.02, materials.rubber, [0, TOP - 0.026, 0.3], [0, 0, HALF_TURN], desk);

  // The board with the keys, tilted to the player
  const board = new THREE.Group();
  board.position.set(0, 0.99, 0.1);
  board.rotation.x = TILT - HALF_TURN;
  desk.add(board);
  box([BOARD.width + 0.03, BOARD.height + 0.03, 0.12], materials.navy, [0, 0, -0.0605], undefined, board);
  const lights = addControlBoard(builder, board, kind);

  // The screen, in a thin metal case. It can hide inside the desk.
  const monitor = createPart(desk, [0, SCREEN_Y, -0.16], [-0.12, 0, 0]);
  const [screenWidth, screenHeight] = [width - 0.22, (width - 0.22) / 2.504];
  box([screenWidth + 0.11, screenHeight + 0.13, 0.07], materials.dark, [0, -0.012, 0], undefined, monitor);
  for (const side of [-1, 1]) {
    box([screenWidth + 0.03, 0.012, 0.016], materials.steel, [0, side * (screenHeight / 2 + 0.008), 0.036], undefined, monitor);
    box([0.012, screenHeight + 0.028, 0.016], materials.steel, [side * (screenWidth / 2 + 0.008), 0, 0.036], undefined, monitor);
    for (const y of [-0.51, 0.48]) pipe(0.008, 0.006, materials.steel, [side * (screenWidth / 2 + 0.034), y, 0.036], [HALF_TURN, 0, 0], monitor);
    // The arms that hold it
    pipe(0.035, 0.9, materials.steel, [side * 0.7, -0.62, -0.06], undefined, monitor);
    box([0.14, 0.2, 0.06], materials.dark, [side * 0.7, -0.38, -0.06], undefined, monitor);
  }
  for (let i = 0; i < 16; i++) box([0.05, 0.02, 0.014], materials.rubber, [(i - 7.5) * 0.1, -0.5, 0.038], undefined, monitor); // its own buttons
  label(`PANTALLA ${number + 1}`, [0.16, 0.026], [-1.0, -0.5, 0.0365], undefined, { background: '#1c2527', color: '#aab4b2' }, monitor);
  const screen = createPart(monitor);
  const material = new THREE.MeshBasicMaterial({ toneMapped: false });
  add(new THREE.PlaneGeometry(screenWidth, screenHeight), material, [0, 0, 0.0365], undefined, screen).castShadow = false;
  // The back, that is visible from the nose of the ship
  for (let i = 0; i < 40; i++) box([0.012, 0.5, 0.03], materials.steel, [(i - 19.5) * 0.045, 0.12, -0.045], undefined, monitor);
  for (const cable of [-0.2, -0.12, 0.16]) addCable(builder, materials.rubber, [[cable, -0.3, -0.04], [cable * 1.2, -0.45, -0.12], [cable * 0.8, -0.72, -0.1]], 0.012, monitor);

  const machine = addMachine(builder, desk);

  return {
    ...machine,
    // From 0 (up) to 1 (inside the desk)
    hideScreen: (value) => (monitor.position.y = SCREEN_Y - value * 0.98),
    // State: "off", "broken" or "repaired"
    setState(state) {
      material.map?.dispose();
      material.map = createBridgeScreenTexture(kind, title, state);
      material.needsUpdate = true;
      strip.color.set({ off: OFF, broken: color, repaired: COLORS.green }[state]);
      lights.setPower(state === 'off' ? 0 : 1);
      if (state === 'repaired') machine.turnOn();
    },
  };
}

// Between two desks there is a narrow piece with two instruments, so the three of them are one computer.
function addCorner(builder, group, { x, z, turn }, number) {
  const { add, box, pipe, cover, materials } = builder;
  const corner = new THREE.Group();
  corner.position.set(x, 0, z);
  corner.rotation.y = turn;
  group.add(corner);
  box([0.46, 0.14, 0.4], materials.dark, [0, 0.07, -0.05], undefined, corner);
  box([0.56, 0.78, 0.5], materials.navy, [0, 0.52, -0.06], undefined, corner);
  cover([0.44, 0.6, 0.024], materials.shell, [0, 0.5, 0.195], undefined, corner);
  for (const side of [-1, 1]) for (const y of [0.24, 0.76]) pipe(0.0095, 0.006, materials.steel, [side * 0.18, y, 0.209], [HALF_TURN, 0, 0], corner);
  const top = new THREE.Group();
  top.position.set(0, 0.95, 0.03);
  top.rotation.x = TILT - HALF_TURN;
  corner.add(top);
  box([0.54, 0.4, 0.16], materials.dark, [0, 0, -0.08], undefined, top);
  for (const side of [-1, 1]) {
    const map = createGaugeTexture(number * 2 + side + 3);
    const position = [side * 0.125, 0.06, 0.004];
    add(new THREE.CircleGeometry(0.1, 40), new THREE.MeshBasicMaterial({ map }), position, undefined, top);
    add(new THREE.TorusGeometry(0.104, 0.011, 10, 40), materials.steel, position, undefined, top);
    for (let i = 0; i < 4; i++) {
      const [screwX, screwY] = [i % 2 ? 1 : -1, i < 2 ? 1 : -1];
      pipe(0.005, 0.005, materials.steel, [position[0] + screwX * 0.09, position[1] + screwY * 0.09, 0.002], [HALF_TURN, 0, 0], top);
    }
  }
  for (let i = 0; i < 6; i++) {
    const place = [(i - 2.5) * 0.074, -0.115, 0.004];
    pipe(0.014, 0.008, materials.enamel, place, [HALF_TURN, 0, 0], top);
    pipe(0.009, 0.026, materials.rubber, place, [HALF_TURN, 0, 0], top);
  }
}

// Returns the three desks, in the order of the repairs.
export function createBridgeComputer(builder, group, titles) {
  CORNERS.forEach((place, i) => addCorner(builder, group, place, i));
  return DESKS.map((place, i) => createDesk(builder, group, place, i, titles[i]));
}
