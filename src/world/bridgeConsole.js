import * as THREE from 'three';
import { DESK_WIDTH, DESKS } from './bridgePlan.js';
import { COLORS } from './builder.js';
import { createWorldMaterial } from './sunlight.js';
import { createBridgeScreenTexture, createGaugeTexture, createKeyboardTexture } from './textures.js';

// The big computer of the bridge: three desks around the pilot. Each one repairs a different thing, so each one
// has its own machine: batteries, a globe to find the way and the levers of the engines.
const HALF_TURN = Math.PI / 2;
const TILT = 0.62; // of the board with the keys, in radians
const OFF = 0x1a2a33;
const SCREEN_Y = 1.62; // meters

const createPart = (parent, position = [0, 0, 0]) => {
  const part = new THREE.Group();
  part.userData.moves = true;
  part.position.set(...position);
  parent.add(part);
  return part;
};

// Glass batteries with light inside
function addBatteries({ add, pipe, materials }, desk) {
  const light = new THREE.MeshBasicMaterial({ color: OFF });
  for (const side of [-1, 1]) {
    for (const x of [0.86, 1.08]) {
      pipe(0.075, 0.34, light, [side * x, 1.13, 0.02], undefined, desk);
      add(new THREE.CylinderGeometry(0.095, 0.095, 0.36, 24, 1, true), materials.glass, [side * x, 1.13, 0.02], undefined, desk);
      for (const y of [0.95, 1.32]) pipe(0.1, 0.05, materials.brass, [side * x, y, 0.02], undefined, desk);
    }
  }
  return { turnOn: () => light.color.set(0xffc24a) };
}

// A globe inside rings of brass
function addGlobe({ add, pipe, materials }, desk) {
  const rings = [-1, 1].map((side) => {
    pipe(0.05, 0.12, materials.brass, [side * 0.97, 0.98, 0.04], undefined, desk);
    const place = createPart(desk, [side * 0.97, 1.21, 0.04]);
    add(new THREE.SphereGeometry(0.1, 28, 20), createWorldMaterial([0x0f4f9e, 0x2f9a63, 0xf2f6f8], [2.2, 2.2, 2.2]), [0, 0, 0], undefined, place);
    return [[0.16, 0.3], [0.185, 1.4]].map(([radius, tilt]) => {
      const ring = createPart(place);
      add(new THREE.TorusGeometry(radius, 0.009, 8, 48), materials.brass, [0, 0, 0], [tilt, 0, 0], ring);
      return ring;
    });
  });
  let isOn = false;
  return {
    turnOn: () => (isOn = true),
    animate(time) {
      if (isOn) rings.flat().forEach((ring, i) => (ring.rotation.y = time * (i % 2 ? -0.7 : 0.5)));
    },
  };
}

// Two big levers that move forward when the engines push
function addLevers({ add, box, pipe, materials }, desk) {
  const light = new THREE.MeshBasicMaterial({ color: OFF });
  const levers = [-1, 1].map((side) => {
    box([0.34, 0.1, 0.4], materials.navy, [side * 0.96, 0.96, 0.05], undefined, desk);
    box([0.05, 0.02, 0.34], light, [side * 0.96, 1.015, 0.05], undefined, desk);
    const lever = createPart(desk, [side * 0.96, 0.94, 0.05]);
    for (const x of [-0.07, 0.07]) box([0.025, 0.34, 0.03], materials.steel, [x, 0.2, 0], undefined, lever);
    pipe(0.035, 0.24, materials.orange, [0, 0.38, 0], [0, 0, HALF_TURN], lever);
    for (const x of [-0.12, 0.12]) add(new THREE.SphereGeometry(0.036, 14, 10), materials.brass, [x, 0.38, 0], undefined, lever);
    return lever;
  });
  const setPush = (value) => levers.forEach((lever) => (lever.rotation.x = 0.45 - value * 1));
  setPush(0);
  return { turnOn: () => light.color.set(0xff8a4c), setPush };
}

const KINDS = [
  { kind: 'energy', color: 0xffc24a, addMachine: addBatteries },
  { kind: 'course', color: 0x74d3f5, addMachine: addGlobe },
  { kind: 'engines', color: 0xff8a4c, addMachine: addLevers },
];

function createDesk(builder, group, { x, z, turn }, { kind, color, addMachine }, title) {
  const { add, box, pipe, materials } = builder;
  const desk = createPart(group, [x, 0, z]);
  desk.rotation.y = turn;
  const width = DESK_WIDTH;

  // Body: a foot, soft panels and lines of brass
  box([width - 0.1, 0.12, 0.62], materials.navy, [0, 0.06, -0.02], undefined, desk);
  box([width, 0.7, 0.52], materials.navy, [0, 0.47, -0.08], undefined, desk);
  for (const side of [-1, 0, 1]) box([width / 3 - 0.08, 0.5, 0.05], materials.quilt, [(side * width) / 3, 0.47, 0.19], undefined, desk);
  for (const y of [0.15, 0.79]) box([width, 0.035, 0.05], materials.brass, [0, y, 0.2], undefined, desk);
  const strip = new THREE.MeshBasicMaterial({ color: OFF });
  box([width - 0.06, 0.03, 0.03], strip, [0, 0.845, 0.29], undefined, desk);
  box([width, 0.09, 0.66], materials.navy, [0, 0.89, -0.02], undefined, desk);

  // The board with the keys, tilted to the player
  const board = new THREE.Group();
  board.position.set(0, 0.99, 0.1);
  board.rotation.x = TILT - HALF_TURN;
  desk.add(board);
  box([1.46, 0.36, 0.1], materials.navy, [0, 0, -0.03], undefined, board);
  const keys = new THREE.MeshStandardMaterial({ map: createKeyboardTexture(), roughness: 0.7 });
  add(new THREE.PlaneGeometry(0.72, 0.25), keys, [0, -0.02, 0.022], undefined, board);
  const buttons = [materials.enamel, materials.orange, materials.brass, new THREE.MeshBasicMaterial({ color })];
  for (const side of [-1, 1]) {
    for (let i = 0; i < 12; i++) {
      const place = [side * (0.44 + (i % 4) * 0.075), 0.09 - Math.floor(i / 4) * 0.095, 0.03];
      add(new THREE.CylinderGeometry(0.024, 0.028, 0.03, 14), buttons[(i * 5 + side + 1) % 4], place, [HALF_TURN, 0, 0], board);
    }
  }

  // The screen, with a thick frame. It can hide inside the desk.
  const monitor = createPart(desk, [0, SCREEN_Y, -0.16]);
  monitor.rotation.x = -0.12;
  box([width - 0.08, 1, 0.12], materials.navy, [0, 0, -0.02], undefined, monitor);
  box([width - 0.02, 0.05, 0.16], materials.brass, [0, 0.51, -0.02], undefined, monitor);
  box([width - 0.02, 0.05, 0.16], materials.brass, [0, -0.51, -0.02], undefined, monitor);
  for (const side of [-1, 1]) box([0.05, 1.06, 0.16], materials.brass, [side * (width / 2 - 0.035), 0, -0.02], undefined, monitor);
  const screen = createPart(monitor);
  const material = new THREE.MeshBasicMaterial({ toneMapped: false });
  const picture = add(new THREE.PlaneGeometry(width - 0.22, (width - 0.22) / 2.504), material, [0, 0, 0.045], undefined, screen);
  picture.castShadow = false;
  // The back, that is visible from the nose of the ship
  for (let i = 0; i < 7; i++) box([1.7, 0.03, 0.03], materials.steel, [0, -0.3 + i * 0.1, -0.09], undefined, monitor);
  for (const side of [-1, 1]) pipe(0.05, 0.9, materials.brass, [side * 0.7, -0.62, -0.05], undefined, monitor);

  // A narrow tower at each side, with round instruments
  for (const side of [-1, 1]) {
    const map = createGaugeTexture(title.length + side * 3 + 5);
    box([0.16, 1.02, 0.3], materials.navy, [side * (width / 2 + 0.03), 0.95 - 0.44, -0.05], undefined, desk);
    add(new THREE.CircleGeometry(0.085, 28), new THREE.MeshBasicMaterial({ map }), [side * 0.56, 1.06, -0.05], [-0.4, 0, 0], desk);
    add(new THREE.TorusGeometry(0.09, 0.014, 8, 28), materials.brass, [side * 0.56, 1.06, -0.05], [-0.4, 0, 0], desk);
  }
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
      if (state === 'repaired') machine.turnOn();
    },
  };
}

// Returns the three desks, in the order of the repairs.
export const createBridgeComputer = (builder, group, titles) =>
  DESKS.map((place, i) => createDesk(builder, group, place, KINDS[i], titles[i]));
