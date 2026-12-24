import * as THREE from 'three';
import { COLORS } from './builder.js';
import { createSpray } from './effects.js';

const HOT = new THREE.Color(0xff5a1f);
const WARM = new THREE.Color(0x9a4dff); // between hot and cold
const COLD = new THREE.Color(0x4fc3ff);
export const RAIL = 2.3; // radius
export const WELL = { radius: 3.6, depth: 9 }; // the hole under the glass floor
const RODS = 5;
const TOP = 4.2; // where the plasma goes into the crown
const HALF_TURN = Math.PI / 2;
const WELL_RINGS = 6;

// The reactor of the ship, in the middle of its room: a column of plasma held by magnets, its fuel rods in front,
// and the pipes of the four coolant tanks. The first rod is number 0.
export function createCore(builder, group, colliders, energy, centerZ) {
  const { add, box, pipe, lamp, glow, label, materials } = builder;
  // For what gives light, and for what would cover the light too much: no shadows.
  const shine = (geometry, material, position, rotation, parent) => {
    const mesh = add(geometry, material, position, rotation, parent);
    mesh.castShadow = false;
    return mesh;
  };

  // Plasma inside a glass tube. It goes on under the floor.
  const plasma = energy.createPlasma(HOT);
  shine(new THREE.CylinderGeometry(0.72, 0.72, TOP + WELL.depth, 48, 1, true), plasma, [0, (TOP - WELL.depth) / 2, 0]);
  add(new THREE.CylinderGeometry(0.95, 0.95, TOP, 40, 1, true), materials.glass, [0, TOP / 2, 0]);
  const halo = glow(HOT, 6.5, [0, 2.4, 0]);
  const light = new THREE.PointLight(HOT, 60);
  light.position.set(0, 2.5, 0);
  light.castShadow = true;
  light.shadow.mapSize.set(1024, 1024);
  light.shadow.bias = -0.002;
  light.shadow.normalBias = 0.03;
  group.add(light);

  // Base and crown
  pipe(2, 0.32, materials.petrol, [0, 0.16, 0]);
  pipe(1.82, 0.2, materials.steel, [0, 0.42, 0]);
  const baseRing = lamp(new THREE.TorusGeometry(1.92, 0.035, 8, 64), HOT, [0, 0.36, 0], [HALF_TURN, 0, 0]);
  pipe(1.92, 0.34, materials.petrol, [0, TOP + 0.17, 0]);
  pipe(1.3, 0.42, materials.steel, [0, TOP + 0.55, 0]);
  add(new THREE.SphereGeometry(1.1, 32, 12, 0, Math.PI * 2, 0, HALF_TURN), materials.petrol, [0, TOP + 0.76, 0]).scale.y = 0.5;
  const crownRing = lamp(new THREE.TorusGeometry(1.93, 0.035, 8, 64), HOT, [0, TOP + 0.06, 0], [HALF_TURN, 0, 0]);

  // Magnets: three fixed rings, and two that turn between them.
  for (const y of [0.95, 2.35, 3.75]) {
    shine(new THREE.TorusGeometry(1.03, 0.075, 12, 48), materials.steel, [0, y, 0], [HALF_TURN, 0, 0]);
  }
  const spinningRings = [1.65, 3.05].map((y) => {
    const ring = new THREE.Group();
    ring.position.y = y;
    group.add(ring);
    for (let i = 0; i < 8; i++) {
      const angle = (i / 8) * Math.PI * 2;
      const place = [Math.sin(angle) * 1.12, 0, Math.cos(angle) * 1.12];
      box([0.42, 0.3, 0.16], materials.orange, place, [0, angle, 0], ring).castShadow = false;
      box([0.2, 0.18, 0.18], materials.dark, place, [0, angle, 0], ring).castShadow = false;
    }
    shine(new THREE.TorusGeometry(1.06, 0.03, 8, 48), materials.steel, [0, 0, 0], [HALF_TURN, 0, 0], ring);
    return ring;
  });
  for (const angle of [Math.PI - 0.8, Math.PI, Math.PI + 0.8]) {
    pipe(0.09, TOP, materials.steel, [Math.sin(angle) * 1.62, TOP / 2, Math.cos(angle) * 1.62]);
  }

  // Rail
  add(new THREE.TorusGeometry(RAIL - 0.1, 0.04, 10, 64), materials.orange, [0, 1, 0], [HALF_TURN, 0, 0]);
  for (let i = 0; i < 12; i++) {
    const angle = ((i + 0.5) / 12) * Math.PI * 2;
    pipe(0.03, 1, materials.steel, [Math.sin(angle) * (RAIL - 0.1), 0.5, Math.cos(angle) * (RAIL - 0.1)]);
  }
  colliders.push({ x: 0, z: centerZ, radius: RAIL });

  // Fuel rods: a number in the socket, and a tube of light
  const rods = Array.from({ length: RODS }, (_, i) => {
    const angle = (i - 2) * 0.48;
    const [x, z] = [Math.sin(angle) * 1.56, Math.cos(angle) * 1.56];
    pipe(0.17, 0.85, materials.dark, [x, 0.92, z]);
    pipe(0.19, 0.08, materials.steel, [x, 1.34, z]);
    label(String(i), [0.26, 0.26], [x + Math.sin(angle) * 0.18, 1.13, z + Math.cos(angle) * 0.18], [0, angle, 0], {
      background: '#f4c542',
    });
    const rod = new THREE.Group();
    rod.position.set(x, 0, z);
    group.add(rod);
    const material = energy.createFlow(COLORS.amber, 3);
    shine(new THREE.CylinderGeometry(0.1, 0.1, 2.5, 20), material, [0, 2.75, 0], undefined, rod);
    for (const y of [1.5, 3.95]) pipe(0.13, 0.14, materials.steel, [0, y, 0], undefined, rod);
    return { rod, color: material.uniforms.color.value };
  });

  // Four tanks in the corners send coolant to the crown.
  const coolant = energy.createFlow(0x1d4a5c, 2);
  const tankSprays = [];
  for (const angle of [1, 3, 5, 7].map((n) => (n * Math.PI) / 4)) {
    const arm = new THREE.Group();
    arm.rotation.y = angle;
    group.add(arm);
    pipe(0.52, 0.3, materials.dark, [0, 0.15, 5.2], undefined, arm);
    pipe(0.46, 2.3, materials.enamel, [0, 1.45, 5.2], undefined, arm);
    add(new THREE.SphereGeometry(0.46, 28, 12, 0, Math.PI * 2, 0, HALF_TURN), materials.enamel, [0, 2.6, 5.2], undefined, arm);
    for (const y of [0.55, 2.35]) pipe(0.475, 0.1, materials.petrol, [0, y, 5.2], undefined, arm);
    // Window that shows the coolant
    box([0.26, 1.3, 0.1], materials.dark, [0, 1.45, 4.76], undefined, arm);
    shine(new THREE.PlaneGeometry(0.14, 1.16), coolant, [0, 1.45, 4.705], [0, Math.PI, 0], arm);
    // Up, and then to the reactor
    pipe(0.1, 1.75, materials.steel, [0, 3.85, 5.2], undefined, arm);
    add(new THREE.SphereGeometry(0.17, 16, 12), materials.steel, [0, TOP + 0.5, 5.2], undefined, arm);
    pipe(0.1, 4.1, materials.steel, [0, TOP + 0.5, 3.2], [HALF_TURN, 0, 0], arm);
    shine(new THREE.CylinderGeometry(0.13, 0.13, 1.8, 20), coolant, [0, TOP + 0.5, 3.2], [-HALF_TURN, 0, 0], arm);
    for (const z of [2.25, 4.15]) pipe(0.19, 0.12, materials.orange, [0, TOP + 0.5, z], [HALF_TURN, 0, 0], arm);
    colliders.push({ x: Math.sin(angle) * 5.2, z: centerZ + Math.cos(angle) * 5.2, radius: 0.52 });
    tankSprays.push([Math.sin(angle) * 1.5, TOP, Math.cos(angle) * 1.5]);
  }
  const spray = createSpray(group, tankSprays, { fall: 3.6, size: 2 });

  // Rings of light that go up through the well
  const wellRings = Array.from({ length: WELL_RINGS }, () =>
    lamp(new THREE.TorusGeometry(WELL.radius - 0.25, 0.05, 8, 64), HOT, [0, 0, 0], [HALF_TURN, 0, 0]),
  );

  // The color of everything that shows how hot the reactor is
  const heatColor = new THREE.Color(HOT);

  function animate(time) {
    energy.setTime(time);
    spinningRings.forEach((ring, i) => (ring.rotation.y = time * (i ? -0.5 : 0.5)));
    wellRings.forEach((ring, i) => {
      const progress = (i / WELL_RINGS + time * 0.06) % 1;
      ring.position.y = (progress - 1) * WELL.depth - 0.35;
      // Darker when it is deeper
      ring.material.color.copy(heatColor).multiplyScalar(progress ** 2);
    });
  }
  animate(0);

  return {
    rods: RODS,
    animate,
    spray,
    // The last rod: from 0 (out of its place) to 1 (in its place)
    setLastRod(value) {
      const { rod, color } = rods.at(-1);
      rod.position.y = (1 - value) * 0.95;
      color.set(value === 1 ? COLORS.amber : COLORS.red);
    },
    // How many rods the meter already counted
    setCounted(count) {
      rods.forEach(({ color }, i) => i < count && color.set(COLORS.green));
    },
    // From 0 (hot) to 1 (cold)
    setCooling(value) {
      if (value < 0.5) heatColor.lerpColors(HOT, WARM, value * 2);
      else heatColor.lerpColors(WARM, COLD, value * 2 - 1);
      const others = [baseRing.material, crownRing.material, halo.material, light].map(({ color }) => color);
      for (const color of [plasma.uniforms.color.value, ...others]) color.copy(heatColor);
      if (value > 0) coolant.uniforms.color.value.copy(COLD);
    },
  };
}
