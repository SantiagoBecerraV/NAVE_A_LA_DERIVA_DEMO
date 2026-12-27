import * as THREE from 'three';
import { COLORS } from './builder.js';
import { createSparks, createSpray } from './effects.js';
import { createRockGeometry } from './space.js';
import { createScorchTexture } from './textures.js';

const HALF_TURN = Math.PI / 2;
const WALL = 0.3;
const SPARK_SECONDS = 1.6;
// The outline of the hole, from its middle
const OUTLINE = [
  [1.3, 0.1], [1.02, 0.42], [1.15, 0.86], [0.55, 0.8], [0.3, 1.22], [-0.12, 0.84], [-0.72, 1.05], [-0.8, 0.52],
  [-1.32, 0.3], [-0.98, -0.12], [-1.12, -0.62], [-0.52, -0.66], [-0.28, -1.08], [0.18, -0.74], [0.72, -0.98], [0.82, -0.42],
];

// The hole that a rock made in the wall. The wall needs it before it is built.
export function createHole(x, y) {
  return new THREE.Path(OUTLINE.map(([pointX, pointY]) => new THREE.Vector2(x + pointX, y + pointY)));
}

// Everything around the hole: torn metal, the shield that keeps the air, cables with sparks and the rock.
// "z" is the inner side of the wall.
export function createBreach(builder, group, energy, [x, y, z], play) {
  const { add, box, pipe, lamp, glow, label, materials } = builder;

  // Pieces of the wall that bend into the room
  const torn = materials.hull.clone();
  torn.side = THREE.DoubleSide;
  torn.color.set(0x5d7276);
  OUTLINE.forEach(([pointX, pointY], i) => {
    const [nextX, nextY] = OUTLINE[(i + 1) % OUTLINE.length];
    const out = 0.3 + (i % 3) * 0.14; // how far its point goes into the room
    const wide = 1.02 + (i % 4) * 0.09;
    const geometry = new THREE.BufferGeometry();
    const middle = [((pointX + nextX) / 2) * wide, ((pointY + nextY) / 2) * wide];
    geometry.setAttribute('position', new THREE.Float32BufferAttribute([pointX, pointY, 0, nextX, nextY, 0, ...middle, out], 3));
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 0.4, 0, 0.2, 0.4], 2));
    geometry.computeVertexNormals();
    add(geometry, torn, [x, y, z]);
  });
  const scorch = new THREE.MeshBasicMaterial({ map: createScorchTexture(), transparent: true, depthWrite: false });
  add(new THREE.PlaneGeometry(4.3, 3.8), scorch, [x, y, z + 0.012]);

  // Shield between four emitters
  add(new THREE.PlaneGeometry(3, 2.7), energy.createShield(COLORS.blue), [x, y, z - WALL / 2]).castShadow = false;
  for (const sideX of [-1, 1]) {
    for (const sideY of [-1, 1]) {
      const place = [x + sideX * 1.55, y + sideY * 1.3, z + 0.08];
      box([0.24, 0.24, 0.16], materials.petrol, place);
      lamp(new THREE.BoxGeometry(0.1, 0.1, 0.02), COLORS.blue, [place[0], place[1], z + 0.17]);
    }
  }
  label('Casco roto: escudo al 12 %', [2.5, 0.26], [x, y + 1.62, z + 0.03], undefined, { background: '#c22a1c', color: '#fff4e6' });

  // Red lamp
  pipe(0.16, 0.08, materials.dark, [x, y + 1.98, z + 0.04], [HALF_TURN, 0, 0]);
  const bulb = lamp(new THREE.SphereGeometry(0.12, 20, 14), COLORS.red, [x, y + 1.98, z + 0.1]);
  const halo = glow(COLORS.red, 1.7, [x, y + 1.98, z + 0.2]);
  const light = new THREE.PointLight(COLORS.red, 12);
  light.position.set(x, y + 1.3, z + 1.3);
  group.add(light);

  // Cables that came out of the ceiling. The sparks jump from the end of the first one.
  const cables = [
    [[-1.9, 5.2, 0.5], [-1.85, 3.9, 0.75], [-1.5, 3.35, 0.95], [-1.25, 3.5, 1.1]],
    [[-1.6, 5.2, 0.7], [-1.65, 4.4, 0.6], [-1.75, 3.7, 0.5]],
    [[1.75, 5.2, 0.6], [1.85, 4.3, 0.85], [1.65, 3.3, 0.7], [1.75, 2.9, 0.75]],
  ].map((points) => points.map(([pointX, height, out]) => new THREE.Vector3(x + pointX, height, z + out)));
  for (const points of cables) {
    add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), 20, 0.028, 8), materials.dark, [0, 0, 0]);
    add(new THREE.SphereGeometry(0.035, 10, 8), materials.orange, points.at(-1).toArray());
  }
  const sparks = createSparks(group, cables[0].at(-1).toArray());
  // A pipe that lost its end
  pipe(0.07, 1.5, materials.steel, [x + 2.35, 4.45, z + 0.25]);
  box([0.2, 0.08, 0.2], materials.orange, [x + 2.35, 3.72, z + 0.25]);
  const steam = createSpray(group, [[x + 2.35, 3.66, z + 0.3]], { fall: 1.5, size: 0.9 });
  steam.setOn(true);

  // The rock, still hot, and pieces of metal on the floor
  const stone = new THREE.MeshStandardMaterial({ color: 0x4d3f36, roughness: 0.95, emissive: 0x6b1c06, emissiveIntensity: 0.5, flatShading: true });
  const rock = add(createRockGeometry(2), stone, [x - 0.1, 0.26, z + 1.05], [0.4, 0.8, 0.2]);
  rock.scale.setScalar(0.52);
  for (const [sideX, out, width, turn, tilt] of [[-1.15, 0.75, 0.55, 0.5, 0.12], [0.95, 0.6, 0.7, -0.7, 0.2], [0.75, 1.75, 0.4, 1.3, 0.08], [-0.85, 1.95, 0.34, 0.2, 0.1]]) {
    box([width, 0.04, 0.32], materials.hull, [x + sideX, 0.05, z + out], [tilt, turn, tilt]);
  }

  let wait = 2; // seconds until the next sparks
  return {
    // The rock, and the metal that bends into the room
    obstacles: [{ x: x - 0.1, toX: x - 0.1, z: z + 1.05, radius: 0.5 }, { x: x - 1, toX: x + 1, z, radius: 0.45 }],
    animate(time) {
      const strength = 0.5 + 0.5 * Math.sin(time * 3);
      light.intensity = 4 + 16 * strength;
      halo.material.opacity = 0.25 + 0.75 * strength;
      bulb.material.color.set(COLORS.red).multiplyScalar(0.35 + 0.65 * strength);
    },
    update(seconds) {
      steam.update(seconds);
      const before = wait;
      wait -= seconds;
      if (before > 0 && wait <= 0) play('zap');
      sparks(-wait);
      if (wait < -SPARK_SECONDS) wait = 2 + Math.random() * 4;
    },
  };
}
