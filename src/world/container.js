// The containers of the cargo bay, the claw that carries them, and what holds them when they are a bridge.
import * as THREE from 'three';
import { COLORS } from './builder.js';
import { CARGO_LENGTH, CONTAINER } from './crane.js';
import { createSparks } from './effects.js';

const HALF_TURN = Math.PI / 2;
const RAIL_Y = 6.4;
const RAIL_X = 5.5;
const POCKET = { y: -0.63, z: 1.3 }; // where the claw holds the container
const ENDS = [-1, 1];

const createMovingGroup = (parent, x = 0, y = 0, z = 0) => {
  const group = new THREE.Group();
  group.userData.moves = true;
  group.position.set(x, y, z);
  parent.add(group);
  return group;
};

// Its origin is the middle of its top.
export function createContainer({ add, box, pipe, panel, label, materials }, group, { x, y, z }, turn, code, paint) {
  const { width, height, length } = CONTAINER;
  const container = createMovingGroup(group, x, y, z);
  container.rotation.set(0, turn, 0, 'ZXY'); // in this order, z and x are always angles of the room
  box([width - 0.06, height - 0.04, length - 0.06], paint, [0, -height / 2 - 0.02, 0], undefined, container);
  panel([width, length], materials.path, [0, 0, 0], [-HALF_TURN, 0, 0], container);
  label(code, [1.1, 0.55], [0, 0.012, 0], [-HALF_TURN, 0, 0], { background: '#f4c542' }, container);

  for (const side of ENDS) {
    // Frame and corners
    for (const top of [-0.07, 0.07 - height]) box([0.12, 0.12, length], materials.dark, [side * (width / 2 - 0.05), top, 0], undefined, container);
    for (const end of ENDS) {
      box([0.14, height, 0.14], materials.dark, [side * (width / 2 - 0.05), -height / 2, end * (length / 2 - 0.07)], undefined, container);
      for (const top of [-0.1, 0.1 - height]) box([0.2, 0.19, 0.2], materials.steel, [side * (width / 2 - 0.08), top, end * (length / 2 - 0.09)], undefined, container);
      box([0.05, 0.36, 0.56], materials.dark, [side * (width / 2 - 0.015), POCKET.y, end * POCKET.z], undefined, container);
    }
    // Folds of the metal, like in real containers
    for (let i = 0; i < 12; i++) {
      const along = -1.87 + i * 0.34;
      if (Math.abs(Math.abs(along) - POCKET.z) < 0.34) continue;
      add(new THREE.BoxGeometry(0.05, height - 0.3, 0.15), paint, [side * (width / 2 - 0.03), -height / 2, along], undefined, container);
    }
    box([0.04, 0.5, 0.95], materials.enamel, [side * (width / 2 + 0.005), -1.35, 0], undefined, container);
    label(code, [0.86, 0.42], [side * (width / 2 + 0.028), -1.35, 0], [0, side * HALF_TURN, 0], undefined, container);
  }
  // Doors at one end
  const front = length / 2 - 0.02;
  box([0.03, height - 0.3, 0.02], materials.dark, [0, -height / 2, front], undefined, container);
  for (const across of [-0.72, -0.3, 0.3, 0.72]) {
    pipe(0.022, height - 0.26, materials.steel, [across, -height / 2, front + 0.03], undefined, container);
    box([0.18, 0.05, 0.04], materials.orange, [across + 0.07, -1.05, front + 0.05], undefined, container);
  }
  return container;
}

// The girder goes along the room, the trolley goes from side to side, and the claw goes up and down.
export function createCrane({ add, box, pipe, panel, lamp, materials }, group) {
  for (const side of ENDS) {
    box([0.26, 0.32, CARGO_LENGTH], materials.petrol, [side * RAIL_X, RAIL_Y - 0.42, -CARGO_LENGTH / 2]);
    box([0.1, 0.08, CARGO_LENGTH], materials.steel, [side * RAIL_X, RAIL_Y - 0.23, -CARGO_LENGTH / 2]);
  }
  const girder = createMovingGroup(group);
  for (const side of ENDS) {
    box([RAIL_X * 2 + 0.4, 0.42, 0.16], materials.orange, [0, RAIL_Y, side * 0.42], undefined, girder);
    panel([RAIL_X * 2, 0.16], materials.hazard, [0, RAIL_Y, side * 0.505], [0, side === 1 ? 0 : Math.PI, 0], girder);
    box([0.5, 0.3, 1.3], materials.dark, [side * RAIL_X, RAIL_Y - 0.02, 0], undefined, girder);
  }
  const trolley = createMovingGroup(girder);
  box([1.1, 0.34, 1.2], materials.petrol, [0, RAIL_Y + 0.1, 0], undefined, trolley);
  box([0.7, 0.3, 0.6], materials.dark, [0, RAIL_Y - 0.3, 0], undefined, trolley);
  for (const side of ENDS) pipe(0.2, 0.12, materials.steel, [side * 0.24, RAIL_Y - 0.42, 0], [HALF_TURN, 0, 0], trolley);
  const cables = ENDS.flatMap((x) => ENDS.map((z) => {
    const cable = createMovingGroup(trolley, x * 0.24, 0, z * 0.2);
    pipe(0.018, 1, materials.steel, [0, 0, 0], undefined, cable);
    return cable;
  }));

  // The origin of the claw is the top of the container.
  const claw = createMovingGroup(trolley);
  box([0.85, 0.36, 1], materials.orange, [0, 0.82, 0], undefined, claw);
  box([0.5, 0.2, 0.62], materials.dark, [0, 1.06, 0], undefined, claw);
  for (const side of ENDS) pipe(0.17, 0.1, materials.steel, [side * 0.24, 1.12, 0], [HALF_TURN, 0, 0], claw);
  box([0.34, 0.26, POCKET.z * 2 + 0.5], materials.petrol, [0, 0.66, 0], undefined, claw);
  for (const end of ENDS) {
    box([0.62, 0.32, 0.34], materials.dark, [0, 0.64, end * POCKET.z], undefined, claw);
    lamp(new THREE.BoxGeometry(0.2, 0.06, 0.02), COLORS.amber, [0, 0.66, end * (POCKET.z + 0.26)], undefined, claw);
  }
  // Four fingers. Each one turns around its upper end, and has a tooth that enters the pocket.
  const fingers = ENDS.flatMap((side) => ENDS.map((end) => {
    const finger = createMovingGroup(claw, side * 0.3, 0.68, end * POCKET.z);
    const { width } = CONTAINER;
    const out = width / 2 + 0.13 - 0.3; // from the pivot to the lower part
    const bend = Math.atan2(0.12, out);
    pipe(0.09, 0.3, materials.steel, [0, 0, 0], [HALF_TURN, 0, 0], finger);
    box([Math.hypot(out, 0.12) + 0.12, 0.17, 0.2], materials.orange, [(side * out) / 2, -0.06, 0], [0, 0, -side * bend], finger);
    box([0.13, 1.1, 0.22], materials.orange, [side * (out + 0.02), -0.68, 0], undefined, finger);
    box([0.16, 0.14, 0.24], materials.steel, [side * (out - 0.09), POCKET.y - 0.68 + 0.03, 0], undefined, finger);
    // Its hydraulic piston
    const piston = Math.hypot(out - 0.16, 0.26);
    const lean = Math.atan2(out - 0.16, 0.26) * side;
    pipe(0.05, piston * 0.6, materials.dark, [side * 0.2, 0.17, 0], [0, 0, lean], finger);
    pipe(0.026, piston, materials.steel, [side * (out - 0.16) * 0.62, 0.08, 0], [0, 0, lean], finger);
    return { finger, side };
  }));

  return ({ x, y, z, turn, grip }) => {
    girder.position.z = z;
    trolley.position.x = x;
    claw.position.y = y;
    claw.rotation.y = turn;
    for (const { finger, side } of fingers) finger.rotation.z = side * 0.55 * (1 - grip);
    const [top, bottom] = [RAIL_Y - 0.42, y + 1.1];
    for (const cable of cables) {
      cable.scale.y = top - bottom;
      cable.position.y = (top + bottom) / 2;
    }
  };
}

const COLD = new THREE.Color(0x1c2527);
const HOT = new THREE.Color(0xffb35c);

// The two ends of a bridge. Each one has a gate that closes the way, two latches that hold the container and a line
// of hot metal between the container and the floor. "ends" are in the order of the way along the room or to the right.
export function createBridge({ box, panel, lamp, materials }, group, { to, turn }) {
  const bridge = new THREE.Group();
  bridge.position.set(to.x, 0, to.z);
  bridge.rotation.y = turn;
  group.add(bridge);
  const edge = CONTAINER.length / 2;

  const ends = ENDS.map((end) => {
    const gate = createMovingGroup(bridge, 0, 0, end * edge);
    box([CONTAINER.width, 0.3, 0.05], materials.dark, [0, 0.85, 0], undefined, gate);
    for (const face of ENDS) panel([CONTAINER.width, 0.26], materials.hazard, [0, 0.85, face * 0.028], [0, face === 1 ? 0 : Math.PI, 0], gate);

    const light = new THREE.MeshBasicMaterial({ color: COLORS.red });
    const arms = ENDS.map((side) => {
      const x = side * 0.93;
      box([0.3, 0.14, 0.4], materials.petrol, [x, 0.07, end * (edge + 0.26)], undefined, bridge);
      box([0.32, 0.03, 0.12], materials.hazard, [x, 0.145, end * (edge + 0.38)], undefined, bridge);
      lamp(new THREE.BoxGeometry(0.12, 0.04, 0.05), 0, [x, 0.16, end * (edge + 0.3)], undefined, bridge).material = light;
      const arm = createMovingGroup(bridge, x, 0.13, end * (edge + 0.14));
      box([0.17, 0.09, 0.56], materials.orange, [0, 0, -end * 0.24], undefined, arm);
      box([0.2, 0.14, 0.12], materials.steel, [0, -0.04, -end * 0.48], undefined, arm);
      return arm;
    });
    const seam = lamp(new THREE.BoxGeometry(1.5, 0.014, 0.05), 0, [0, 0.008, end * edge], undefined, bridge);
    const sparks = createSparks(bridge, [0, 0.06, end * edge], -30);
    let time = null; // seconds since the last weld or break

    return {
      setGate: (value) => (gate.position.y = -1.1 * value),
      // 0 is open and 1 holds the container.
      setLatch(value, second = value) {
        [value, second].forEach((hold, i) => (arms[i].rotation.x = end * 1.9 * (1 - hold)));
        light.color.set(value === 1 && second === 1 ? COLORS.green : COLORS.red);
      },
      startSparks: () => (time = 0),
      update(seconds) {
        if (time === null) return;
        time += seconds;
        sparks(time);
        seam.material.color.lerpColors(COLD, HOT, time < 1.2 ? Math.min(1, time * 8) : Math.max(0.1, Math.exp((1.2 - time) * 0.8)));
      },
    };
  });

  for (const { setLatch } of ends) setLatch(0);
  return ends;
}
