import * as THREE from 'three';
import { HANDLE, LOAD_DEPTH } from './robot.js';
import { createCrackTexture } from './textures.js';

const HALF_TURN = Math.PI / 2;
const LINK = 0.105; // meters between two links of a chain

// A chain that goes down from a point. With a rotation it goes in another direction.
export function addChain({ materials }, parent, [x, y, z], length, rotation = [0, 0, 0]) {
  const count = Math.round(length / LINK);
  const chain = new THREE.InstancedMesh(new THREE.TorusGeometry(0.043, 0.014, 6, 12).scale(0.8, 1.5, 1), materials.steel, count);
  const model = new THREE.Object3D();
  for (let i = 0; i < count; i++) {
    model.position.y = -(i + 0.5) * LINK;
    model.rotation.y = (i % 2) * HALF_TURN;
    model.updateMatrix();
    chain.setMatrixAt(i, model.matrix);
  }
  chain.position.set(x, y, z);
  chain.rotation.set(...rotation);
  chain.castShadow = true;
  chain.receiveShadow = true;
  parent.add(chain);
  return chain;
}

// The part of an engine that fell in front of the exit: a big block of iron, with chains around it.
export function createLoad(builder, group) {
  const { add, box, pipe, panel, label, materials } = builder;
  const load = new THREE.Group();
  group.add(load);
  const iron = new THREE.MeshStandardMaterial({ color: 0x3b4346, roughness: 0.62, metalness: 0.75 });
  const front = LOAD_DEPTH / 2;

  // Two thick beams below and the block
  for (const x of [-0.62, 0.62]) box([0.34, 0.22, LOAD_DEPTH + 0.1], materials.dark, [x, 0.11, 0], undefined, load);
  box([1.8, 1.42, LOAD_DEPTH - 0.16], iron, [0, 0.95, 0], undefined, load);
  box([1.94, 0.26, LOAD_DEPTH], iron, [0, 0.36, 0], undefined, load);
  box([1.94, 0.2, LOAD_DEPTH], iron, [0, 1.62, 0], undefined, load);
  box([1.3, 0.16, 0.8], iron, [0, 1.78, 0], undefined, load);

  for (const side of [-1, 1]) {
    for (const x of [-0.88, 0.88]) {
      box([0.2, 1.3, 0.12], materials.steel, [x, 0.98, side * (front - 0.05)], undefined, load);
      for (const y of [0.36, 1.62]) pipe(0.06, 0.08, materials.steel, [x, y, side * front], [HALF_TURN, 0, 0], load);
    }
    for (const x of [-0.3, 0, 0.3]) pipe(0.05, 0.06, materials.steel, [x, 0.36, side * front], [HALF_TURN, 0, 0], load);
    panel([1.5, 0.16], materials.hazard, [0, 0.62, side * (front - 0.075)], [0, side === 1 ? 0 : Math.PI, 0], load);
    label('40 toneladas', [1.14, 0.3], [0, 1.02, side * (front - 0.074)], [0, side === 1 ? 0 : Math.PI, 0], { background: '#f4c542' }, load);
    // The end of a big axis at each side
    pipe(0.42, 0.14, materials.steel, [side * 0.94, 0.98, 0], [0, 0, HALF_TURN], load);
    pipe(0.24, 0.2, materials.dark, [side * 0.96, 0.98, 0], [0, 0, HALF_TURN], load);
  }
  // Handles for the hands of the robot, at the side that it takes
  for (const x of [-HANDLE.x, HANDLE.x]) add(new THREE.TorusGeometry(0.1, 0.035, 10, 24), materials.orange, [x, HANDLE.y, front + 0.06], [0, HALF_TURN, 0], load);

  // Chains around the block, and the broken end of one of them
  for (const x of [-0.67, 0.67]) {
    for (const side of [-1, 1]) addChain(builder, load, [x, 1.74, side * (front + 0.03)], 1.6);
    addChain(builder, load, [x, 1.88, -0.42], 0.84, [-HALF_TURN, 0, 0]);
  }
  addChain(builder, load, [0.1, 1.9, 0.1], 0.6, [-HALF_TURN, 0, 1.1]);
  return load;
}

// The floor broke under the load.
export function addBrokenFloor({ add, box, materials }, [x, z]) {
  const cracks = new THREE.MeshBasicMaterial({ map: createCrackTexture(), color: 0x070b0c, transparent: true, depthWrite: false });
  add(new THREE.PlaneGeometry(4.6, 3.2), cracks, [x - 0.2, 0.012, z + 0.1], [-HALF_TURN, 0, 0]);
  for (const [sideX, sideZ, width, tiltX, tiltZ] of [[-1.35, 0.35, 0.7, 0.1, -0.22], [1.3, 0.5, 0.62, 0.16, 0.2], [-0.5, 0.95, 0.8, 0.2, 0.05], [0.62, 1.02, 0.55, 0.26, -0.06]]) {
    box([width, 0.05, 0.5], materials.path, [x + sideX, 0.05, z + sideZ], [tiltX, sideX * 0.3, tiltZ]);
  }
}
