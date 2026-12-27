// The hallways after each room. Each one has its own shape, light and way to clean the player.
import * as THREE from 'three';
import { bridgeDoor } from './bridgeDoor.js';
import { COLORS } from './builder.js';
import { createContainer } from './container.js';
import { createImpact } from './impact.js';
import { createNoRunningTexture } from './textures.js';
import { getPlace } from './tunnel.js';

const HALF_TURN = Math.PI / 2;
const FAN_SPEED = 9; // radians per second
const SIGN = { depth: 2.6, y: 2.36, width: 1.6, height: 0.5 };
const NOZZLE_LIGHT = new THREE.MeshBasicMaterial({ color: COLORS.blue });

// A nozzle that points down. Turn it around z to point it to another side.
function addNozzle({ add, pipe, materials }, parent, [x, y, z], turn = 0) {
  const nozzle = new THREE.Group();
  nozzle.position.set(x, y, z);
  nozzle.rotation.z = turn;
  parent.add(nozzle);
  pipe(0.085, 0.035, materials.dark, [0, 0, 0], undefined, nozzle); // plate on the wall
  pipe(0.045, 0.12, materials.steel, [0, -0.06, 0], undefined, nozzle);
  add(new THREE.TorusGeometry(0.052, 0.016, 8, 20), materials.orange, [0, -0.09, 0], [HALF_TURN, 0, 0], nozzle);
  add(new THREE.CylinderGeometry(0.045, 0.1, 0.09, 24, 1, true), materials.steel, [0, -0.16, 0], undefined, nozzle);
  pipe(0.088, 0.01, materials.dark, [0, -0.195, 0], undefined, nozzle);
  add(new THREE.TorusGeometry(0.095, 0.011, 8, 28), NOZZLE_LIGHT, [0, -0.205, 0], [HALF_TURN, 0, 0], nozzle);
  // The small holes where the steam comes out
  for (let i = 0; i < 6; i++) {
    const angle = (i / 6) * Math.PI * 2;
    pipe(0.013, 0.012, materials.steel, [Math.cos(angle) * 0.052, -0.198, Math.sin(angle) * 0.052], undefined, nozzle);
  }
  return nozzle;
}

// Straight pipes from point to point, with a ball at each corner
function addPipeLine({ add, materials }, parent, points, radius) {
  const corners = points.map(([x, y]) => new THREE.Vector3(x, y, 0));
  corners.forEach((corner, i) => {
    add(new THREE.SphereGeometry(radius * 1.35, 16, 12), materials.orange, corner.toArray(), undefined, parent);
    if (i === 0) return;
    const line = new THREE.LineCurve3(corners[i - 1], corner);
    add(new THREE.TubeGeometry(line, 1, radius, 14), materials.steel, [0, 0, 0], undefined, parent);
  });
}

// From level 1 to 2: a short clean room, with two arches of pipes and two big fans that take the steam out.
function buildShower({ builder, group, tunnel, startZ }) {
  const { add, box, pipe, lamp, materials } = builder;
  tunnel.addShell({ floor: materials.path, wall: materials.hull, ceiling: materials.ceiling });
  for (const depth of [0.12, 1.5, 2.88]) tunnel.addRib(depth, 0.09, 0.16, materials.petrol);
  for (const side of [-1, 1]) {
    lamp(new THREE.BoxGeometry(0.03, 0.05, 2.7), COLORS.blue, [side * 1.27, 1.98, startZ - 1.5]);
    lamp(new THREE.BoxGeometry(0.04, 0.03, 2.7), COLORS.blue, [side * 1.05, 0.09, startZ - 1.5], [0, 0, side * 0.86]);
  }

  // The floor has a drain for the water.
  box([1.1, 0.02, 2.3], materials.dark, [0, 0.012, startZ - 1.5]);
  for (let i = 0; i < 15; i++) box([1, 0.03, 0.05], materials.steel, [0, 0.03, startZ - 0.45 - i * 0.15]);

  const nozzles = [];
  for (const depth of [0.8, 2.2]) {
    const arch = tunnel.addPlace(group, depth);
    addPipeLine(builder, arch, [[-1.2, 0.5], [-1.2, 2.08], [-0.8, 2.58], [0.8, 2.58], [1.2, 2.08], [1.2, 0.5]], 0.045);
    addNozzle(builder, arch, [0, 2.54, 0]);
    nozzles.push([0, 2.33, startZ - depth, 0, -2]);
    for (const side of [-1, 1]) {
      box([0.1, 0.16, 0.16], materials.petrol, [side * 1.25, 0.5, 0], undefined, arch);
      addNozzle(builder, arch, [side * 1, 2.3, 0], -side * 0.85);
      nozzles.push([side * 0.85, 2.16, startZ - depth, -side * 0.5, -1.8]);
    }
  }

  const fans = [-1, 1].map((side) => {
    const wall = new THREE.Group();
    wall.position.set(side * 1.29, 1.2, startZ - 1.5);
    wall.rotation.y = -side * HALF_TURN;
    group.add(wall);
    pipe(0.42, 0.03, materials.dark, [0, 0, 0.09], [HALF_TURN, 0, 0], wall);
    add(new THREE.TorusGeometry(0.42, 0.05, 12, 48), materials.orange, [0, 0, 0.11], undefined, wall);
    const fan = new THREE.Group();
    fan.userData.moves = true;
    fan.position.z = 0.12;
    wall.add(fan);
    pipe(0.08, 0.05, materials.steel, [0, 0, 0], [HALF_TURN, 0, 0], fan);
    for (let i = 0; i < 6; i++) {
      const blade = new THREE.Group();
      blade.rotation.z = (i / 6) * Math.PI * 2;
      fan.add(blade);
      box([0.13, 0.28, 0.015], materials.steel, [0, 0.21, 0], [0, 0.5, 0], blade);
    }
    for (const y of [-0.2, 0, 0.2]) box([0.8 - Math.abs(y), 0.025, 0.02], materials.petrol, [0, y, 0.17], undefined, wall);
    return fan;
  });

  return {
    nozzles,
    update(seconds, { isSpraying }) {
      if (isSpraying) for (const fan of fans) fan.rotation.z += seconds * FAN_SPEED;
    },
  };
}

// From level 2 to 3: a long hallway with two bends and a window. Something hits the ship when the player walks by.
function buildBends({ builder, group, tunnel, hallway, startZ, space, play }) {
  const { add, box, pipe, lamp, materials } = builder;
  const { length, window, outline } = hallway;
  tunnel.addShell({ floor: materials.path, wall: materials.hull, ceiling: materials.ceiling }, window);
  for (let depth = 0.1; depth < length; depth += 1.7) {
    const isAtWindow = depth > window.from - 0.1 && depth < window.to + 0.1;
    if (!isAtWindow) tunnel.addRib(depth, 0.1, 0.18, materials.petrol);
  }

  const lamps = [-1, 1].map((side) => {
    tunnel.sweepPipe(side * 1.31, 0.98, 0.03, materials.orange); // handrail
    const strip = side === 1 ? [[1.02, 2.56], [0.95, 2.62]] : [[-0.95, 2.62], [-1.02, 2.56]];
    return tunnel.sweep(strip, new THREE.MeshBasicMaterial({ color: COLORS.amber }));
  });
  for (const [x, y, radius, material] of [[-0.62, 2.62, 0.05, 'steel'], [-0.48, 2.64, 0.03, 'orange'], [0.6, 2.62, 0.06, 'petrol'], [0.45, 2.64, 0.025, 'dark']]) {
    tunnel.sweepPipe(x, y, radius, materials[material]);
  }
  for (const x of [-0.98, 0.94]) tunnel.sweep([[x, 0.008], [x + 0.04, 0.008]], materials.orange);

  // The sign hangs from the ceiling. It looks at the door and not along the bend, so it is easy to read from the entry.
  const { x: signX, z: signZ } = getPlace(SIGN.depth, 0, hallway);
  box([SIGN.width + 0.06, SIGN.height + 0.06, 0.04], materials.dark, [signX, SIGN.y, signZ]);
  const signMaterial = new THREE.MeshStandardMaterial({ map: createNoRunningTexture(), roughness: 0.6 });
  add(new THREE.PlaneGeometry(SIGN.width, SIGN.height), signMaterial, [signX, SIGN.y, signZ + 0.025]);
  for (const side of [-1, 1]) pipe(0.015, 0.12, materials.steel, [signX + side * 0.6, SIGN.y + 0.32, signZ]);

  // Window
  const [low, high] = [outline[window.part], outline[window.part + 1]];
  tunnel.sweep([low, high], materials.glass, window.from, window.to);
  for (const [x, y] of [low, high]) tunnel.sweepPipe(x, y, 0.06, materials.steel, window.from, window.to);
  const middle = [(low[0] + high[0]) / 2, (low[1] + high[1]) / 2];
  const lean = Math.atan2(low[0] - high[0], high[1] - low[1]);
  for (const depth of [window.from, window.to]) {
    box([0.16, 1.24, 0.14], materials.petrol, [...middle, 0], [0, 0, lean], tunnel.addPlace(group, depth));
  }

  // Two columns at each side of the last part, with nozzles that point to the middle
  const nozzles = [];
  for (const depth of [length - 2.4, length - 0.9]) {
    const place = tunnel.addPlace(group, depth);
    for (const side of [-1, 1]) {
      box([0.16, 2.2, 0.42], materials.enamel, [side * 1.27, 1.1, 0], undefined, place);
      box([0.05, 1.9, 0.08], materials.orange, [side * 1.18, 1.1, 0.12], undefined, place);
      lamp(new THREE.BoxGeometry(0.02, 1.9, 0.03), COLORS.blue, [side * 1.185, 1.1, -0.14], undefined, place);
      for (const y of [0.75, 1.75]) {
        addNozzle(builder, place, [side * 1.19, y, 0], -side * HALF_TURN);
        nozzles.push([side * 0.97, y, startZ - depth, -side * 0.85, -0.3]);
      }
    }
  }

  const impact = createImpact({ builder, group, tunnel, hallway, middle, lean, lamps, space, play });
  return { nozzles, update: impact.update, getShock: impact.getShock, light: impact.light };
}

// Moves something with nozzles to the exit and back while the steam is on. It takes four seconds.
function createWasher(washer, nozzles, { startZ, length, chamber }) {
  let washed = 0; // seconds
  function move() {
    const way = (1 - Math.cos((washed * Math.PI) / 2)) / 2;
    washer.position.z = startZ - (length - chamber + 0.35) - way * (chamber - 0.8);
    for (const nozzle of nozzles) nozzle[2] = washer.position.z;
  }
  move();
  return (seconds) => {
    washed += seconds;
    move();
  };
}

// From level 3 to 4: a round tunnel for cargo. Its rings turn on one after another in front of the player.
function buildTube({ builder, group, tunnel, hallway, startZ }) {
  const { add, box, pipe, lamp, label, materials } = builder;
  const { length, chamber, radius, centerY } = hallway;
  tunnel.addShell({ floor: materials.path, wall: materials.hull, ceiling: materials.hull });
  const floorAngle = Math.asin(-centerY / radius);
  // An arc like the wall, from one side of the floor to the other
  const createArc = (size, thickness) =>
    new THREE.TorusGeometry(size, thickness, 10, 48, Math.PI - floorAngle * 2).rotateZ(floorAngle);

  const rings = Array.from({ length: 6 }, (_, i) => {
    const depth = 0.7 + i * 1.15;
    add(createArc(radius - 0.02, 0.09), materials.petrol, [0, centerY, startZ - depth]);
    const light = lamp(createArc(radius - 0.115, 0.022), COLORS.blue, [0, centerY, startZ - depth]);
    return { depth, material: light.material, power: 0 };
  });

  // Rails for the cargo, and the name of the next room
  for (const x of [-0.45, 0.45]) {
    box([0.07, 0.05, length], materials.steel, [x, 0.025, startZ - length / 2]);
    box([0.18, 0.02, length], materials.dark, [x, 0.01, startZ - length / 2]);
  }
  for (let i = 0; i < 12; i++) box([1.5, 0.018, 0.14], materials.dark, [0, 0.009, startZ - 0.5 - i * 0.82]);
  for (const side of [-1, 1]) {
    box([0.1, 0.34, length - chamber - 0.4], materials.enamel, [side * 1.56, 1.25, startZ - (length - chamber) / 2]);
    label('Bodega de carga', [2, 0.24], [side * 1.5, 1.25, startZ - 2.6], [0, -side * HALF_TURN, 0], { background: '#d9601f', color: '#fff4e6' });
  }

  // A ring with nozzles that goes over the player, like in a car wash
  const washer = new THREE.Group();
  washer.userData.moves = true;
  washer.position.y = centerY;
  group.add(washer);
  add(createArc(radius - 0.14, 0.07), materials.orange, [0, 0, 0], undefined, washer);
  add(createArc(radius - 0.14, 0.075), materials.steel, [0, 0, 0.1], undefined, washer);
  for (const side of [-1, 1]) {
    box([0.16, 0.2, 0.42], materials.dark, [side * 1.28, -0.86, 0.04], undefined, washer); // its motors
    pipe(0.035, chamber, materials.steel, [side * 1.42, 0.55, startZ - length + chamber / 2], [HALF_TURN, 0, 0]);
  }
  const nozzles = Array.from({ length: 7 }, (_, i) => {
    const angle = (i / 6) * Math.PI;
    const [x, y] = [Math.cos(angle), Math.sin(angle)];
    addNozzle(builder, washer, [x * 1.44, y * 1.44, 0], angle - HALF_TURN);
    return [x * 1.22, centerY + y * 1.22, 0, -x * 0.9, -y * 1.2 - 0.3];
  });

  const moveWasher = createWasher(washer, nozzles, hallway);
  const on = new THREE.Color(0xdff4ff);
  const off = new THREE.Color(0x14272d);
  return {
    nozzles,
    update(seconds, { depth, isSpraying }) {
      for (const ring of rings) {
        const target = depth > ring.depth - 2.4 ? 1 : 0;
        ring.power += (target - ring.power) * Math.min(1, seconds * 7);
        ring.material.color.lerpColors(off, on, ring.power);
      }
      if (isSpraying) moveWasher(seconds);
    },
  };
}

// The outside of the ship, around one end of the glass tunnel. "corners" has its right half.
function addFacade({ add, materials }, corners, outline, z, turn) {
  const getPoints = (right) => [...right, ...right.toReversed().map(([x, y]) => [-x, y])].map(([x, y]) => new THREE.Vector2(x, y));
  const shape = new THREE.Shape(getPoints(corners));
  shape.holes.push(new THREE.Path(getPoints(outline)));
  add(new THREE.ShapeGeometry(shape), materials.hull, [0, 0, z], [0, turn, 0]);
}

// From level 4 to 5: a glass tunnel outside the ship. Lights run to the bridge like on a runway, the steam comes from
// the floor, and the container that fell is still out there.
function buildGlass({ builder, group, tunnel, hallway, startZ }) {
  const { add, box, lamp, label, materials } = builder;
  const { length, chamber, outline } = hallway;
  const endZ = startZ - length;
  tunnel.addShell({ floor: materials.glass, wall: materials.glass, ceiling: materials.dark });
  tunnel.sweep([[-0.7, 0.012], [0.7, 0.012]], materials.path);
  for (let depth = 0.1; depth < length; depth += 2.075) tunnel.addRib(depth, 0.09, 0.14, materials.enamel);
  const white = new THREE.MeshBasicMaterial({ color: 0xe6f4ff });
  tunnel.sweep([[0.12, outline.at(-1)[1] - 0.01], [-0.12, outline.at(-1)[1] - 0.01]], white);
  for (const side of [-1, 1]) {
    for (const [x, y] of outline) tunnel.sweepPipe(side * x, y, 0.035, materials.steel);
    tunnel.sweepPipe(side * 0.7, 0.01, 0.03, materials.orange);
    tunnel.sweepPipe(side * 1.36, 1, 0.03, materials.orange); // handrail
    tunnel.sweepPipe(side * 1.25, -0.5, 0.14, materials.petrol); // what holds the tunnel from below
  }
  for (let depth = 0.6; depth < length; depth += 1.25) box([2.6, 0.1, 0.1], materials.petrol, [0, -0.5, startZ - depth], [0, depth % 2 > 1 ? 0.4 : -0.4, 0]);

  addFacade(builder, [[7.2, -5], [7.2, 3.2], [6, 6.9], [2.7, 8.3]], outline, startZ - 0.01, Math.PI);
  // The bridge is round.
  const circle = Array.from({ length: 25 }, (_, i) => {
    const angle = ((i / 24) * 2 - 1) * HALF_TURN;
    return [Math.cos(angle) * 6.5, 1.8 + Math.sin(angle) * 6.5];
  });
  addFacade(builder, circle, outline, endZ + 0.01, 0);
  add(new THREE.TorusGeometry(6.5, 0.22, 12, 72), materials.orange, [0, 1.8, endZ + 0.05]);
  add(new THREE.TorusGeometry(4.3, 0.1, 10, 72), materials.petrol, [0, 1.8, endZ + 0.05]);
  for (const angle of [0.2, 0.5, 0.8, 2.34, 2.64, 2.94]) {
    const place = [Math.cos(angle) * 5.3, 1.8 + Math.sin(angle) * 5.3, endZ + 0.03];
    lamp(new THREE.BoxGeometry(0.42, 1, 0.04), 0xffd9a0, place, [0, 0, angle]); // windows
  }
  label('Puente de mando', [1.7, 0.2], [0, 2.68, endZ + 0.04], undefined, { background: '#17393f', color: '#f3ead6' });

  const runway = Array.from({ length: 9 }, (_, i) => {
    const place = [0.6, 0.02, startZ - 0.5 - i * 0.92];
    const { material } = lamp(new THREE.BoxGeometry(0.07, 0.02, 0.26), COLORS.blue, place);
    lamp(new THREE.BoxGeometry(0.07, 0.02, 0.26), 0, [-place[0], place[1], place[2]]).material = material;
    return material;
  });

  // Under the glass of the floor, looking up
  const nozzles = [];
  for (const depth of [length - chamber + 0.5, length - 1.7, length - 0.6]) {
    for (const side of [-1, 1]) {
      addNozzle(builder, group, [side * 0.9, -0.19, startZ - depth], Math.PI);
      nozzles.push([side * 0.9, 0.05, startZ - depth, -side * 0.3, 2.3]);
    }
  }

  const lost = createContainer(builder, group, { x: -7.5, y: 0.5, z: startZ - 6 }, 0.6, 'D1', materials.enamel);
  let time = 0;
  const on = new THREE.Color(0xcdeeff);
  const off = new THREE.Color(0x10262e);
  return {
    nozzles,
    update(seconds) {
      time += seconds;
      runway.forEach((material, i) => material.color.lerpColors(off, on, Math.max(0, Math.cos((time * 0.9 - i / 9) * Math.PI * 2)) ** 3));
      lost.rotation.set(time * 0.11, 0.6 + time * 0.05, time * 0.17);
    },
  };
}

// The right half of a round tunnel, from the floor almost to the top
function createRoundOutline(radius, centerY) {
  const from = Math.asin(-centerY / radius);
  return Array.from({ length: 10 }, (_, i) => {
    const angle = from + (i / 9) * (1.47 - from);
    return [Math.cos(angle) * radius, centerY + Math.sin(angle) * radius];
  });
}

// "chamber" is the last part, where the steam is. "walkWidth" goes from the middle to each wall, for the player.
export const HALLWAYS = [
  {
    length: 3,
    chamber: 3,
    walkWidth: 1.15,
    outline: [[1, 0], [1.3, 0.35], [1.3, 2.15], [0.85, 2.7]],
    steam: 1.6, // size of its clouds
    color: COLORS.blue,
    build: buildShower,
  },
  {
    length: 17.4,
    chamber: 3.2,
    walkWidth: 1.15,
    outline: [[1.15, 0], [1.45, 1.2], [1.13, 2.26], [1, 2.7]],
    bend: { size: 3, out: 1.2, back: 9.4, length: 4.8 },
    window: { part: 1, from: 6.5, to: 9 },
    noRunning: true, // or the player misses the hit
    steam: 1.15,
    color: 0xffd9a8,
    build: buildBends,
  },
  {
    length: 10,
    chamber: 3.4,
    walkWidth: 1.15,
    radius: 1.65,
    centerY: 1.25,
    outline: createRoundOutline(1.65, 1.25),
    steam: 1.2,
    color: 0xcfe6ff,
    build: buildTube,
  },
  {
    length: 8.5,
    chamber: 3.4,
    walkWidth: 1.15,
    outline: [[1.15, 0], [1.72, 0.9], [1.6, 2.1], [0.75, 2.95]],
    steam: 1.2,
    color: 0xe6f4ff,
    build: buildGlass,
    exitDoor: bridgeDoor,
  },
];
