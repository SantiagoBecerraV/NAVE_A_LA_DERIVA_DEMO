import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// Joins the meshes of a group that have the same material, because a few big pieces are much faster to draw
// than hundreds of small ones. A part with "userData.moves" stays apart, and its own meshes are joined too.
// The result makes shadows only if "shadows" is true. The hallways do not need them.
export function joinMeshes(group, shadows = false) {
  group.updateMatrixWorld(true);
  const toGroup = group.matrixWorld.clone().invert();
  const pieces = new Map(); // the geometries of each material
  const shadowMakers = new Set(); // materials
  const joined = [];

  function collect(object) {
    if (object !== group && object.userData.moves) {
      joinMeshes(object, shadows);
      return;
    }
    if (object.isMesh) {
      const geometry = object.geometry.index ? object.geometry.toNonIndexed() : object.geometry.clone();
      geometry.applyMatrix4(new THREE.Matrix4().multiplyMatrices(toGroup, object.matrixWorld));
      pieces.set(object.material, [...(pieces.get(object.material) ?? []), geometry]);
      joined.push(object);
      if (shadows && object.castShadow) shadowMakers.add(object.material);
    }
    object.children.forEach(collect);
  }
  collect(group);

  for (const mesh of joined) mesh.removeFromParent();
  for (const [material, geometries] of pieces) {
    const mesh = new THREE.Mesh(mergeGeometries(geometries), material);
    mesh.castShadow = shadowMakers.has(material);
    mesh.receiveShadow = true;
    group.add(mesh);
  }
}
