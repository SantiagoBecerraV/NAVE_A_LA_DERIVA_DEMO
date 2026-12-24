import * as THREE from 'three';
import { COLORS } from './builder.js';
import { LOAD_LIFT, LOAD_REACH } from './route.js';

const OFF = 0x16292e;
const HALF_TURN = Math.PI / 2;
const WAIST = 1.42; // height of the point that joins the body and the legs
const HANGING = 0.75; // how much higher the body hangs before that
const SHOULDER = { x: 0.8, y: 0.84 }; // from the waist
const UPPER_ARM = 0.44;
const FOREARM = 0.6; // with the hand
const APART = 0.95; // meters between each shoulder and its arm at the start
export const HANDLE = { x: SHOULDER.x, y: 1.5 }; // where the robot holds the load
export const LOAD_DEPTH = 1.2;

const { clamp, lerp, smoothstep } = THREE.MathUtils;

// A thick plate with soft edges. The points are the right half of its outline, from bottom to top.
function createArmor(points, depth) {
  const right = points.map(([x, y]) => new THREE.Vector2(x, y));
  const left = points.map(([x, y]) => new THREE.Vector2(-x, y)).reverse();
  const bevel = 0.035;
  return new THREE.ExtrudeGeometry(new THREE.Shape([...right, ...left]), {
    depth: depth - bevel * 2,
    bevelSize: bevel,
    bevelThickness: bevel,
    bevelSegments: 2,
  }).translate(0, 0, bevel - depth / 2);
}

function createGroup(parent, x, y, z) {
  const group = new THREE.Group();
  group.position.set(x, y, z);
  parent.add(group);
  return group;
}

// A helmet with a visor. The shelf has more of them.
export function createHelmet({ add, box, pipe, lamp, materials }, parent, [x, y, z], paint = materials.enamel) {
  const head = createGroup(parent, x, y, z);
  const outline = [[0.13, 0], [0.22, 0.12], [0.23, 0.3], [0.13, 0.42]];
  add(createArmor(outline, 0.42), paint, [0, 0, 0], undefined, head);
  box([0.38, 0.13, 0.06], materials.dark, [0, 0.22, 0.2], undefined, head);
  const visor = lamp(new THREE.BoxGeometry(0.31, 0.05, 0.02), OFF, [0, 0.225, 0.232], undefined, head);
  box([0.4, 0.07, 0.12], materials.orange, [0, 0.32, 0.18], [0.35, 0, 0], head); // brow
  box([0.06, 0.14, 0.4], materials.orange, [0, 0.42, -0.03], undefined, head); // crest
  for (const side of [-1, 1]) {
    pipe(0.085, 0.07, materials.steel, [side * 0.25, 0.2, 0], [0, 0, HALF_TURN], head);
    box([0.025, 0.3, 0.07], materials.dark, [side * 0.27, 0.36, -0.05], [-0.25, 0, 0], head);
  }
  return { head, visor };
}

// One arm that hangs from its shoulder. There is another one on the wall.
export function createArm({ add, box, pipe, lamp, materials }, parent, [x, y, z], side) {
  const arm = createGroup(parent, x, y, z);
  // Big round shoulder armor
  const dome = new THREE.SphereGeometry(0.3, 28, 12, 0, Math.PI * 2, 0, HALF_TURN);
  add(dome, materials.enamel, [side * 0.05, -0.04, 0], [0, 0, -side * 0.35], arm);
  add(new THREE.TorusGeometry(0.29, 0.03, 8, 32), materials.orange, [side * 0.05, -0.04, 0], [HALF_TURN, side * 0.35, 0], arm);

  const shoulder = createGroup(arm, 0, 0, 0);
  pipe(0.15, 0.22, materials.dark, [0, 0, 0], [0, 0, HALF_TURN], shoulder);
  pipe(0.085, UPPER_ARM, materials.steel, [0, -UPPER_ARM / 2, 0], undefined, shoulder);
  box([0.2, 0.2, 0.22], materials.petrol, [0, -0.24, 0], undefined, shoulder);

  const elbow = createGroup(shoulder, 0, -UPPER_ARM, 0);
  pipe(0.12, 0.2, materials.dark, [0, 0, 0], [0, 0, HALF_TURN], elbow);
  const outline = [[0.1, -0.44], [0.16, -0.36], [0.17, -0.12], [0.1, -0.03]];
  add(createArmor(outline, 0.32), materials.enamel, [0, 0, 0], undefined, elbow);
  box([0.05, 0.3, 0.2], materials.orange, [side * 0.18, -0.24, 0], undefined, elbow);
  const light = lamp(new THREE.BoxGeometry(0.12, 0.2, 0.02), OFF, [0, -0.22, 0.165], undefined, elbow);
  // Hand with three fingers
  box([0.2, 0.14, 0.2], materials.dark, [0, -0.5, 0], undefined, elbow);
  for (const finger of [-1, 0, 1]) box([0.05, 0.16, 0.07], materials.steel, [finger * 0.07, -FOREARM, 0.07], [0.25, 0, 0], elbow);
  box([0.07, 0.13, 0.06], materials.steel, [-side * 0.08, -FOREARM + 0.02, -0.07], [-0.3, 0, 0], elbow);

  return {
    arm,
    light,
    // Bends the shoulder and the elbow until the hand is this many meters to the front and down.
    reach(front, down) {
      const distance = clamp(Math.hypot(front, down), 0.3, UPPER_ARM + FOREARM - 0.001);
      // Law of cosines: the angles of a triangle from its three sides
      const getAngle = (a, b, opposite) => Math.acos(clamp((a * a + b * b - opposite * opposite) / (2 * a * b), -1, 1));
      shoulder.rotation.x = getAngle(UPPER_ARM, distance, FOREARM) - Math.atan2(front, down);
      elbow.rotation.x = getAngle(UPPER_ARM, FOREARM, distance) - Math.PI;
    },
  };
}

function createLeg({ add, box, pipe, materials }, parent, side) {
  const thigh = createGroup(parent, side * 0.25, 1.12, 0);
  pipe(0.15, 0.2, materials.dark, [0, 0, 0], [0, 0, HALF_TURN], thigh);
  add(createArmor([[0.09, -0.46], [0.15, -0.3], [0.15, -0.1], [0.1, -0.04]], 0.32), materials.enamel, [0, 0, 0], undefined, thigh);
  const shin = createGroup(thigh, 0, -0.5, 0);
  pipe(0.12, 0.24, materials.dark, [0, 0, 0], [0, 0, HALF_TURN], shin);
  box([0.2, 0.18, 0.1], materials.orange, [0, 0.01, 0.15], undefined, shin); // knee
  add(createArmor([[0.12, -0.5], [0.18, -0.36], [0.17, -0.14], [0.1, -0.06]], 0.36), materials.enamel, [0, 0, 0], undefined, shin);
  box([0.12, 0.26, 0.03], materials.petrol, [0, -0.28, 0.185], undefined, shin);
  const foot = createGroup(shin, 0, -0.52, 0);
  box([0.34, 0.12, 0.62], materials.petrol, [0, -0.04, 0.06], undefined, foot);
  box([0.3, 0.08, 0.2], materials.orange, [0, 0.02, 0.24], undefined, foot);

  // Swing goes from -1 (back) to 1 (front), and crouch from 0 to 1.
  return function bend(swing, crouch) {
    thigh.rotation.x = -crouch * 0.5 - swing * 0.42;
    shin.rotation.x = crouch + Math.max(0, -swing) * 0.5;
    foot.rotation.x = -thigh.rotation.x - shin.rotation.x;
  };
}

// The robot of the workshop. It starts in pieces: the legs stand on the floor, the body hangs above
// them without energy, and the arms are at both sides. It looks at +z.
export function createRobot(builder, group, energy, charger) {
  const { add, box, pipe, lamp, glow, materials } = builder;
  const robot = createGroup(group, 0, 0, 0);

  // Legs
  const lower = createGroup(robot, 0, 0, 0);
  const legs = [-1, 1].map((side) => createLeg(builder, lower, side));
  box([0.62, 0.22, 0.42], materials.petrol, [0, 1.2, 0], undefined, lower);
  add(createArmor([[0.06, 0], [0.16, 0.12], [0.16, 0.24]], 0.08), materials.orange, [0, 1.06, 0.23], undefined, lower);
  pipe(0.19, 0.08, materials.steel, [0, 1.34, 0], undefined, lower);
  const joint = lamp(new THREE.CylinderGeometry(0.15, 0.15, 0.03, 32), COLORS.amber, [0, 1.39, 0], undefined, lower);

  // Body
  const upper = createGroup(robot, 0, WAIST + HANGING, 0);
  pipe(0.13, 0.3, materials.steel, [0, 0.1, 0], undefined, upper);
  for (const y of [0.16, 0.27]) box([0.5 + y * 0.3, 0.09, 0.34], materials.dark, [0, y, 0], undefined, upper);
  add(createArmor([[0.3, 0.32], [0.55, 0.5], [0.6, 0.88], [0.36, 1.02]], 0.5), materials.enamel, [0, 0, 0], undefined, upper);
  box([0.5, 0.46, 0.2], materials.petrol, [0, 0.72, -0.32], undefined, upper); // backpack
  for (const side of [-1, 1]) {
    pipe(0.07, 0.4, materials.steel, [side * 0.16, 0.72, -0.44], undefined, upper);
    add(new THREE.TorusGeometry(0.07, 0.02, 8, 20), materials.steel, [side * 0.32, 1.06, 0], undefined, upper); // for the chains
    pipe(0.12, 0.12, materials.dark, [side * 0.63, SHOULDER.y, 0], [0, 0, HALF_TURN], upper);
  }
  // The place of the battery, with a door at each side
  pipe(0.21, 0.06, materials.steel, [0, 0.7, 0.25], [HALF_TURN, 0, 0], upper);
  pipe(0.17, 0.07, materials.dark, [0, 0.7, 0.25], [HALF_TURN, 0, 0], upper);
  const doors = [-1, 1].map((side) => {
    const door = createGroup(upper, side * 0.5, 0.7, 0.28);
    box([0.32, 0.36, 0.06], materials.enamel, [-side * 0.16, 0, 0], undefined, door);
    box([0.07, 0.38, 0.07], materials.orange, [-side * 0.3, 0, 0], undefined, door);
    return { door, side };
  });

  pipe(0.09, 0.2, materials.steel, [0, 1.06, 0], undefined, upper);
  const { head, visor } = createHelmet(builder, upper, [0, 1.12, 0]);

  const battery = createGroup(upper, 0, 0, 0);
  const cell = energy.createFlow(COLORS.blue, 1);
  add(new THREE.CylinderGeometry(0.115, 0.115, 0.26, 28), cell, [0, 0, 0], undefined, battery).castShadow = false;
  for (const y of [-0.15, 0.15]) pipe(0.135, 0.05, materials.steel, [0, y, 0], undefined, battery);
  const face = lamp(new THREE.CircleGeometry(0.1, 28), OFF, [0, 0.177, 0], [-HALF_TURN, 0, 0], battery);
  const halo = glow(COLORS.blue, 1.3, [0, 0.7, 0.4]);
  upper.add(halo);

  const arms = [-1, 1].map((side) => createArm(builder, upper, [0, 0, 0], side));

  let sway = 1; // only a body without energy moves with the chains

  // The first repair: the battery flies to the chest, the doors close and the robot wakes up.
  function setCharge(value) {
    const fly = smoothstep(value, 0, 0.45);
    const enter = smoothstep(value, 0.45, 0.65);
    const awake = smoothstep(value, 0.8, 1);
    battery.position.set(
      lerp(charger.x, 0, fly),
      lerp(charger.y - WAIST - HANGING, 0.7, fly) + Math.sin(fly * Math.PI) * 0.3,
      lerp(lerp(charger.z, 0.75, fly), 0.14, enter),
    );
    battery.rotation.x = fly * HALF_TURN;
    for (const { door, side } of doors) door.rotation.y = side * 1.9 * (1 - smoothstep(value, 0.65, 0.8));
    face.material.color.set(value > 0.65 ? 0xd8f3ff : OFF);
    halo.material.opacity = awake;
    visor.material.color.set(OFF).lerp(new THREE.Color(COLORS.blue), awake);
    head.rotation.x = 0.6 * (1 - awake);
    upper.rotation.x = 0.1 * (1 - awake);
    sway = 1 - awake;
  }

  // The second one: the arms get to the shoulders, and the robot tries them. Returns how far they are.
  function setArms(value) {
    const apart = APART * (1 - smoothstep(value, 0, 0.4));
    arms.forEach(({ arm, light, reach }, i) => {
      arm.position.set((i ? 1 : -1) * (SHOULDER.x + apart), SHOULDER.y, 0);
      light.material.color.set(value >= 0.42 ? COLORS.blue : value > 0 ? COLORS.amber : OFF);
      const raise = smoothstep(value, 0.5, 0.72) * (1 - smoothstep(value, 0.8, 1));
      reach(lerp(0.12, 0.55, raise), lerp(0.98, -0.35, raise));
    });
    return apart;
  }

  // The third one: the body goes down to its legs, and the robot walks.
  function setPose({ x, z, turn, dock, arms: grab, lift, swing }) {
    robot.position.set(x, 0, z);
    robot.rotation.y = turn;
    // It bends its knees to take the load, and a bit less while it walks with it.
    const crouch = grab * (1 - 0.55 * lift);
    legs[0](swing, crouch);
    legs[1](-swing, crouch);
    const down = 1.02 * (1 - Math.cos(crouch * 0.5)) + Math.abs(swing) * 0.05;
    lower.position.y = -down;
    upper.position.y = WAIST + HANGING * (1 - dock) - down;
    joint.material.color.set(dock === 1 ? COLORS.blue : COLORS.amber);
    if (dock === 0) return;
    const shoulderHeight = upper.position.y + SHOULDER.y;
    arms.forEach(({ reach }, i) => {
      const walk = (i ? 1 : -1) * swing * 0.25 * (1 - grab);
      reach(
        lerp(0.12 + walk, LOAD_REACH - LOAD_DEPTH / 2 - 0.1, grab),
        lerp(0.98, shoulderHeight - HANDLE.y - lift * LOAD_LIFT, grab),
      );
    });
  }

  return {
    robot,
    setCharge,
    setArms,
    setPose,
    // Movement that is only decoration
    animate(time) {
      upper.rotation.z = Math.sin(time * 0.9) * 0.025 * sway;
      halo.scale.setScalar(1.3 + Math.sin(time * 2.2) * 0.12);
    },
  };
}
