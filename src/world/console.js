import * as THREE from 'three';
import { createKeyboardTexture, createScreenTexture } from './textures.js';

// A ship terminal: foot, column, keyboard and monitor. Turn is 0 when it looks back, to the start of the ship.
export function createConsole(builder, { x, z, turn = 0 }, title) {
  const { add, box, pipe, panel, block, materials } = builder;
  const group = new THREE.Group();
  group.position.set(x, 0, z);
  group.rotation.y = turn;

  box([0.9, 0.1, 0.6], materials.dark, [0, 0.05, 0], undefined, group);
  panel([0.84, 0.07], materials.hazard, [0, 0.05, 0.302], undefined, group);
  box([0.5, 0.85, 0.34], materials.petrol, [0, 0.52, -0.06], undefined, group);
  box([0.3, 0.42, 0.03], materials.steel, [0, 0.5, 0.12], undefined, group);
  for (let i = 0; i < 4; i++) box([0.2, 0.02, 0.02], materials.dark, [0, 0.38 + i * 0.08, 0.14], undefined, group);

  // Desk and keyboard, tilted towards the player
  box([0.94, 0.09, 0.42], materials.enamel, [0, 0.98, 0.06], [0.28, 0, 0], group);
  const keys = new THREE.MeshStandardMaterial({ map: createKeyboardTexture(), roughness: 0.7 });
  add(new THREE.PlaneGeometry(0.72, 0.25), keys, [-0.05, 1.027, 0.087], [0.28 - Math.PI / 2, 0, 0], group);
  add(new THREE.SphereGeometry(0.035, 16, 12), materials.orange, [0.39, 1.03, 0.08], undefined, group);

  // Monitor
  box([0.16, 0.3, 0.1], materials.dark, [0, 1.12, -0.14], undefined, group);
  const monitor = new THREE.Group();
  monitor.position.set(0, 1.48, -0.1);
  monitor.rotation.x = -0.1;
  group.add(monitor);
  box([1.02, 0.7, 0.14], materials.petrol, [0, 0, 0], undefined, monitor);
  box([0.96, 0.64, 0.05], materials.dark, [0, 0, 0.06], undefined, monitor);
  box([0.7, 0.46, 0.14], materials.dark, [0, 0, -0.1], undefined, monitor);
  for (const side of [-1, 1]) {
    pipe(0.018, 0.5, materials.orange, [side * 0.55, 0, 0], undefined, monitor);
    for (const y of [-0.24, 0.24]) box([0.08, 0.04, 0.04], materials.steel, [side * 0.53, y, 0], undefined, monitor);
  }
  const screen = add(
    new THREE.PlaneGeometry(0.88, 0.55),
    new THREE.MeshBasicMaterial({ toneMapped: false }),
    [0, 0, 0.087],
    undefined,
    monitor,
  );
  screen.castShadow = false;
  if (turn === 0) block(x, z, 0.9, 0.6);
  else block(x, z, 0.6, 0.9);

  return {
    group,
    // State: "off", "online", "broken" or "repaired".
    setState(state) {
      screen.material.map?.dispose();
      screen.material.map = createScreenTexture(title, state);
      screen.material.needsUpdate = true;
    },
  };
}
