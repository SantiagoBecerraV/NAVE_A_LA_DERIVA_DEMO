import * as THREE from 'three';
import { COLORS } from './builder.js';

const CELLS = 4;
const OFF = 0x16292e;

// The robot of the workshop, made with simple shapes. It looks at +z and starts without energy.
export function createRobot({ box, pipe, lamp, materials }, group) {
  const robot = new THREE.Group();
  group.add(robot);

  // Wheels and body
  box([0.7, 0.3, 0.8], materials.dark, [0, 0.25, 0], undefined, robot);
  for (const side of [-1, 1]) box([0.26, 0.42, 1], materials.petrol, [side * 0.42, 0.21, 0], undefined, robot);
  pipe(0.15, 0.4, materials.steel, [0, 0.58, 0], undefined, robot);
  box([0.95, 0.75, 0.55], materials.enamel, [0, 1.12, 0], undefined, robot);

  // Battery on the chest: one light for each cell
  box([0.56, 0.3, 0.04], materials.dark, [0, 1.16, 0.28], undefined, robot);
  const cells = Array.from({ length: CELLS }, (_, i) =>
    lamp(new THREE.BoxGeometry(0.09, 0.2, 0.02), OFF, [(i - (CELLS - 1) / 2) * 0.125, 1.16, 0.305], undefined, robot),
  );

  const head = new THREE.Group();
  head.position.set(0, 1.52, 0);
  robot.add(head);
  pipe(0.08, 0.16, materials.steel, [0, 0.04, 0], undefined, head);
  box([0.58, 0.4, 0.44], materials.orange, [0, 0.3, 0], undefined, head);
  box([0.48, 0.2, 0.04], materials.dark, [0, 0.32, 0.22], undefined, head);
  const eyes = [-0.12, 0.12].map((x) => lamp(new THREE.SphereGeometry(0.055, 16, 12), OFF, [x, 0.32, 0.235], undefined, head));

  const hands = [];
  const arms = [-1, 1].map((side) => {
    const arm = new THREE.Group();
    arm.position.set(side * 0.58, 1.36, 0);
    robot.add(arm);
    pipe(0.12, 0.2, materials.orange, [0, 0, 0], [0, 0, Math.PI / 2], arm);
    box([0.15, 0.72, 0.15], materials.steel, [0, -0.36, 0], undefined, arm);
    box([0.24, 0.14, 0.24], materials.petrol, [0, -0.76, 0], undefined, arm);
    hands.push(lamp(new THREE.BoxGeometry(0.26, 0.03, 0.26), OFF, [0, -0.7, 0], undefined, arm));
    return arm;
  });

  // Angle in radians: 0 is down and a quarter of a turn is to the front.
  function setArms(angle) {
    for (const arm of arms) arm.rotation.x = -angle;
  }

  return {
    group: robot,
    setArms,
    // From 0 (off, with the head down) to 1 (all the battery)
    setCharge(value) {
      cells.forEach(({ material }, i) => material.color.set(value * CELLS >= i + 1 ? COLORS.green : OFF));
      for (const eye of eyes) eye.material.color.set(value > 0.5 ? COLORS.blue : OFF);
      head.rotation.x = 0.5 * (1 - value);
    },
    // Tries its arms: they go up and come back.
    setStrength(value) {
      setArms(Math.sin(value * Math.PI) * 2.6);
      for (const hand of hands) hand.material.color.set(value === 1 ? COLORS.green : value > 0 ? COLORS.amber : OFF);
    },
    setPose({ x, z, turn, arms: raised, lift }) {
      robot.position.set(x, 0, z);
      robot.rotation.y = turn;
      setArms((raised * Math.PI) / 2 + lift * 0.35);
    },
  };
}
