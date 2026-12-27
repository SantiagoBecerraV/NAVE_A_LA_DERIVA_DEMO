import * as THREE from 'three';
import { addBeam } from './shaft.js';
import { createSunMaterial } from './sunlight.js';
import { createPlatesTexture } from './rocketSkin.js';
import { createSolarTexture, createWindowsTexture } from './textures.js';

// The space station. The middle is at the origin, in meters, and the door for the ships looks to +z.
export const PORT_Z = 19; // where a ship stops
const ARMS_Z = 8.3; // place of the two rooms at the sides
export const SHUTTLE_PORT = { x: 14.1, z: 11.3 }; // the door for the shuttles also looks to +z
const RING = 25; // from the middle to the big wheel
const HALF_TURN = Math.PI / 2;
const GOLD = 0xc98f3a;

// The body in the middle: distance to the axis, and place along it
const CORE = [[0.01, -26], [2.2, -26], [2.6, -25], [2.6, -20], [4.4, -18.5], [4.4, -11], [3.4, -10], [3.4, -7], [5.6, -5.5], [5.6, 5], [4.2, 6.5], [4.2, 10.5], [3, 12], [3, 15.5], [2.4, 16.2], [2.4, 18], [2.75, 18.2], [2.75, PORT_Z], [2, PORT_Z], [1.8, 17]];

export function createStationMaterials() {
  const plates = createPlatesTexture();
  const windows = createWindowsTexture();
  return {
    white: createSunMaterial({ color: 0xe6eaec, map: plates, repeat: [3, 5], bump: 0.05, shine: 0.35 }),
    wheel: createSunMaterial({ color: 0xdfe5e8, map: plates, glow: windows, repeat: [34, 1], shine: 0.35 }),
    house: createSunMaterial({ color: 0xc9d3d8, map: plates, glow: windows, repeat: [1, 1], shine: 0.35 }),
    gold: createSunMaterial({ color: GOLD, shine: 0.7 }),
    dark: createSunMaterial({ color: 0x46545d }),
    solar: createSunMaterial({ map: createSolarTexture(), repeat: [3, 6] }),
    red: new THREE.MeshBasicMaterial({ color: 0xff4a3c }),
    green: new THREE.MeshBasicMaterial({ color: 0x5dff9a }),
    cold: new THREE.MeshBasicMaterial({ color: 0xbfe8ff }),
  };
}

// A dish that looks to +y
const createDish = (radius) => {
  const outline = Array.from({ length: 9 }, (_, i) => new THREE.Vector2(Math.max(0.01, (i / 8) * radius), (i / 8) ** 2 * radius * 0.4));
  return new THREE.LatheGeometry(outline, 28);
};

// "simple" is for the small ones of the map: only one material and fewer parts.
export function createStation(builder, materials, simple = false) {
  const { add } = builder;
  const box = (size, material, position, rotation, parent) => add(new THREE.BoxGeometry(...size), material, position, rotation, parent);
  const group = new THREE.Group();
  group.userData.moves = true;
  const createWheel = (z) => {
    const wheel = new THREE.Group();
    wheel.userData.moves = true;
    wheel.position.z = z;
    group.add(wheel);
    return wheel;
  };
  const tube = (radius, length, material, position, rotation, parent) =>
    add(new THREE.CylinderGeometry(radius, radius, length, simple ? 10 : 24), material, position, rotation, parent);

  add(new THREE.LatheGeometry(CORE.map(([x, y]) => new THREE.Vector2(x, y)), simple ? 16 : 48), materials.white, [0, 0, 0], [HALF_TURN, 0, 0], group);

  // The big wheel, with houses and lifts
  const big = createWheel(0);
  add(new THREE.TorusGeometry(RING, 2.3, simple ? 8 : 24, simple ? 36 : 120), materials.wheel, [0, 0, 0], undefined, big);
  const spokes = simple ? 4 : 6;
  for (let i = 0; i < spokes; i++) {
    const angle = (i / spokes) * Math.PI * 2;
    const [x, y] = [Math.cos(angle), Math.sin(angle)];
    tube(0.85, RING - 7, materials.white, [(x * (RING + 3)) / 2, (y * (RING + 3)) / 2, 0], [0, 0, angle - HALF_TURN], big);
  }
  // The small wheel turns the other way.
  const small = createWheel(-14.5);
  add(new THREE.TorusGeometry(13, 1.3, simple ? 6 : 18, simple ? 28 : 80), materials.wheel, [0, 0, 0], undefined, small);
  for (let i = 0; i < 4; i++) tube(0.5, 8.5, materials.dark, [Math.cos(i * HALF_TURN) * 8.3, Math.sin(i * HALF_TURN) * 8.3, 0], [0, 0, i * HALF_TURN - HALF_TURN], small);

  // The wings with solar cells
  const wings = simple ? [-1, 1] : [-3, -2, -1, 1, 2, 3];
  for (const wing of wings) {
    const x = Math.sign(wing) * (6 + Math.abs(wing) * 10.5);
    for (const side of [-1, 1]) {
      box([8.6, 17, 0.18], materials.solar, [x, side * 10.4, -21], [0.25, 0, 0], group);
      if (!simple) tube(0.14, 18, materials.gold, [x, side * 10, -21.3], [0.25, 0, 0], group);
    }
  }
  if (simple) {
    tube(0.6, 42, materials.white, [0, 0, -21], [0, 0, HALF_TURN], group);
    return { group, update() {} };
  }

  for (let i = 0; i < 12; i++) {
    const angle = ((i + 0.5) / 12) * Math.PI * 2;
    const place = (distance) => [Math.cos(angle) * distance, Math.sin(angle) * distance];
    box([3.2, 6.4, 5.4], materials.house, [...place(RING + 1.6), 0], [0, 0, angle], big);
    box([0.6, 3.6, 3], materials.gold, [...place(RING + 3.3), 0], [0, 0, angle], big);
    tube(0.12, 12.6, materials.dark, [...place(RING - 2.2), 0], [0, 0, angle], big);
  }
  for (const radius of [RING - 2.35, RING + 0.4]) {
    for (const z of [-2.35, 2.35]) add(new THREE.TorusGeometry(radius, 0.14, 8, 120), radius > RING ? materials.gold : materials.cold, [0, 0, z * (radius > RING ? 1 : 0.35)], undefined, big);
  }
  for (const [z, radius] of [[-4.6, 5.7], [4.2, 5.7], [8, 4.3], [14, 3.1], [-12, 4.5], [-17.6, 4.5]]) {
    add(new THREE.CylinderGeometry(radius, radius, 0.5, 48, 1, true), materials.gold, [0, 0, z], [HALF_TURN, 0, 0], group);
  }

  // The bridge of beams that holds the wings
  const corners = [[0.9, 0.9], [0.9, -0.9], [-0.9, -0.9], [-0.9, 0.9]];
  const beam = (from, to, size = 0.16) => group.add(addBeam({ box: (...args) => box(...args, undefined, group) }, materials.dark, from, to, size));
  for (const [y, z] of corners) beam([-42, y, -21 + z], [42, y, -21 + z], 0.24);
  for (let x = -42; x < 42; x += 3) {
    const up = ((x / 3) % 2 ? 1 : -1) * 0.9;
    for (const side of [-0.9, 0.9]) {
      beam([x, up, -21 + side], [x + 3, -up, -21 + side]);
      beam([x, side, -21 + up], [x + 3, side, -21 - up]);
    }
  }

  // Rooms and tanks at both sides of the core, antennas and cold panels
  for (const side of [-1, 1]) {
    tube(1.9, 9, materials.house, [side * 9.6, 0, ARMS_Z], [0, 0, HALF_TURN], group);
    tube(1.3, 6, materials.white, [0, side * 6.8, 8.3], undefined, group);
    for (const z of [-9.2, -7.8]) add(new THREE.SphereGeometry(1.5, 20, 14), materials.gold, [side * 4.6, side * 1.2, z], undefined, group);
    box([0.12, 9, 4.6], materials.white, [side * 1.4, side * -9, -22.5], [0, side * 0.2, 0], group);
    tube(0.18, 6, materials.dark, [side * 3, side * 7.8, -17], [0, 0, side * -0.3], group);
    add(createDish(3.4), materials.white, [side * 3.9, side * 10.8, -17], [side > 0 ? 0.8 : Math.PI - 0.8, 0, side * -0.3], group);
  }

  // At one side there is a tank, and at the other one the door for the shuttles. Two arms hold their wings from below.
  add(new THREE.SphereGeometry(1.9, 24, 16), materials.gold, [-14.1, 0, ARMS_Z], undefined, group);
  const { x: portX, z: portZ } = SHUTTLE_PORT;
  add(new THREE.SphereGeometry(1.95, 32, 20), materials.white, [portX, 0, ARMS_Z], undefined, group);
  add(new THREE.CylinderGeometry(1.2, 1.7, portZ - ARMS_Z - 0.6, 32), materials.white, [portX, 0, (portZ + ARMS_Z) / 2], [HALF_TURN, 0, 0], group);
  tube(1.2, 0.5, materials.dark, [portX, 0, portZ - 0.35], [HALF_TURN, 0, 0], group);
  add(new THREE.TorusGeometry(1.15, 0.12, 10, 48), materials.gold, [portX, 0, portZ - 0.12], undefined, group);
  add(new THREE.TorusGeometry(0.8, 0.05, 8, 40), materials.cold, [portX, 0, portZ - 0.09], undefined, group);
  for (const side of [-1, 1]) {
    box([0.34, 0.24, 3.7], materials.gold, [portX + side * 1.75, -0.95, portZ + 0.65], undefined, group);
    box([0.7, 0.42, 0.7], materials.dark, [portX + side * 1.75, -0.66, portZ + 2.3], undefined, group);
    box([1.1, 0.3, 0.3], materials.gold, [portX + side * 1.3, -0.95, portZ - 1.05], undefined, group);
  }

  // The door for the ships: a dark hole with lights around, and in the middle the tunnel that touches the nose of the ship
  add(new THREE.RingGeometry(1.05, 2, 40), materials.dark, [0, 0, PORT_Z - 0.5], undefined, group);
  add(new THREE.CylinderGeometry(1.05, 1.05, 1.4, 40, 1, true), materials.white, [0, 0, PORT_Z - 0.35], [HALF_TURN, 0, 0], group);
  add(new THREE.TorusGeometry(1.05, 0.1, 10, 48), materials.gold, [0, 0, PORT_Z + 0.35], undefined, group);
  add(new THREE.CircleGeometry(1.05, 40), materials.dark, [0, 0, PORT_Z - 0.9], undefined, group);
  add(new THREE.TorusGeometry(2.4, 0.16, 10, 60), materials.cold, [0, 0, PORT_Z], undefined, group);
  for (let i = 0; i < 4; i++) {
    const angle = i * HALF_TURN + HALF_TURN / 2;
    box([0.7, 0.5, 1.6], materials.gold, [Math.cos(angle) * 3, Math.sin(angle) * 3, PORT_Z - 0.6], [0, 0, angle], group);
  }

  // Lights that turn on and off slowly, like the ones of an airplane
  const signals = [];
  const addSignal = (material, places, parent = group) => {
    const signal = new THREE.Group();
    signal.userData.moves = true;
    parent.add(signal);
    for (const place of places) add(new THREE.SphereGeometry(0.32, 12, 10), material, place, undefined, signal);
    signals.push(signal);
  };
  addSignal(materials.red, [[-43, 0, -21], [43, 0, -21], [0, 0, -27]]);
  addSignal(materials.green, [[-3.4, 0, PORT_Z - 1.5], [3.4, 0, PORT_Z - 1.5], [0, 3.4, PORT_Z - 1.5], [0, -3.4, PORT_Z - 1.5]]);
  addSignal(materials.cold, [[RING + 5, 0, 0], [-RING - 5, 0, 0], [0, RING + 5, 0], [0, -RING - 5, 0]], big);

  return {
    group,
    update(time) {
      big.rotation.z = time * 0.09;
      small.rotation.z = time * -0.16;
      signals.forEach((signal, i) => (signal.visible = (time * 0.5 + i * 0.33) % 1 < 0.45));
    },
  };
}
