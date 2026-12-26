import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { joinMeshes } from '../src/world/join.js';

function getCenter(mesh) {
  return new THREE.Box3().setFromObject(mesh).getCenter(new THREE.Vector3());
}

describe('joinMeshes', () => {
  it('makes one mesh for each material and keeps every piece in its place', () => {
    const group = new THREE.Group();
    group.position.z = -20;
    const shape = new THREE.BoxGeometry(1, 1, 1).toNonIndexed(); // two pieces share it
    const blue = new THREE.MeshBasicMaterial();
    const red = new THREE.MeshBasicMaterial();
    for (const [x, material] of [[2, blue], [6, blue], [9, red]]) {
      const mesh = new THREE.Mesh(shape, material);
      mesh.position.x = x;
      group.add(mesh);
    }

    joinMeshes(group);

    expect(group.children).toHaveLength(2);
    expect(getCenter(group.children[0]).toArray()).toEqual([4, 0, -20]);
    expect(getCenter(group.children[1]).toArray()).toEqual([9, 0, -20]);
  });

  it('leaves apart what moves', () => {
    const group = new THREE.Group();
    const door = new THREE.Group();
    door.userData.moves = true;
    door.position.x = 3;
    const material = new THREE.MeshBasicMaterial();
    door.add(new THREE.Mesh(new THREE.BoxGeometry(), material), new THREE.Mesh(new THREE.BoxGeometry(), material));
    group.add(door, new THREE.Mesh(new THREE.BoxGeometry(), material));

    joinMeshes(group);
    door.position.x = 5;

    expect(door.parent).toBe(group);
    expect(door.children).toHaveLength(1);
    expect(getCenter(door).x).toBe(5);
  });
});
