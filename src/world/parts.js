import * as THREE from 'three';
import { createGaugeTexture } from './surfaces.js';

// Small pieces that many machines have. In all of them, z goes out of the machine, to the player.
const HALF_TURN = Math.PI / 2;

// A place against a wall. Inside it, x goes to the right, y up and z to the player.
export function createStand(group, { x, z, turn = 0 }) {
  const stand = new THREE.Group();
  stand.position.set(x, 0, z);
  stand.rotation.y = turn;
  group.add(stand);
  return stand;
}

export const addCable = ({ add }, material, points, radius, parent) =>
  add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map((point) => new THREE.Vector3(...point))), 20, radius, 8), material, [0, 0, 0], undefined, parent);

// A handle to pull something out: a bar between two feet
export function addHandle({ pipe }, material, [x, y, z], length, parent, out = 0.035) {
  pipe(0.008, length, material, [x, y, z + out], [0, 0, HALF_TURN], parent);
  for (const side of [-1, 1]) pipe(0.007, out, material, [x + side * (length / 2 - 0.008), y, z + out / 2], [HALF_TURN, 0, 0], parent);
}

export const addScrew = ({ pipe, materials }, [x, y, z], parent, radius = 0.009) => pipe(radius, 0.006, materials.steel, [x, y, z], [HALF_TURN, 0, 0], parent);

// A wheel to open and close a pipe
export function addValve({ add, pipe, box, materials }, material, [x, y, z], radius, parent) {
  pipe(0.012, 0.07, materials.steel, [x, y, z + 0.035], [HALF_TURN, 0, 0], parent);
  add(new THREE.TorusGeometry(radius, 0.008, 10, 32), material, [x, y, z + 0.07], undefined, parent);
  for (const turn of [0, 1.047, 2.094]) box([radius * 2, 0.01, 0.008], material, [x, y, z + 0.07], [0, 0, turn + 0.3], parent);
  pipe(0.016, 0.018, materials.steel, [x, y, z + 0.072], [HALF_TURN, 0, 0], parent);
}

export function addGauge({ add, pipe, materials }, number, [x, y, z], radius, parent) {
  pipe(radius * 1.12, 0.045, materials.dark, [x, y, z + 0.022], [HALF_TURN, 0, 0], parent);
  add(new THREE.CircleGeometry(radius, 40), new THREE.MeshBasicMaterial({ map: createGaugeTexture(number) }), [x, y, z + 0.0455], undefined, parent);
  add(new THREE.TorusGeometry(radius * 1.05, radius * 0.1, 10, 40), materials.steel, [x, y, z + 0.046], undefined, parent);
}
