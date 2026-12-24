// The objects of the wake-up room. Each one has a reason to be on the ship.
import * as THREE from 'three';
import { COLORS } from './builder.js';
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

export function addLockers({ box, label, block, materials }, x, z) {
  for (let i = 0; i < 3; i++) {
    const lockerZ = z + (i - 1) * 0.72;
    box([0.55, 2, 0.7], materials.petrol, [x, 1.05, lockerZ]);
    box([0.03, 1.86, 0.6], i === 1 ? materials.orange : materials.enamel, [x - 0.28, 1.05, lockerZ]);
    for (let slot = 0; slot < 4; slot++) box([0.02, 0.025, 0.34], materials.dark, [x - 0.295, 1.68 + slot * 0.07, lockerZ]);
    box([0.05, 0.22, 0.04], materials.steel, [x - 0.31, 1.05, lockerZ + 0.2]);
    label(`0${i + 5}`, [0.22, 0.13], [x - 0.297, 1.45, lockerZ], [0, -HALF_TURN, 0]);
  }
  box([0.55, 0.08, 2.2], materials.dark, [x, 0.04, z]);
  block(x, z, 0.6, 2.2);
}

export function addOxygenTanks({ add, box, pipe, label, block, materials }, x, z) {
  box([0.6, 0.12, 1.9], materials.dark, [x, 0.06, z]);
  for (let i = 0; i < 3; i++) {
    const tankZ = z + (i - 1) * 0.58;
    pipe(0.23, 1.3, materials.enamel, [x, 0.8, tankZ]);
    add(new THREE.SphereGeometry(0.23, 20, 12), materials.enamel, [x, 1.45, tankZ]);
    pipe(0.235, 0.16, materials.cloth, [x, 1.2, tankZ]);
    pipe(0.05, 0.2, materials.steel, [x, 1.72, tankZ]);
    add(new THREE.TorusGeometry(0.08, 0.018, 8, 20), materials.orange, [x, 1.83, tankZ], [HALF_TURN, 0, 0]);
  }
  for (const y of [0.55, 1.02]) box([0.04, 0.06, 1.8], materials.orange, [x + 0.25, y, z]);
  pipe(0.03, 1.9, materials.steel, [x - 0.2, 1.72, z], [HALF_TURN, 0, 0]);
  label('Oxígeno', [0.9, 0.2], [x - 0.03, 2.12, z], [0, HALF_TURN, 0], { background: '#7cc6e8' });
  box([0.03, 0.28, 1], materials.dark, [x - 0.06, 2.12, z]);
  block(x, z, 0.65, 1.9);
}

function addCrate({ box, label, materials }, [x, y, z], size, material, text, turn = 0) {
  const crate = new THREE.Group();
  crate.position.set(x, y + size / 2, z);
  crate.rotation.y = turn;
  box([size, size, size], material, [0, 0, 0], undefined, crate);
  const edge = size / 2;
  for (const sideX of [-1, 1]) {
    for (const sideZ of [-1, 1]) box([0.09, size + 0.03, 0.09], materials.dark, [sideX * edge, 0, sideZ * edge], undefined, crate);
  }
  for (const sideY of [-1, 1]) box([size + 0.05, 0.07, size + 0.05], materials.dark, [0, sideY * (edge - 0.02), 0], undefined, crate);
  // Latches and name on the two sides that the player can see
  for (const [rotation, offsetX, offsetZ] of [[0, 0, 1], [-HALF_TURN, -1, 0]]) {
    label(text, [size * 0.7, size * 0.17], [offsetX * (edge + 0.006), -0.04, offsetZ * (edge + 0.006)], [0, rotation, 0], undefined, crate);
    box([0.14, 0.1, 0.14], materials.steel, [offsetX * (edge - 0.03), size * 0.32, offsetZ * (edge - 0.03)], undefined, crate);
  }
  return crate;
}

export function addSupplies(scene, builder, x, z) {
  const { box, block, materials } = builder;
  box([1.15, 0.1, 1.9], materials.dark, [x, 0.05, z]);
  scene.add(
    addCrate(builder, [x + 0.05, 0.1, z - 0.48], 0.82, materials.cloth, 'Comida'),
    addCrate(builder, [x + 0.05, 0.1, z + 0.45], 0.82, materials.petrol, 'Repuestos'),
    addCrate(builder, [x + 0.1, 0.92, z - 0.35], 0.6, materials.orange, 'Botiquín', 0.16),
  );
  block(x, z, 1.15, 1.9);
}

// Electric cabinet with small lights and the cables that feed the terminals.
export function addPowerCabinet({ box, pipe, lamp, label, block, materials }, x, z) {
  box([0.4, 1.7, 1.2], materials.petrol, [x, 1.15, z]);
  box([0.04, 1.5, 1.04], materials.enamel, [x + 0.2, 1.15, z]);
  box([0.03, 0.42, 0.8], materials.dark, [x + 0.225, 1.55, z]);
  const colors = [COLORS.amber, COLORS.green, COLORS.amber, COLORS.red, COLORS.blue];
  for (let i = 0; i < 15; i++) {
    lamp(new THREE.BoxGeometry(0.02, 0.05, 0.08), colors[(i * 7) % 5], [x + 0.245, 1.42 + Math.floor(i / 5) * 0.13, z - 0.28 + (i % 5) * 0.14]);
  }
  for (let i = 0; i < 3; i++) box([0.06, 0.2, 0.06], materials.orange, [x + 0.25, 1, z - 0.25 + i * 0.25], [0, 0, -0.4]);
  label('Energía', [0.6, 0.14], [x + 0.226, 0.66, z], [0, HALF_TURN, 0], { background: '#f4c542' });
  for (let i = 0; i < 3; i++) pipe(0.035, 1.3, materials.dark, [x, 2.6, z - 0.2 + i * 0.2]);
  block(x, z, 0.45, 1.2);
}

// Bench under a window: a padded seat with storage below.
export function addBench({ box, block, materials }, x, z) {
  box([0.5, 0.36, 2.3], materials.petrol, [x, 0.2, z]);
  for (let i = 0; i < 3; i++) box([0.54, 0.1, 0.72], materials.cloth, [x, 0.43, z + (i - 1) * 0.76]);
  for (let i = 0; i < 3; i++) box([0.52, 0.04, 0.24], materials.steel, [x, 0.22, z + (i - 1) * 0.76]);
  block(x, z, 0.55, 2.3);
}

export function addExtinguisher({ box, pipe, materials }, x, y, z) {
  box([0.34, 0.7, 0.05], materials.enamel, [x, y, z - 0.11]);
  pipe(0.09, 0.42, materials.orange, [x, y - 0.04, z]);
  pipe(0.03, 0.1, materials.dark, [x, y + 0.22, z]);
  box([0.16, 0.03, 0.05], materials.dark, [x, y + 0.28, z]);
}
