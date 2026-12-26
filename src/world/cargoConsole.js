import * as THREE from 'three';
import { COLORS } from './builder.js';
import { createCargoScreenTexture } from './textures.js';

const LAMP_COLORS = { off: 0x2a1c12, broken: COLORS.red, repaired: COLORS.green };

// A terminal of the cargo bay: the post of the crane operator. A cage of orange tubes protects a big screen that hangs
// from its top, with two levers below. The lamp above shows its state from far away.
// It works like the terminals of the other rooms (console.js). Turn is 0 when it looks back, to the start of the ship.
export function createCargoConsole(builder, { x, z, turn }, title, sign) {
  const { add, box, pipe, panel, label, lamp, glow, block, materials } = builder;
  const group = new THREE.Group();
  group.position.set(x, 0, z);
  group.rotation.y = turn;

  // Straight tubes from point to point, with round corners
  function addTube(points, radius, material) {
    points.forEach((point, i) => {
      add(new THREE.SphereGeometry(radius, 14, 10), material, point, undefined, group);
      if (i === 0) return;
      const line = new THREE.LineCurve3(new THREE.Vector3(...points[i - 1]), new THREE.Vector3(...point));
      add(new THREE.TubeGeometry(line, 1, radius, 12), material, [0, 0, 0], undefined, group);
    });
  }

  box([1.36, 0.08, 0.74], materials.dark, [0, 0.04, 0], undefined, group);
  panel([1.28, 0.07], materials.hazard, [0, 0.045, 0.372], undefined, group);
  addTube([[-0.62, 0.08, 0.26], [-0.62, 1.05, 0.26], [-0.62, 2.02, -0.08], [0.62, 2.02, -0.08], [0.62, 1.05, 0.26], [0.62, 0.08, 0.26]], 0.042, materials.orange);
  for (const side of [-1, 1]) {
    addTube([[side * 0.62, 2.02, -0.08], [side * 0.62, 0.08, -0.3]], 0.034, materials.orange);
    addTube([[side * 0.62, 1.05, 0.26], [side * 0.62, 0.95, -0.21]], 0.026, materials.steel);
  }

  // Column with a coiled cable
  box([0.5, 0.86, 0.34], materials.petrol, [0, 0.5, -0.06], undefined, group);
  box([0.36, 0.5, 0.03], materials.dark, [0, 0.5, 0.12], undefined, group);
  const coil = Array.from({ length: 90 }, (_, i) => new THREE.Vector3(Math.cos(i * 0.7) * 0.05, 0.28 + i * 0.005, Math.sin(i * 0.7) * 0.05));
  add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(coil), 260, 0.012, 6), materials.steel, [0, 0, 0.18], undefined, group);

  // Desk: two levers, a big red button and small lamps
  const desk = new THREE.Group();
  desk.position.set(0, 0.98, 0.1);
  desk.rotation.x = 0.3;
  group.add(desk);
  box([1.16, 0.12, 0.44], materials.dark, [0, 0, 0], undefined, desk);
  box([1.08, 0.02, 0.36], materials.petrol, [0, 0.065, 0], undefined, desk);
  for (const [side, tilt] of [[-1, 0.25], [1, -0.12]]) {
    const lever = new THREE.Group();
    lever.position.set(side * 0.36, 0.07, 0.02);
    lever.rotation.set(tilt, 0, side * 0.12);
    desk.add(lever);
    add(new THREE.CylinderGeometry(0.035, 0.075, 0.07, 20), materials.dark, [0, 0.03, 0], undefined, lever);
    pipe(0.014, 0.18, materials.steel, [0, 0.14, 0], undefined, lever);
    add(new THREE.CapsuleGeometry(0.03, 0.05, 6, 16), materials.orange, [0, 0.25, 0], undefined, lever);
  }
  pipe(0.085, 0.03, materials.hazard, [0, 0.085, 0.03], undefined, desk);
  const red = new THREE.MeshStandardMaterial({ color: 0xc22a1c, roughness: 0.35 });
  add(new THREE.CylinderGeometry(0.06, 0.05, 0.05, 28), red, [0, 0.12, 0.03], undefined, desk);
  for (let i = 0; i < 4; i++) lamp(new THREE.BoxGeometry(0.03, 0.012, 0.03), COLORS.amber, [-0.12 + i * 0.08, 0.08, -0.12], undefined, desk);

  // Screen with cut corners, that hangs from the cage
  const monitor = new THREE.Group();
  monitor.position.set(0, 1.55, 0.05);
  monitor.rotation.x = -0.14;
  group.add(monitor);
  const [halfX, halfY, cut] = [0.56, 0.35, 0.1];
  const outline = [[halfX, halfY - cut], [halfX - cut, halfY], [cut - halfX, halfY], [-halfX, halfY - cut], [-halfX, cut - halfY], [cut - halfX, -halfY], [halfX - cut, -halfY], [halfX, cut - halfY]];
  const frame = new THREE.Shape(outline.map((point) => new THREE.Vector2(...point)));
  add(new THREE.ExtrudeGeometry(frame, { depth: 0.12, bevelEnabled: false }), materials.dark, [0, 0, -0.08], undefined, monitor);
  for (const side of [-1, 1]) {
    box([0.05, 0.4, 0.17], materials.orange, [side * 0.565, 0, -0.02], undefined, monitor);
    pipe(0.016, 0.24, materials.steel, [side * 0.35, 0.42, -0.06], undefined, monitor);
  }
  const screen = add(
    new THREE.PlaneGeometry(0.96, 0.56),
    new THREE.MeshBasicMaterial({ toneMapped: false }),
    [0, 0, 0.046],
    undefined,
    monitor,
  );
  screen.castShadow = false;

  box([1.1, 0.24, 0.05], materials.dark, [0, 2.2, -0.08], undefined, group);
  label(sign, [1.02, 0.18], [0, 2.2, -0.052], undefined, { background: '#f4c542' }, group);
  pipe(0.07, 0.06, materials.dark, [0, 2.35, -0.08], undefined, group);
  const bulb = lamp(new THREE.SphereGeometry(0.065, 20, 14), COLORS.red, [0, 2.41, -0.08], undefined, group);
  const halo = glow(COLORS.red, 0.9, [0, 2.41, -0.05]);
  group.add(halo);

  if (turn === 0) block(x, z, 1.3, 0.7);
  else block(x, z, 0.7, 1.3);

  return {
    group,
    // State: "off", "broken" or "repaired".
    setState(state) {
      screen.material.map?.dispose();
      screen.material.map = createCargoScreenTexture(title, state);
      screen.material.needsUpdate = true;
      bulb.material.color.set(LAMP_COLORS[state]);
      halo.material.color.set(LAMP_COLORS[state]);
    },
  };
}
