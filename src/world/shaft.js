// What is under the floor of the cargo bay: nothing. The bottom of the hull is gone, and below there is only space.
import * as THREE from 'three';
import { CARGO_LENGTH, CARGO_SIDE } from './crane.js';
import { createSpray } from './effects.js';
import { createGlowTexture } from './textures.js';

// From the floor to the hole: height, meters from the middle to each side, meters from each end, and light.
const RINGS = [
  { y: 0, side: CARGO_SIDE, end: 0, light: 0.8 },
  { y: -3, side: 7, end: 0, light: 0.55 },
  { y: -5.4, side: 7.1, end: 0.1, light: 0.35 },
];
const [ACROSS, ALONG] = [12, 22]; // pieces of each side
const RIBS = 7; // on each side
const DEBRIS = 44;
const DUST = 260;
const UP = new THREE.Vector3(0, 1, 0);

// Always the same "random" number for the same i, so the hole always looks the same.
const scatter = (i) => {
  const value = Math.sin(i * 12.9898 + 4.1) * 43758.5453;
  return value - Math.floor(value);
};

// A bar from one point to another
export function addBeam({ box }, material, from, to, size = 0.2) {
  const [start, end] = [new THREE.Vector3(...from), new THREE.Vector3(...to)];
  const way = end.clone().sub(start);
  const beam = box([size, way.length(), size], material, start.add(end).multiplyScalar(0.5).toArray());
  beam.quaternion.setFromUnitVectors(UP, way.normalize());
  return beam;
}

// The points of a ring, all around. The first one is not repeated at the end.
function getRing({ y, side, end }) {
  const [near, far] = [-end, end - CARGO_LENGTH];
  const corners = [[-side, near], [side, near], [side, far], [-side, far]];
  return corners.flatMap(([x, z], i) => {
    const [toX, toZ] = corners[(i + 1) % 4];
    const count = i % 2 ? ALONG : ACROSS;
    return Array.from({ length: count }, (_, j) => new THREE.Vector3(x + ((toX - x) * j) / count, y, z + ((toZ - z) * j) / count));
  });
}

function addWalls({ add, materials }) {
  const rings = RINGS.map(getRing);
  // The last ring is torn. Its points go in pairs, so it looks like broken plates.
  rings.at(-1).forEach((point, i) => (point.y += 1.9 * scatter(Math.floor(i / 2)) - 0.9));

  const [position, color, uv] = [[], [], []];
  rings.slice(1).forEach((ring, level) => {
    const above = rings[level];
    let along = 0;
    ring.forEach((point, i) => {
      const next = (i + 1) % ring.length;
      const width = above[i].distanceTo(above[next]);
      const corner = (from, number, isNext) => {
        position.push(...from[number].toArray());
        const { light } = RINGS[from === ring ? level + 1 : level];
        color.push(light, light, light);
        uv.push(along + (isNext ? width : 0), from[number].y);
      };
      for (const [from, number, isNext] of [[above, i, false], [ring, i, false], [ring, next, true], [above, i, false], [ring, next, true], [above, next, true]]) corner(from, number, isNext);
      along += width;
    });
  });
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(color, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geometry.computeVertexNormals();
  const material = materials.hull.clone();
  material.side = THREE.DoubleSide;
  material.vertexColors = true;
  add(geometry, material, [0, 0, 0]);

  const torn = materials.hull.clone();
  torn.side = THREE.DoubleSide;
  torn.color.set(0x3f5257);
  return torn;
}

// Plates of metal that hang from an edge. Each one has its four corners, all around.
export function addTorn(add, material, plates) {
  const points = plates.flatMap(([a, b, c, d]) => [a, b, c, a, c, d]);
  const geometry = new THREE.BufferGeometry().setFromPoints(points);
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(plates.flatMap(() => [0, 0, 0.4, 0, 0.4, 0.4, 0, 0, 0.4, 0.4, 0, 0.4]), 2));
  geometry.computeVertexNormals();
  return add(geometry, material, [0, 0, 0]);
}

// The skeleton of the hull: a frame with red lights, and ribs that continue into space without any wall.
function addFrames(builder, alarm) {
  const { box, lamp, pipe, materials } = builder;
  const length = CARGO_LENGTH;
  const side = 6.8;
  for (const direction of [-1, 1]) {
    box([0.3, 0.42, length], materials.petrol, [direction * side, -2.7, -length / 2]);
    box([side * 2, 0.42, 0.3], materials.petrol, [0, -2.7, direction === 1 ? -0.1 : 0.1 - length]);
    for (let i = 0; i < 6; i++) {
      if (scatter(i * direction) < 0.25) continue; // broken
      lamp(new THREE.BoxGeometry(0.04, 0.09, 2.2), 0, [direction * (side - 0.17), -2.7, -1.9 - i * 3.44]).material = alarm;
    }
    for (const x of [-3, 0, 3]) lamp(new THREE.BoxGeometry(2, 0.09, 0.04), 0, [x, -2.7, direction === 1 ? -0.27 : 0.27 - length]).material = alarm;

    // Each rib is broken at a different place.
    const getZ = (i) => -0.7 - (i * (length - 1.4)) / (RIBS - 1);
    const ends = Array.from({ length: RIBS }, (_, i) => -7 - 6.5 * scatter(i + direction * 3));
    ends.forEach((end, i) => {
      const getX = (y) => direction * (y > -7 ? 6.95 : 6.95 + (y + 7) * 0.32);
      addBeam(builder, materials.petrol, [direction * 5.95, 0, getZ(i)], [getX(-3), -3, getZ(i)], 0.28);
      addBeam(builder, materials.petrol, [getX(-3), -2.9, getZ(i)], [getX(-7), -7, getZ(i)], 0.28);
      if (end < -8) addBeam(builder, materials.petrol, [getX(-7), -6.9, getZ(i)], [getX(end), end, getZ(i) + scatter(i) - 0.5], 0.24);
      // Bars between two ribs that are long enough
      for (const y of [-6.6, -9.4]) {
        if (i === 0 || Math.max(end, ends[i - 1]) > y) continue;
        addBeam(builder, materials.petrol, [getX(y), y, getZ(i - 1)], [getX(y), y, getZ(i)], 0.18);
      }
    });
  }
  // Long pipes, cut in space
  for (const [x, size, radius, material] of [[-4.6, 7, 0.16, 'steel'], [-4.1, 9, 0.1, 'orange'], [4.4, 8, 0.2, 'petrol'], [3.8, 6, 0.08, 'steel']]) {
    for (const z of [-0.3, 0.3 - length]) pipe(radius, size, materials[material], [x, -0.4 - size / 2, z]);
  }
}

// Call "addMoving" after the meshes of the room are joined.
export function createShaft(builder, group) {
  const alarm = new THREE.MeshBasicMaterial({ color: 0xff2a1c });
  const torn = addWalls(builder);
  addFrames(builder, alarm);

  return {
    torn,
    alarm,
    addMoving() {
      // Pieces that the air takes away, and dust that shows where it goes
      const debris = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 0.16, 0.7), builder.materials.hull, DEBRIS);
      debris.frustumCulled = false;
      const dustPlaces = new THREE.Float32BufferAttribute(DUST * 3, 3);
      const dust = new THREE.Points(
        new THREE.BufferGeometry().setAttribute('position', dustPlaces),
        new THREE.PointsMaterial({ map: createGlowTexture(), color: 0xcfe6ff, size: 0.07, transparent: true, opacity: 0.6, depthWrite: false }),
      );
      dust.frustumCulled = false;
      group.add(debris, dust);
      // Broken pipes under the platforms. Their steam goes down to the hole.
      const steam = createSpray(group, [[-5.9, -1.3, -7, 2.2, -5], [5.9, -1.5, -14.4, -2.4, -5]], { size: 1.7 });
      steam.setOn(true);

      const model = new THREE.Object3D();
      return {
        animate(time) {
          for (let i = 0; i < DEBRIS; i++) {
            const y = -3 - ((scatter(i) * 70 + time * (0.7 + scatter(i + 7))) % 70);
            model.position.set((scatter(i + 200) - 0.5) * 12, y, -3 - scatter(i + 300) * 15 + Math.min(0, y + 8) * 0.8);
            model.rotation.set(time * (scatter(i + 1) - 0.5), i, time * (scatter(i + 2) - 0.5));
            model.scale.setScalar(0.15 + 0.75 * scatter(i + 400) ** 2);
            model.updateMatrix();
            debris.setMatrixAt(i, model.matrix);
          }
          debris.instanceMatrix.needsUpdate = true;
          for (let i = 0; i < DUST; i++) {
            const part = (scatter(i) + time * (0.08 + 0.1 * scatter(i + 9))) % 1;
            // Closer to the middle when it goes down
            const wide = 1 - 0.45 * part;
            dustPlaces.setXYZ(i, (scatter(i + 500) - 0.5) * 11.5 * wide, 4 - 20 * part ** 1.5, -CARGO_LENGTH / 2 + (scatter(i + 600) - 0.5) * 19 * wide);
          }
          dustPlaces.needsUpdate = true;
        },
        update: steam.update,
      };
    },
  };
}
