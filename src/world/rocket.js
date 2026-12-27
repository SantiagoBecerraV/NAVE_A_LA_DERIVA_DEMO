import * as THREE from 'three';
import { createHologramMaterial, createSunMaterial } from './sunlight.js';
import { createPlatesTexture } from './textures.js';

// The ship seen from outside. It is 10 units long, one unit wide from the middle to the side, and its nose points to -z.
// The table of the bridge shows it small and made of light, and the last scenes show it big.
const HALF_TURN = Math.PI / 2;
const BOOSTERS = 4; // the small rockets at the sides

// The outline of the body, from the engines to the nose: distance to the middle, and place along the ship
const BODY = [[0.72, -4.6], [0.98, -4.4], [1, -4.3], [1, -2.05], [0.95, -2], [0.95, -1.9], [1, -1.85], [1, 0.95], [0.95, 1], [0.95, 1.1], [1, 1.15]];
const NOSE_START = 1.8;
const NOSE_LENGTH = 3.2;
for (let i = 0; i <= 14; i++) BODY.push([Math.max(0.001, Math.cos((i / 14) * HALF_TURN) ** 0.72), NOSE_START + (i / 14) ** 0.92 * NOSE_LENGTH]);
const BOOSTER = [[0.2, -4.3], [0.34, -4.1], [0.34, -1.2], [0.3, -1.15], [0.34, -1.1], [0.34, -0.7], [0.26, -0.2], [0.12, 0.2], [0.001, 0.36]];
const NOZZLE = [[0.1, 0], [0.13, -0.12], [0.2, -0.3], [0.31, -0.62], [0.35, -0.8]];
const FIN = [[0.9, -1.9], [2.1, -3.9], [2.15, -4.9], [1.85, -4.75], [0.9, -4.35]];

const createLathe = (outline, sides) => new THREE.LatheGeometry(outline.map(([x, y]) => new THREE.Vector2(x, y)), sides);

export function createRocketMaterials() {
  return {
    body: createSunMaterial({ color: 0xe9ecec, map: createPlatesTexture(), repeat: [3, 3] }),
    trim: createSunMaterial({ color: 0xe0621c }),
    dark: createSunMaterial({ color: 0x3a4750 }),
    window: new THREE.MeshBasicMaterial({ color: 0xffdf9e }),
  };
}

export function createRocketHologram(color) {
  const light = createHologramMaterial(color);
  return { body: light, trim: light, dark: light, window: light, light };
}

// Returns the group of the rocket, and "setPush" for the fire of the engines: from 0 (off) to 1.
export function createRocket({ add }, { body, trim, dark, window }, sides = 48) {
  const group = new THREE.Group();
  group.userData.moves = true;
  const model = new THREE.Group();
  model.rotation.x = -HALF_TURN; // it is easier to build it looking up
  group.add(model);
  // A part around the body, at an angle and a distance to the middle
  const around = (geometry, material, angle, distance, y, rotation = [0, 0, 0]) => {
    const side = new THREE.Group();
    side.rotation.y = angle;
    model.add(side);
    return add(geometry, material, [distance, y, 0], rotation, side);
  };

  add(createLathe(BODY, sides), body, [0, 0, 0], undefined, model);
  for (const [y, height] of [[-3.95, 0.22], [1.5, 0.3], [3.2, 0.06]]) {
    const radius = y > NOSE_START ? 0.905 : 1.012;
    add(new THREE.CylinderGeometry(radius, radius, height, sides, 1, true), trim, [0, y, 0], undefined, model);
  }
  add(new THREE.CylinderGeometry(0.02, 0.03, 0.9, 8), trim, [0, 5.35, 0], undefined, model); // antenna of the nose

  // The windows of the bridge, near the nose, and two lines of round ones
  for (let i = -3; i <= 3; i++) around(new THREE.BoxGeometry(0.05, 0.5, 0.17), window, HALF_TURN + i * 0.27, 0.86, 3.05 - Math.abs(i) * 0.1, [0, 0, 0.27]);
  for (const y of [0.2, -0.75]) {
    for (let i = 0; i < 16; i++) around(new THREE.CylinderGeometry(0.06, 0.06, 0.05, 12), window, (i / 16) * Math.PI * 2, 0.995, y, [0, 0, HALF_TURN]);
  }
  for (let i = 0; i < 8; i++) around(new THREE.BoxGeometry(0.08, 2, 0.1), dark, (i / 8) * Math.PI * 2 + 0.2, 1, -3); // pipes of fuel

  for (let i = 0; i < BOOSTERS; i++) {
    const angle = ((i + 0.5) / BOOSTERS) * Math.PI * 2;
    around(createLathe(BOOSTER, sides / 2), body, angle, 1.32, 0);
    around(new THREE.CylinderGeometry(0.348, 0.348, 0.16, sides / 2, 1, true), trim, angle, 1.32, -3.4);
    for (const y of [-1.6, -3.6]) around(new THREE.BoxGeometry(0.4, 0.1, 0.2), dark, angle, 1.02, y);
    around(createLathe(NOZZLE, 20), dark, angle, 1.32, -4.2);
    const fin = new THREE.ExtrudeGeometry(new THREE.Shape(FIN.map(([x, y]) => new THREE.Vector2(x, y))), { depth: 0.09, bevelEnabled: false });
    around(fin.translate(0, 0, -0.045), trim, (i / BOOSTERS) * Math.PI * 2, 0, 0);
  }
  const engines = [[0, 0], ...Array.from({ length: 6 }, (_, i) => [Math.cos((i * Math.PI) / 3) * 0.58, Math.sin((i * Math.PI) / 3) * 0.58])];
  for (const [x, z] of engines) add(createLathe(NOZZLE, 20), dark, [x, -4.45, z], undefined, model);

  // The fire: long cones that disappear at the end
  const fire = new THREE.Group();
  fire.userData.moves = true;
  fire.position.y = -5;
  model.add(fire);
  const flame = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `
      varying vec2 vUv;
      void main() {
        float strength = vUv.y * vUv.y;
        gl_FragColor = vec4(mix(vec3(0.1, 0.35, 1.0), vec3(0.85, 0.95, 1.0), strength) * strength, 1.0);
      }`,
  });
  for (const [x, z] of engines) add(new THREE.CylinderGeometry(0.3, 0.05, 4.2, 16, 1, true), flame, [x, -2.3, z], undefined, fire);
  function setPush(value) {
    fire.scale.set(0.6 + value * 0.4, Math.max(0.001, value), 0.6 + value * 0.4);
  }
  setPush(0);
  return { group, setPush };
}
