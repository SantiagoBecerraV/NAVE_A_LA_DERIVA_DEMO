import * as THREE from 'three';
import { createBoosterTexture, createNozzleTexture, createPaneTexture, createRocketTexture } from './rocketSkin.js';
import { createHologramMaterial, createSunMaterial } from './sunlight.js';

// The ship seen from outside. It is 10 units long and its nose points to -z.
// The table of the bridge shows it small and made of light, and the last scenes show it big.
const HALF_TURN = Math.PI / 2;
const RADIUS = 0.8; // of the body
const BACK = -4.62; // the ends of the body along the ship
const FRONT = 4.86;
const NOSE_START = 1.7;

// A real nose is a piece of a very big circle, so it starts exactly in the direction of the body.
// Returns places [distance to the middle, place along the ship] until the nose is as narrow as "tip".
function createNose(radius, start, length, tip) {
  const circle = (radius ** 2 + length ** 2) / (2 * radius);
  const getRadius = (y) => Math.sqrt(circle ** 2 - y ** 2) + radius - circle;
  const end = Math.sqrt(circle ** 2 - (tip - radius + circle) ** 2);
  return Array.from({ length: 25 }, (_, i) => [getRadius((i / 24) * end), start + (i / 24) * end]);
}
const groove = (radius, y) => [[radius, y - 0.03], [radius - 0.014, y - 0.02], [radius - 0.014, y + 0.02], [radius, y + 0.03]];
const NOSE = createNose(RADIUS, NOSE_START, 3.6, 0.19);
const BODY = [[0.7, BACK], [RADIUS, BACK + 0.08], ...groove(RADIUS, -3.9), ...groove(RADIUS, -1.1), ...groove(RADIUS, -0.35), ...groove(RADIUS, 1), ...NOSE];
const BOOSTER_RADIUS = 0.3;
const BOOSTER = [[0.24, -4.5], [BOOSTER_RADIUS, -4.42], ...groove(BOOSTER_RADIUS, -3.7), ...groove(BOOSTER_RADIUS, -0.3), ...createNose(BOOSTER_RADIUS, 0.05, 1.05, 0.02), [0.001, 1.1]];
const BOOSTER_PLACE = RADIUS + BOOSTER_RADIUS + 0.05;
const FIN = [[-0.06, -3.05], [0.12, -3.2], [0.56, -4.02], [0.56, -4.5], [0.44, -4.56], [-0.06, -4.42]];
// The bell of an engine, from its narrow part to its mouth
const createBell = (mouth, length) => [[mouth * 0.62, 0.1], [mouth * 0.62, 0], ...Array.from({ length: 12 }, (_, i) => [mouth * (0.34 + 0.66 * Math.sin((i / 11) * HALF_TURN) ** 0.9), -0.04 - (i / 11) * length])];

// The drawing goes along the body in the same units as the model.
function createLathe(outline, sides, start = 0, turn = Math.PI * 2) {
  const geometry = new THREE.LatheGeometry(outline.map(([x, y]) => new THREE.Vector2(x, y)), sides, start, turn);
  const { position, uv } = geometry.attributes;
  const heights = outline.map(([, y]) => y);
  const [from, to] = [Math.min(...heights), Math.max(...heights)];
  for (let i = 0; i < uv.count; i++) uv.setY(i, (position.getY(i) - from) / (to - from));
  return geometry;
}

export function createRocketMaterials() {
  return {
    body: createSunMaterial({ map: createRocketTexture(BACK, FRONT), bump: 0.05, shine: 0.35 }),
    booster: createSunMaterial({ map: createBoosterTexture(), bump: 0.05, shine: 0.35 }),
    nozzle: createSunMaterial({ map: createNozzleTexture(), bump: 0.03, shine: 0.9 }),
    metal: createSunMaterial({ color: 0x8d9498, shine: 0.8 }),
    dark: createSunMaterial({ color: 0x23272b, shine: 0.25 }),
    glass: createSunMaterial({ color: 0x0d1a26, glow: createPaneTexture(), shine: 2.4 }),
    window: new THREE.MeshBasicMaterial({ color: 0xffd79a }),
  };
}

export function createRocketHologram(color) {
  const light = createHologramMaterial(color);
  return { body: light, booster: light, nozzle: light, metal: light, dark: light, glass: light, window: light, light };
}

// Returns the group of the rocket, and "setPush" for the fire of the engines: from 0 (off) to 1.
// "isSimple" is for the small one of the table: without the parts that are too small to see.
export function createRocket({ add }, { body, booster, nozzle, metal, dark, glass, window }, { sides = 64, isSimple = false } = {}) {
  const group = new THREE.Group();
  group.userData.moves = true;
  const model = new THREE.Group();
  model.rotation.x = -HALF_TURN; // it is easier to build it looking up
  group.add(model);
  // A part around the body, at an angle and a distance to the middle. Angle 0 is the top of the ship.
  const around = (geometry, material, angle, distance, y, rotation = [0, 0, 0]) => {
    const side = new THREE.Group();
    side.rotation.y = angle;
    model.add(side);
    return add(geometry, material, [0, y, distance], rotation, side);
  };
  // How far the skin is from the middle, at a place of the nose
  const getSkin = (y) => {
    const i = NOSE.findIndex(([, place]) => place >= y);
    if (i < 1) return RADIUS;
    const [[a, from], [b, to]] = [NOSE[i - 1], NOSE[i]];
    return a + ((b - a) * (y - from)) / (to - from);
  };

  add(createLathe(BODY, sides), body, [0, 0, 0], undefined, model);
  add(new THREE.CircleGeometry(0.72, sides).rotateX(HALF_TURN), dark, [0, BACK + 0.02, 0], undefined, model);
  // The nose is a door: a ring with locks, to join the ship to a station
  add(new THREE.CylinderGeometry(0.2, 0.205, 0.1, 40), metal, [0, 4.89, 0], undefined, model);
  add(new THREE.CylinderGeometry(0.15, 0.15, 0.05, 40), dark, [0, 4.955, 0], undefined, model);
  add(new THREE.TorusGeometry(0.17, 0.022, 10, 40), metal, [0, 4.955, 0], [HALF_TURN, 0, 0], model);

  // The windows of the bridge: two rows around the nose, but not on the belly
  for (const [from, to, count] of [[2.72, 3.3, 10], [3.36, 3.92, 8]]) {
    const step = (Math.PI * 1.36) / count;
    const outline = Array.from({ length: 7 }, (_, i) => from + ((to - from) * i) / 6).map((y) => [getSkin(y) + 0.008, y]);
    for (let i = 0; i < count; i++) {
      const start = (i - count / 2) * step + step * 0.06;
      add(createLathe(outline, 6, start, step * 0.88), glass, [0, 0, 0], undefined, model);
    }
    if (!isSimple) for (const y of [from - 0.03, to + 0.03]) add(new THREE.TorusGeometry(getSkin(y), 0.012, 6, sides, Math.PI * 1.36), metal, [0, y, 0], [HALF_TURN, 0, HALF_TURN - Math.PI * 0.68], model);
  }

  const engines = [[0, 0, 0.21], ...[0, 1, 2, 3].map((i) => [Math.cos((i + 0.5) * HALF_TURN) * 0.46, Math.sin((i + 0.5) * HALF_TURN) * 0.46, 0.18])];
  for (const [x, z, mouth] of engines) {
    add(createLathe(createBell(mouth, 0.42), 28), nozzle, [x, BACK - 0.02, z], undefined, model);
    if (!isSimple) add(new THREE.CylinderGeometry(mouth * 0.5, mouth * 0.7, 0.12, 20), metal, [x, BACK, z], undefined, model);
  }
  const fin = new THREE.Shape(FIN.map((point) => new THREE.Vector2(...point)));
  const finShape = { depth: 0.03, bevelSize: 0.03, bevelThickness: 0.02, bevelSegments: 2 }; // thin at its edges
  for (const side of [-1, 1]) {
    const angle = side * HALF_TURN;
    around(createLathe(BOOSTER, Math.round(sides * 0.6)), booster, angle, BOOSTER_PLACE, 0);
    around(createLathe(createBell(0.23, 0.42), 28), nozzle, angle, BOOSTER_PLACE, -4.42);
    around(new THREE.ExtrudeGeometry(fin, finShape).translate(0, 0, -0.015).rotateY(-HALF_TURN), metal, angle, BOOSTER_PLACE + BOOSTER_RADIUS, 0);
    around(new THREE.ExtrudeGeometry(fin, finShape).translate(0, 0, -0.015).rotateY(-HALF_TURN), metal, angle + HALF_TURN, RADIUS, 0);
    // The arms that hold it
    for (const y of [-4.1, -0.05]) {
      for (const lean of [-0.12, 0.12]) around(new THREE.CylinderGeometry(0.022, 0.022, 0.4, 10), metal, angle + lean, RADIUS + 0.1, y, [HALF_TURN, 0, 0]);
      if (!isSimple) around(new THREE.BoxGeometry(0.34, 0.09, 0.08), dark, angle, RADIUS + 0.02, y);
    }
  }

  if (!isSimple) {
    // Small lit windows, in the part where people live
    for (const y of [1.35, 1.75]) {
      for (let i = -7; i <= 7; i++) {
        if (Math.abs(i) < 2 || i % 4 === 3) continue;
        around(new THREE.BoxGeometry(0.075, 0.095, 0.012), dark, i * 0.17, RADIUS + (y > NOSE_START ? -0.001 : 0), y);
        around(new THREE.BoxGeometry(0.045, 0.065, 0.016), window, i * 0.17, RADIUS + (y > NOSE_START ? -0.001 : 0), y);
      }
    }
    // Long covers for the cables, and small engines to turn
    for (const angle of [-0.42, 0.42]) {
      around(new THREE.BoxGeometry(0.075, 4.7, 0.05), metal, angle, RADIUS + 0.012, -1.5);
      for (let i = 0; i < 8; i++) around(new THREE.BoxGeometry(0.1, 0.035, 0.06), dark, angle, RADIUS + 0.014, -3.6 + i * 0.6);
    }
    for (const y of [2.35, -3.55]) {
      for (const angle of [-0.95, 0.95, 2.3, -2.3]) {
        const skin = getSkin(y);
        around(new THREE.BoxGeometry(0.16, 0.2, 0.05), dark, angle, skin + 0.01, y);
        for (const [x, up, turn] of [[0.075, 0, HALF_TURN], [-0.075, 0, -HALF_TURN], [0, 0.095, Math.PI], [0, -0.095, 0]]) {
          const side = new THREE.CylinderGeometry(0.014, 0.034, 0.07, 14, 1, true).rotateZ(turn).translate(x, up, 0.03);
          around(side, nozzle, angle, skin + 0.01, y);
        }
      }
    }
    // Antennas
    for (const [angle, y] of [[0, 2.45], [0.2, -0.75], [-2.6, 0.6]]) {
      around(new THREE.SphereGeometry(0.09, 20, 12).scale(1, 1.5, 0.35), body, angle, getSkin(y), y);
    }
    around(new THREE.CylinderGeometry(0.006, 0.01, 0.5, 8), metal, 0.12, RADIUS + 0.2, 0.62, [HALF_TURN - 0.5, 0, 0]);
  }

  // The fire: long cones that disappear at the end
  const fire = new THREE.Group();
  fire.userData.moves = true;
  fire.position.y = BACK - 0.44;
  model.add(fire);
  const flame = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: { power: { value: 0 } },
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `
      uniform float power;
      varying vec2 vUv;
      void main() {
        float strength = vUv.y * vUv.y * power;
        gl_FragColor = vec4(mix(vec3(0.05, 0.24, 1.0), vec3(0.6, 0.82, 1.0), strength * strength) * strength * 0.55, 1.0);
      }`,
  });
  for (const [x, z, mouth] of [...engines, [BOOSTER_PLACE, 0, 0.23], [-BOOSTER_PLACE, 0, 0.23]]) {
    add(new THREE.CylinderGeometry(mouth * 0.95, 0.04, 4.2, 20, 1, true), flame, [x, -2.1, z], undefined, fire);
  }
  function setPush(value) {
    fire.scale.set(1, Math.max(0.001, value), 1);
    flame.uniforms.power.value = Math.min(1, value * 5);
  }
  setPush(0);
  return { group, setPush };
}
