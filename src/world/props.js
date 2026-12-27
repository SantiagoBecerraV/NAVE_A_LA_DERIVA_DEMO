// The objects of the wake-up room. Each one has a reason to be on the ship.
import * as THREE from 'three';
import { COLORS } from './builder.js';
import { addCable, addGauge, addHandle, addScrew, addValve, createStand } from './parts.js';
import { createDangerTexture, createExtinguisherTexture, createTankTexture, createWiringTexture } from './propTextures.js';
import { createCapsuleInsideTexture, createCapsuleOutsideTexture, createFrostTexture } from './textures.js';

const HALF_TURN = Math.PI / 2;

// The capsule where the player was sleeping. Returns the function that opens it: 0 is closed and 1 is open.
export function addCapsule(scene, { add, box, pipe, lamp, label, panel, block, materials }, x, z) {
  box([1.7, 0.2, 1], materials.dark, [x, 0.1, z]);
  panel([1.6, 0.12], materials.hazard, [x, 0.1, z - 0.502], [0, Math.PI, 0]);
  box([1.5, 2.3, 0.4], materials.petrol, [x, 1.3, z + 0.25]);
  for (const side of [-1, 1]) {
    pipe(0.16, 2.3, materials.enamel, [x + side * 0.68, 1.3, z]);
    lamp(new THREE.BoxGeometry(0.03, 1.7, 0.03), COLORS.blue, [x + side * 0.51, 1.3, z - 0.02]);
  }
  box([1.5, 0.3, 0.75], materials.enamel, [x, 2.5, z + 0.05]);
  // Padding, with the shape of the body
  box([0.86, 0.5, 0.12], materials.cloth, [x, 0.6, z]);
  box([0.86, 0.75, 0.12], materials.cloth, [x, 1.27, z]);
  box([0.5, 0.36, 0.14], materials.cloth, [x, 1.9, z]);
  label('Cápsula 07', [0.8, 0.16], [x, 2.5, z - 0.335], [0, Math.PI, 0]);
  block(x, z, 1.7, 1);

  // Curved door. It turns around the capsule and hides in its back.
  const door = new THREE.Group();
  door.userData.moves = true;
  door.position.set(x, 1.27, z - 0.1);
  scene.add(door);
  const angle = Math.PI * 0.44;
  const curve = (radius) => new THREE.CylinderGeometry(radius, radius, 2.15, 40, 1, true, Math.PI - angle, angle * 2);
  const outside = new THREE.MeshStandardMaterial({ map: createCapsuleOutsideTexture(), alphaTest: 0.5, roughness: 0.5 });
  const inside = new THREE.MeshBasicMaterial({ map: createCapsuleInsideTexture(), alphaTest: 0.5, side: THREE.BackSide });
  const ice = new THREE.MeshBasicMaterial({ map: createFrostTexture(), transparent: true, side: THREE.DoubleSide, depthWrite: false });
  // The room keeps the shadows of the first frame, so a door that moves must not make one.
  for (const material of [outside, inside]) add(curve(0.66), material, [0, 0, 0], undefined, door).castShadow = false;
  add(curve(0.67), ice, [0, 0, 0], undefined, door);

  function setOpen(progress) {
    door.rotation.y = progress * Math.PI;
    door.visible = progress < 1;
    ice.opacity = 1 - progress;
  }
  setOpen(1);
  return setOpen;
}

// Three lockers of the crew. The one in the middle stayed open, with a suit and a helmet inside.
export function addLockers(builder, group, place) {
  const { add, box, pipe, label, block, materials } = builder;
  const [wide, height, depth] = [0.7, 2.02, 0.5];
  const row = createStand(group, place);
  block(place.x, place.z, depth + 0.1, wide * 3);
  const front = depth / 2;
  box([wide * 3, 0.1, depth - 0.06], materials.dark, [0, 0.05, -0.02], undefined, row);
  box([wide * 3, 0.03, depth], materials.shell, [0, height, 0], undefined, row);
  box([wide * 3, height - 0.1, 0.02], materials.petrol, [0, height / 2 + 0.05, -front + 0.01], undefined, row);
  for (let i = 0; i < 4; i++) box([0.024, height - 0.1, depth], materials.shell, [(i - 1.5) * wide, height / 2 + 0.05, 0], undefined, row);

  ['05  RÍOS', '06  MORA', '07  VEGA'].forEach((name, i) => {
    const isOpen = i === 1;
    const x = (i - 1) * wide;
    // The door turns around its hinges, at its left side.
    const door = new THREE.Group();
    door.position.set(x - wide / 2 + 0.014, height / 2 + 0.05, front);
    door.rotation.y = isOpen ? -1.95 : 0;
    row.add(door);
    const middle = wide / 2 - 0.014;
    box([wide - 0.03, height - 0.13, 0.024], materials.enamel, [middle, 0, 0.012], undefined, door);
    box([wide - 0.13, 1.02, 0.008], materials.shell, [middle, 0.02, 0.027], undefined, door);
    for (const y of [-0.73, 0.73]) {
      box([0.4, 0.2, 0.004], materials.rubber, [middle, y, 0.025], undefined, door);
      for (let line = 0; line < 6; line++) box([0.4, 0.022, 0.006], materials.enamel, [middle, y - 0.08 + line * 0.033, 0.031], [0.6, 0, 0], door);
    }
    for (const y of [-0.75, 0, 0.75]) pipe(0.011, 0.11, materials.steel, [0, y, 0.02], undefined, door);
    box([0.09, 0.17, 0.008], materials.dark, [wide - 0.12, -0.02, 0.033], undefined, door);
    box([0.022, 0.11, 0.022], materials.steel, [wide - 0.12, 0, 0.05], undefined, door);
    pipe(0.012, 0.012, materials.brass, [wide - 0.12, -0.078, 0.038], [HALF_TURN, 0, 0], door);
    label(name, [0.32, 0.062], [middle, 0.42, 0.0318], undefined, { background: '#1c2527', color: '#f3ead6' }, door);
    box([0.32, 0.012, 0.004], i === 1 ? materials.orange : materials.cloth, [middle, 0.375, 0.032], undefined, door);
  });

  // Inside the open one
  const white = materials.enamel;
  const orange = materials.fabric.clone();
  orange.color.set(0xb9561f);
  box([wide - 0.03, 0.018, depth - 0.04], materials.shell, [0, 1.62, 0], undefined, row);
  add(new THREE.SphereGeometry(0.15, 32, 24), white, [0, 1.78, 0.02], undefined, row);
  add(new THREE.SphereGeometry(0.153, 32, 16, 0.55, 2.05, 0.95, 0.95), new THREE.MeshStandardMaterial({ color: 0x3a2412, roughness: 0.08, metalness: 0.8 }), [0, 1.78, 0.02], undefined, row);
  add(new THREE.TorusGeometry(0.115, 0.016, 10, 32).rotateX(HALF_TURN), materials.steel, [0, 1.645, 0.02], undefined, row);
  for (const side of [-1, 1]) pipe(0.03, 0.03, materials.orange, [side * 0.15, 1.77, 0.02], [0, 0, HALF_TURN], row);
  // The suit on its hanger
  pipe(0.01, wide - 0.03, materials.steel, [0, 1.56, 0], [0, 0, HALF_TURN], row);
  addCable(builder, materials.steel, [[-0.19, 1.42, 0], [0, 1.49, 0], [0.19, 1.42, 0]], 0.006, row);
  pipe(0.004, 0.08, materials.steel, [0, 1.525, 0], undefined, row);
  const soft = (radius, length, position, rotation, flat = 0.6) => add(new THREE.CapsuleGeometry(radius, length, 6, 18).scale(1, 1, flat), orange, position, rotation, row);
  soft(0.155, 0.3, [0, 1.2, 0], undefined, 0.5);
  for (const side of [-1, 1]) {
    soft(0.058, 0.46, [side * 0.215, 1.11, 0.01], [0.05, 0, side * 0.12]);
    soft(0.082, 0.58, [side * 0.08, 0.68, 0], [0, 0, side * 0.02]);
    pipe(0.046, 0.03, materials.dark, [side * 0.247, 0.86, 0.022], [0, 0, side * 0.12], row);
    // Boots
    box([0.1, 0.055, 0.25], materials.rubber, [side * 0.1, 0.13, 0.02], undefined, row);
    box([0.09, 0.07, 0.22], materials.dark, [side * 0.1, 0.18, 0.02], undefined, row);
    pipe(0.05, 0.17, materials.dark, [side * 0.1, 0.27, -0.04], undefined, row);
  }
  add(new THREE.TorusGeometry(0.075, 0.02, 10, 28).rotateX(HALF_TURN), materials.steel, [0, 1.42, 0.01], undefined, row);
  box([0.27, 0.035, 0.12], materials.dark, [0, 0.99, 0.02], undefined, row);
  box([0.05, 0.045, 0.012], materials.steel, [0, 0.99, 0.086], undefined, row);
  box([0.008, 0.36, 0.006], materials.steel, [0, 1.2, 0.079], undefined, row); // zip
  label('MORA', [0.09, 0.028], [0.08, 1.28, 0.079], undefined, { background: '#1c2527', color: '#f3ead6' }, row);
}

// The tanks that fill the room with air. One tube joins them.
export function addOxygenTanks(builder, group, place) {
  const { add, box, pipe, label, block, materials } = builder;
  const rack = createStand(group, place);
  block(place.x, place.z, 1.36, 0.5);
  const body = new THREE.MeshStandardMaterial({ map: createTankTexture(), roughness: 0.38, metalness: 0.25 });
  box([1.36, 0.06, 0.48], materials.dark, [0, 0.03, 0], undefined, rack);
  for (const z of [-0.235, 0.235]) box([1.36, 0.1, 0.012], materials.orange, [0, 0.08, z], undefined, rack);
  for (const x of [-0.66, 0.66]) box([0.04, 1.62, 0.04], materials.steel, [x, 0.84, -0.2], undefined, rack);

  for (let i = 0; i < 3; i++) {
    const x = (i - 1) * 0.43;
    pipe(0.175, 1.12, body, [x, 0.66, 0], [0, Math.PI / 2 + (i - 1) * 0.35, 0], rack);
    add(new THREE.SphereGeometry(0.175, 32, 12, 0, Math.PI * 2, 0, HALF_TURN).scale(1, 0.8, 1), materials.enamel, [x, 1.22, 0], undefined, rack);
    pipe(0.178, 0.05, materials.rubber, [x, 0.125, 0], undefined, rack);
    // Neck, tap and instrument
    pipe(0.045, 0.07, materials.steel, [x, 1.38, 0], undefined, rack);
    box([0.07, 0.09, 0.07], materials.brass, [x, 1.45, 0], undefined, rack);
    pipe(0.012, 0.06, materials.steel, [x, 1.52, 0], undefined, rack);
    add(new THREE.TorusGeometry(0.045, 0.01, 10, 28).rotateX(HALF_TURN), materials.orange, [x, 1.55, 0], undefined, rack);
    for (const turn of [0, 1.047, 2.094]) box([0.085, 0.008, 0.01], materials.orange, [x, 1.55, 0], [0, turn, 0], rack);
    pipe(0.012, 0.05, materials.steel, [x, 1.45, 0.055], [HALF_TURN, 0, 0], rack);
    addGauge(builder, i * 7, [x, 1.45, 0.07], 0.04, rack);
    addCable(builder, materials.rubber, [[x + 0.035, 1.45, 0], [x + 0.13, 1.46, -0.02], [x + 0.14, 1.6, -0.12], [x + 0.06, 1.68, -0.19]], 0.011, rack);
    pipe(0.02, 0.05, materials.brass, [x + 0.06, 1.7, -0.19], undefined, rack);
  }
  for (const y of [0.4, 1.02]) {
    // The belts that hold them, with their buckles
    box([1.34, 0.045, 0.008], materials.rubber, [0, y, 0.182], undefined, rack);
    for (const x of [-0.67, 0.67]) box([0.008, 0.045, 0.38], materials.rubber, [x, y, -0.01], undefined, rack);
    for (const x of [-0.215, 0.215]) box([0.07, 0.07, 0.02], materials.steel, [x, y, 0.188], undefined, rack);
  }
  // The tube goes up, and into the wall.
  pipe(0.024, 1.36, materials.steel, [0, 1.74, -0.19], [0, 0, HALF_TURN], rack);
  for (const x of [-0.6, -0.2, 0.2, 0.6]) box([0.03, 0.075, 0.06], materials.dark, [x, 1.74, -0.21], undefined, rack);
  pipe(0.024, 1.2, materials.steel, [0.68, 2.33, -0.19], undefined, rack);
  add(new THREE.SphereGeometry(0.034, 16, 12), materials.steel, [0.68, 1.74, -0.19], undefined, rack);
  addValve(builder, materials.orange, [0.45, 1.74, -0.17], 0.05, rack);
  label('Oxígeno', [0.6, 0.11], [0, 1.95, -0.23], undefined, { background: '#2d6d8c', color: '#f4f6f2' }, rack);
}

// The electric cabinet, open: thick copper bars bring the power, and each switch cuts one part of the ship.
export function addPowerCabinet(builder, group, place) {
  const { add, box, pipe, label, block, materials } = builder;
  const cabinet = createStand(group, place);
  const [width, height, depth] = [1.24, 1.92, 0.4];
  block(place.x + 0.2, place.z, 0.9, 2); // with its open doors
  const [back, front] = [-depth / 2, depth / 2];
  const middle = 0.12 + height / 2;
  box([width - 0.06, 0.12, depth - 0.06], materials.dark, [0, 0.06, 0], undefined, cabinet);
  box([width, height, 0.02], materials.enamel, [0, middle, back + 0.01], undefined, cabinet);
  for (const side of [-1, 1]) box([0.024, height, depth], materials.shell, [side * (width / 2 - 0.012), middle, 0], undefined, cabinet);
  for (const y of [0.132, 0.12 + height]) box([width, 0.024, depth], materials.shell, [0, y, 0], undefined, cabinet);

  // Copper bars on their red insulators
  const red = new THREE.MeshStandardMaterial({ color: 0x8f241a, roughness: 0.4 });
  const copper = new THREE.MeshStandardMaterial({ color: 0xb8703f, roughness: 0.3, metalness: 0.9 });
  for (let i = 0; i < 3; i++) {
    const y = 1.93 - i * 0.075;
    box([1.06, 0.034, 0.012], copper, [0, y, back + 0.09], undefined, cabinet);
    for (const x of [-0.44, 0, 0.44]) {
      pipe(0.02, 0.066, red, [x, y, back + 0.05], [HALF_TURN, 0, 0], cabinet);
      pipe(0.011, 0.012, materials.steel, [x, y, back + 0.1], [HALF_TURN, 0, 0], cabinet);
    }
  }
  // Two rows of switches. Under each one, its light, its name and its cable.
  const colors = [0xa33425, 0x2b5f8c, 0x2a2f32, 0x4a7a3a].map((color) => new THREE.MeshStandardMaterial({ color, roughness: 0.6 }));
  const [on, off] = [new THREE.MeshBasicMaterial({ color: COLORS.green }), new THREE.MeshBasicMaterial({ color: COLORS.red })];
  [1.52, 1.1].forEach((y, row) => {
    box([1.1, 0.035, 0.014], materials.steel, [0, y, back + 0.03], undefined, cabinet);
    for (let i = 0; i < 12; i++) {
      const x = (i - 5.5) * 0.089;
      const isOff = (i * 5 + row * 3) % 7 === 0;
      box([0.08, 0.17, 0.08], materials.dark, [x, y, back + 0.075], undefined, cabinet);
      box([0.08, 0.075, 0.03], materials.dark, [x, y, back + 0.125], undefined, cabinet);
      box([0.028, 0.045, 0.03], isOff ? materials.orange : materials.enamel, [x, y + (isOff ? -0.014 : 0.014), back + 0.148], [isOff ? 0.5 : -0.5, 0, 0], cabinet);
      for (const side of [-1, 1]) pipe(0.009, 0.004, materials.brass, [x, y + side * 0.062, back + 0.116], [HALF_TURN, 0, 0], cabinet);
      box([0.014, 0.008, 0.004], isOff ? off : on, [x, y - 0.03, back + 0.141], undefined, cabinet);
      addCable(builder, colors[i % 4], [[x, y - 0.08, back + 0.09], [x, y - 0.12, back + 0.12], [x + ((i % 3) - 1) * 0.02, y - 0.17, back + 0.07]], 0.007, cabinet);
      if (row === 0) addCable(builder, colors[i % 3], [[x, y + 0.08, back + 0.09], [x, y + 0.13, back + 0.13], [x, 1.78 + (i % 3) * 0.075, back + 0.1]], 0.007, cabinet);
    }
    label(row ? 'PUERTAS          AIRE          BOMBAS          CÁPSULAS' : 'LUCES          PASILLO          REACTOR          TALLER', [1.06, 0.032], [0, y + 0.105, back + 0.0215], undefined, { background: '#f4c542' }, cabinet);
    // The gray channel that hides the cables
    box([1.12, 0.07, 0.07], materials.shell, [0, y - 0.2, back + 0.055], undefined, cabinet);
    for (let i = 0; i < 40; i++) box([0.008, 0.05, 0.004], materials.dark, [(i - 19.5) * 0.028, y - 0.205, back + 0.091], undefined, cabinet);
  });
  // Down: the main switch, two big relays and a transformer
  box([0.26, 0.3, 0.09], materials.rail, [-0.4, 0.6, back + 0.06], undefined, cabinet);
  pipe(0.075, 0.03, materials.dark, [-0.4, 0.61, back + 0.115], [HALF_TURN, 0, 0], cabinet);
  box([0.045, 0.16, 0.05], red, [-0.4, 0.61, back + 0.145], [0, 0, -0.7], cabinet);
  label('GENERAL', [0.17, 0.034], [-0.4, 0.485, back + 0.1055], undefined, { background: '#1c2527', color: '#f3ead6' }, cabinet);
  for (const x of [-0.12, 0.05]) {
    box([0.14, 0.24, 0.13], materials.dark, [x, 0.62, back + 0.08], undefined, cabinet);
    box([0.1, 0.09, 0.03], materials.enamel, [x, 0.62, back + 0.15], undefined, cabinet);
    for (const part of [-0.04, 0, 0.04]) for (const y of [0.52, 0.72]) pipe(0.012, 0.006, materials.brass, [x + part, y, back + 0.147], [HALF_TURN, 0, 0], cabinet);
  }
  box([0.3, 0.05, 0.2], materials.steel, [0.38, 0.52, back + 0.14], undefined, cabinet);
  box([0.3, 0.05, 0.2], materials.steel, [0.38, 0.74, back + 0.14], undefined, cabinet);
  for (const x of [0.28, 0.38, 0.48]) {
    pipe(0.045, 0.17, copper, [x, 0.63, back + 0.14], undefined, cabinet);
    for (let i = 0; i < 7; i++) add(new THREE.TorusGeometry(0.045, 0.006, 6, 20).rotateX(HALF_TURN), copper, [x, 0.56 + i * 0.023, back + 0.14], undefined, cabinet);
  }
  [[-0.3, 0], [-0.08, 1], [0.02, 2], [0.3, 0], [0.42, 1]].forEach(([x, color], i) =>
    addCable(builder, colors[color], [[x, 0.86, back + 0.07], [x + 0.03, 0.8, back + 0.12], [x, 0.74, back + 0.1]].map(([cx, cy, cz]) => [cx + i * 0.004, cy, cz]), 0.012, cabinet));
  for (let i = 0; i < 5; i++) addCable(builder, colors[i % 4], [[-0.38 + i * 0.05, 0.46, back + 0.08], [-0.3 + i * 0.06, 0.32, back + 0.13], [-0.16 + i * 0.08, 0.15, back + 0.1]], 0.014, cabinet);

  // The two doors, open
  const paper = new THREE.MeshStandardMaterial({ map: createWiringTexture(), roughness: 0.9 });
  const danger = new THREE.MeshStandardMaterial({ map: createDangerTexture(), roughness: 0.5 });
  for (const side of [-1, 1]) {
    const door = new THREE.Group();
    door.position.set((side * width) / 2, middle, front);
    door.rotation.y = side * 2.05;
    cabinet.add(door);
    const x = (-side * width) / 4;
    box([width / 2 - 0.01, height - 0.02, 0.024], materials.shell, [x, 0, 0], undefined, door);
    box([width / 2 - 0.09, height - 0.1, 0.012], materials.enamel, [x, 0, -0.016], undefined, door); // the inside
    for (const y of [-0.72, 0, 0.72]) pipe(0.014, 0.12, materials.steel, [0, y, 0.006], undefined, door);
    box([0.03, 0.2, 0.03], materials.dark, [-side * (width / 2 - 0.06), 0, 0.02], undefined, door);
    add(new THREE.PlaneGeometry(0.4, 0.2), danger, [x, 0.5, 0.0135], undefined, door);
    if (side < 0) {
      add(new THREE.PlaneGeometry(0.33, 0.44), paper, [x, 0.36, -0.0235], [0, Math.PI, 0], door);
      for (const [cornerX, cornerY] of [[-0.14, 0.56], [0.14, 0.56]]) box([0.05, 0.02, 0.002], materials.rail, [x + cornerX, cornerY, -0.0245], undefined, door);
    } else {
      add(new THREE.PlaneGeometry(0.36, 0.18), danger, [x, 0.5, -0.0235], [0, Math.PI, 0], door);
      box([0.36, 0.26, 0.04], materials.petrol, [x, -0.2, -0.04], undefined, door);
      box([0.28, 0.24, 0.016], materials.enamel, [x, -0.12, -0.036], [0, 0, 0.05], door);
    }
  }
  // The header, and the tubes with the cables for the whole ship
  box([width, 0.13, 0.02], materials.petrol, [0, 0.12 + height + 0.075, front - 0.05], undefined, cabinet);
  label('Cuadro eléctrico', [0.62, 0.085], [0, 0.12 + height + 0.075, front - 0.039], undefined, { background: '#f4c542' }, cabinet);
  for (let i = 0; i < 5; i++) {
    pipe(0.026, 0.7, materials.steel, [(i - 2) * 0.13, 2.38, back + 0.08], undefined, cabinet);
    pipe(0.036, 0.04, materials.dark, [(i - 2) * 0.13, 2.06, back + 0.08], undefined, cabinet);
  }
}

// A seat under a window: a thin mat with belts, and three doors under it
export function addBench(builder, group, place) {
  const { box, pipe, cover, label, block, materials } = builder;
  const bench = createStand(group, place);
  block(place.x, place.z, 0.5, 2.3);
  box([2.2, 0.08, 0.36], materials.dark, [0, 0.04, -0.04], undefined, bench);
  box([2.3, 0.34, 0.44], materials.petrol, [0, 0.25, -0.02], undefined, bench);
  box([2.34, 0.03, 0.5], materials.shell, [0, 0.435, 0], undefined, bench);
  cover([2.26, 0.035, 0.45], materials.fabric, [0, 0.466, 0], undefined, bench, 0.014);
  pipe(0.012, 2.3, materials.steel, [0, 0.436, 0.25], [0, 0, HALF_TURN], bench);
  ['Mantas', 'Linternas', 'Mascarillas'].forEach((name, i) => {
    const x = (i - 1) * 0.75;
    cover([0.71, 0.27, 0.02], materials.shell, [x, 0.25, 0.205], undefined, bench);
    for (const side of [-1, 1]) {
      pipe(0.009, 0.07, materials.steel, [x + side * 0.22, 0.118, 0.214], [0, 0, HALF_TURN], bench);
      addScrew(builder, [x + side * 0.32, 0.35, 0.217], bench, 0.007);
    }
    addHandle(builder, materials.steel, [x, 0.33, 0.214], 0.14, bench, 0.028);
    label(name, [0.2, 0.04], [x, 0.24, 0.2155], undefined, undefined, bench);
    // The belt: two halves and the buckle
    for (const side of [-1, 1]) box([0.045, 0.006, 0.2], materials.rubber, [x + side * 0.06, 0.488, side * 0.11], [0, side * 0.5, 0], bench);
    box([0.07, 0.018, 0.055], materials.steel, [x, 0.494, 0], [0, 0.5, 0], bench);
    box([0.028, 0.008, 0.03], materials.orange, [x, 0.505, 0], [0, 0.5, 0], bench);
  });
}

export function addExtinguisher(builder, group, { x, y, z }) {
  const { add, box, pipe, label, materials } = builder;
  const stand = createStand(group, { x, z });
  stand.position.y = y;
  const red = new THREE.MeshStandardMaterial({ color: 0xb3201a, roughness: 0.3, metalness: 0.15 });
  const printed = new THREE.MeshStandardMaterial({ map: createExtinguisherTexture(), roughness: 0.3, metalness: 0.15 });
  box([0.3, 0.86, 0.012], materials.enamel, [0, 0.02, 0.006], undefined, stand);
  const middle = 0.12;
  pipe(0.085, 0.42, printed, [0, -0.06, middle], [0, Math.PI / 2, 0], stand);
  add(new THREE.SphereGeometry(0.085, 28, 12, 0, Math.PI * 2, 0, HALF_TURN).scale(1, 0.75, 1), red, [0, 0.15, middle], undefined, stand);
  pipe(0.088, 0.03, materials.rubber, [0, -0.265, middle], undefined, stand);
  pipe(0.022, 0.06, materials.brass, [0, 0.235, middle], undefined, stand);
  box([0.04, 0.045, 0.05], materials.steel, [0, 0.27, middle], undefined, stand);
  // The two levers, the ring of the lock and the instrument
  box([0.022, 0.012, 0.15], materials.dark, [0, 0.29, middle + 0.06], [0.12, 0, 0], stand);
  box([0.022, 0.012, 0.16], red, [0, 0.325, middle + 0.06], [-0.18, 0, 0], stand);
  add(new THREE.TorusGeometry(0.016, 0.003, 8, 20), materials.rail, [0.034, 0.3, middle + 0.01], [0, HALF_TURN, 0], stand);
  addGauge(builder, 21, [0, 0.262, middle + 0.026], 0.016, stand);
  // The hose, with its black cone
  addCable(builder, materials.rubber, [[-0.02, 0.27, middle], [-0.1, 0.26, middle], [-0.125, 0.12, middle + 0.01], [-0.118, -0.04, middle + 0.02]], 0.011, stand);
  add(new THREE.CylinderGeometry(0.013, 0.034, 0.15, 20), materials.rubber, [-0.118, -0.11, middle + 0.02], undefined, stand);
  // What holds it
  for (const beltY of [-0.18, 0.08]) {
    add(new THREE.TorusGeometry(0.089, 0.006, 8, 36).rotateX(HALF_TURN), materials.steel, [0, beltY, middle], undefined, stand);
    box([0.05, 0.03, 0.06], materials.steel, [0, beltY, 0.03], undefined, stand);
  }
  label('Extintor', [0.3, 0.07], [0, 0.52, 0.004], undefined, { background: '#b3201a', color: '#f4f6f2' }, stand);
}
