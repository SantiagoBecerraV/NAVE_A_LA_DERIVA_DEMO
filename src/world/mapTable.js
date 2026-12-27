import * as THREE from 'three';
import { TABLE } from './bridgePlan.js';
import { COLORS } from './builder.js';
import { joinMeshes } from './join.js';
import { createRocket, createRocketHologram } from './rocket.js';
import { createStation } from './station.js';
import { createHologramMaterial, createWorldMaterial } from './sunlight.js';
import { createTableTexture } from './textures.js';

// The table in the middle of the bridge. Over it there is a map made of light: the ship, four planets and three stations.
const HALF_TURN = Math.PI / 2;
const TOP = 0.95; // height of the glass
const SHIP_HEIGHT = 0.92; // over the glass

// Orbit, start angle, height, size, colors and spots of each planet
const PLANETS = [
  { orbit: 0.62, angle: 0.5, y: 0.34, size: 0.075, colors: [0x7a2f1c, 0xc1562f, 0xf0a36b], spots: [3, 3, 3] },
  { orbit: 0.82, angle: 2.5, y: 0.42, size: 0.115, colors: [0x0f4f9e, 0x2f9a63, 0xf2f6f8], spots: [2.2, 2.2, 2.2] },
  { orbit: 1.05, angle: 4.3, y: 0.5, size: 0.17, colors: [0xa8623f, 0xe8c9a0, 0xf7ead0], spots: [0.6, 9, 0.6], ring: true },
  { orbit: 1.18, angle: 5.9, y: 0.36, size: 0.1, colors: [0x3f7fa8, 0xa9dcea, 0xffffff], spots: [2, 5, 2] },
];
// Where each station is: x, z and height. The last one is the nearest.
const STATIONS = [[-0.95, 0.55, 0.78], [0.86, 0.72, 0.62], [0.42, -0.78, 0.7]];
const MARK = STATIONS.at(-1);

// Adds it to the group. Returns what turns it on, marks the nearest station and moves it.
export function createMapTable(builder, group) {
  const { add, box, pipe, materials } = builder;
  const { z, radius } = TABLE;

  // Foot, body with panels, and a wide edge of brass
  pipe(0.95, 0.1, materials.brass, [0, 0.05, z]);
  add(new THREE.CylinderGeometry(0.62, 0.86, 0.72, 48), materials.navy, [0, 0.44, z]);
  add(new THREE.CylinderGeometry(radius - 0.06, 0.66, 0.16, 64), materials.enamel, [0, 0.8, z]);
  for (let i = 0; i < 12; i++) {
    const angle = (i / 12) * Math.PI * 2;
    box([0.05, 0.74, 0.12], materials.brass, [Math.sin(angle) * 0.79, 0.44, z + Math.cos(angle) * 0.79], [-0.32, angle, 0, 'YXZ']);
  }
  add(new THREE.TorusGeometry(radius - 0.02, 0.055, 12, 80), materials.brass, [0, 0.92, z], [HALF_TURN, 0, 0]);
  add(new THREE.TorusGeometry(radius - 0.17, 0.022, 10, 80), materials.brass, [0, TOP + 0.01, z], [HALF_TURN, 0, 0]);
  const edge = add(new THREE.RingGeometry(radius - 0.17, radius - 0.02, 80), materials.navy, [0, TOP, z], [-HALF_TURN, 0, 0]);
  edge.castShadow = false;
  for (let i = 0; i < 20; i++) {
    const angle = (i / 20) * Math.PI * 2;
    const place = [Math.sin(angle) * (radius - 0.095), TOP + 0.005, z + Math.cos(angle) * (radius - 0.095)];
    box([0.075, 0.012, 0.045], materials.rubber, place, [0, angle, 0]);
    if (i % 5 === 0) box([0.05, 0.016, 0.008], materials.orange, place, [0, angle, 0]);
  }
  const glass = new THREE.MeshBasicMaterial({ map: createTableTexture(), color: 0x263238 });
  add(new THREE.CircleGeometry(radius - 0.17, 80), glass, [0, TOP - 0.004, z], [-HALF_TURN, 0, 0]);

  const map = new THREE.Group();
  map.userData.moves = true;
  map.position.set(0, TOP, z);
  group.add(map);
  const addPart = (parent) => {
    const part = new THREE.Group();
    part.userData.moves = true;
    parent.add(part);
    return part;
  };
  const light = createHologramMaterial(COLORS.blue);
  const line = new THREE.MeshBasicMaterial({ color: 0x3c94bd, transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false });

  // The cone of light that comes out of the table
  const ray = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'varying vec2 vUv; void main() { gl_FragColor = vec4(vec3(0.1, 0.36, 0.5) * pow(1.0 - vUv.y, 3.0) * 0.5, 1.0); }',
  });
  add(new THREE.CylinderGeometry(1.25, 0.85, 1.3, 64, 1, true), ray, [0, 0.65, 0], undefined, map);

  // The ship, in the middle
  const shipLight = createRocketHologram(0x8fe0ff);
  const ship = createRocket(builder, shipLight, { sides: 36, isSimple: true });
  const shipPlace = addPart(map);
  shipPlace.position.y = SHIP_HEIGHT;
  ship.group.scale.setScalar(0.115);
  ship.group.rotation.x = 0.32;
  shipPlace.add(ship.group);

  const planets = PLANETS.map(({ orbit, angle, y, size, colors, spots, ring }) => {
    add(new THREE.TorusGeometry(orbit, 0.0035, 5, 90), line, [0, y, 0], [HALF_TURN, 0, 0], map);
    const pivot = addPart(map);
    pivot.rotation.y = angle;
    const planet = addPart(pivot);
    planet.position.set(orbit, y, 0);
    planet.rotation.z = 0.35;
    add(new THREE.SphereGeometry(size, 36, 24), createWorldMaterial(colors, spots), [0, 0, 0], undefined, planet);
    add(new THREE.SphereGeometry(size * 1.13, 24, 16), light, [0, 0, 0], undefined, planet); // the air around it
    if (ring) {
      for (const [from, to] of [[1.35, 1.65], [1.72, 2.05]]) {
        const material = new THREE.MeshBasicMaterial({ color: 0xc9a779, side: THREE.DoubleSide, transparent: true, opacity: 0.7, depthWrite: false });
        add(new THREE.RingGeometry(size * from, size * to, 64), material, [0, 0, 0], [HALF_TURN, 0, 0], planet);
      }
    }
    return { pivot, planet, angle, speed: 0.05 / orbit };
  });

  const stations = STATIONS.map(([x, stationZ, y]) => {
    const material = createHologramMaterial(0x9ad8f5);
    const station = createStation(builder, Object.fromEntries(['white', 'wheel', 'dark', 'gold', 'solar'].map((name) => [name, material])), true);
    station.group.scale.setScalar(0.0052);
    station.group.position.set(x, y, stationZ);
    map.add(station.group);
    add(new THREE.CylinderGeometry(0.0025, 0.0025, y, 6), line, [x, y / 2, stationZ], undefined, map);
    add(new THREE.RingGeometry(0.035, 0.045, 32), line, [x, 0.006, stationZ], [-HALF_TURN, 0, 0], map);
    return { group: station.group, material };
  });

  // From the ship to the nearest station: a line of points. It appears with the second repair.
  const way = addPart(map);
  way.scale.setScalar(0.0001); // not hidden, so it is already loaded when it appears
  const green = new THREE.MeshBasicMaterial({ color: COLORS.green });
  for (let i = 1; i < 12; i++) {
    const part = i / 12;
    const height = SHIP_HEIGHT + (MARK[2] - SHIP_HEIGHT) * part + Math.sin(part * Math.PI) * 0.16;
    add(new THREE.SphereGeometry(0.011, 10, 8), green, [MARK[0] * part, height, MARK[1] * part], undefined, way);
  }
  for (const size of [0.17, 0.2]) add(new THREE.TorusGeometry(size, 0.006, 8, 48), green, [MARK[0], MARK[2], MARK[1]], [HALF_TURN, 0, 0], way);
  joinMeshes(map);

  const dark = new THREE.Color(0x263238);
  const bright = new THREE.Color(0xffffff);
  function turnOn(value) {
    map.scale.setScalar(Math.max(0.0001, value));
    glass.color.lerpColors(dark, bright, value);
  }
  turnOn(0);

  return {
    turnOn,
    markNearest(value) {
      way.scale.setScalar(Math.max(0.0001, value));
      stations.at(-1).material.uniforms.color.value.set(value > 0 ? COLORS.green : 0x9ad8f5);
    },
    setPush: ship.setPush,
    animate(time) {
      shipPlace.rotation.y = time * 0.22;
      shipPlace.position.y = SHIP_HEIGHT + Math.sin(time * 0.9) * 0.02;
      for (const { pivot, planet, angle, speed } of planets) {
        pivot.rotation.y = angle + time * speed;
        planet.rotation.y = time * 0.3;
      }
      for (const { group: station, material } of stations) {
        station.rotation.y = time * 0.35;
        material.uniforms.time.value = time;
      }
      shipLight.light.uniforms.time.value = light.uniforms.time.value = time;
    },
  };
}
