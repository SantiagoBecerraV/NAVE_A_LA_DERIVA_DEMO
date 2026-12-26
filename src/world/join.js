import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// Joins the meshes of a group that have the same material, because a few big pieces are much faster to draw
// than hundreds of small ones. A part with "userData.moves" stays apart, and its own meshes are joined too.
// They do not make shadows: use it only for places where no lamp makes them.
export function joinMeshes(group) {
  group.updateMatrixWorld(true);
  const toGroup = group.matrixWorld.clone().invert();
  const pieces = new Map(); // the geometries of each material
  const joined = [];

  function collect(object) {
    if (object !== group && object.userData.moves) {
      joinMeshes(object);
      return;
    }
    if (object.isMesh) {
      const geometry = object.geometry.index ? object.geometry.toNonIndexed() : object.geometry.clone();
      geometry.applyMatrix4(new THREE.Matrix4().multiplyMatrices(toGroup, object.matrixWorld));
      pieces.set(object.material, [...(pieces.get(object.material) ?? []), geometry]);
      joined.push(object);
    }
    object.children.forEach(collect);
  }
  collect(group);

  for (const mesh of joined) mesh.removeFromParent();
  for (const [material, geometries] of pieces) {
    const mesh = new THREE.Mesh(mergeGeometries(geometries), material);
    mesh.receiveShadow = true;
    group.add(mesh);
  }
}
