import * as THREE from 'three';
import { addDoorWall } from './airlock.js';
import { COLORS, createBuilder } from './builder.js';
import { createCargoConsole } from './cargoConsole.js';
import { createBridge, createContainer, createCrane } from './container.js';
import {
  BACK_BARRIER,
  CARGO_LENGTH,
  CARGO_SIDE,
  CONTAINER,
  FALL_EVENTS,
  getBridge,
  getBrokenPose,
  getCranePose,
  getDrop,
  getTripSeconds,
  HANG_SECONDS,
  isOnWeakPart,
  isOutOfBridge,
  PITS,
  PLATFORMS,
  TRIPS,
} from './crane.js';
import { createSparks } from './effects.js';
import { joinMeshes } from './join.js';
import { createRepairs } from './repairs.js';
import { addBeam, addTorn, createShaft } from './shaft.js';
import { createGlowTexture } from './textures.js';
import { createTunnel } from './tunnel.js';

// Room of level 4: a cargo bay like the hull of a ship from inside. Its floor is broken, and below there is only space.
// The crane puts the containers like bridges, and one of them falls when the player leaves it.
// Inside this file, z = 0 is the entrance and the exit is at z = -CARGO_LENGTH.
const WALL = 0.3;
const HALF_TURN = Math.PI / 2;
const RAIL_HEIGHT = 1.05;
// The right half of the hull, from the floor to the ceiling
const HULL = [[CARGO_SIDE, 0], [7.1, 3.2], [5.9, 6.9], [2.6, 8.2]];
const LEAN = Math.atan2(HULL[1][0] - HULL[0][0], HULL[1][1]); // of the lower walls
const RIBS = [0.4, 4.2, 8.6, 12.8, 17.2, 20.6];
const LAMPS = [1, 0, 1, 1, 0, 0, 1, 1, 0, 1]; // the ones that still work
// The edges of the platforms without a bridge: x, z, to x, to z
const RAILS = [
  [-6, -4, -5.2, -4], [-3, -4, 6, -4],
  [-6, -8.4, -5.2, -8.4], [-3, -8.4, -2.2, -8.4], [2.2, -8.4, 6, -8.4],
  [-2.2, -8.4, -2.2, -9.6], [-2.2, -11.8, -2.2, -13], [2.2, -8.4, 2.2, -9.6], [2.2, -11.8, 2.2, -13],
  [-6, -13, -2.2, -13], [2.2, -13, 3, -13], [5.2, -13, 6, -13],
  [-6, -17.4, 3, -17.4], [5.2, -17.4, 6, -17.4],
];
const BEACONS = [[2.2, -4], [-2.2, -8.4], [2.2, -13], [-2.6, -17.4]]; // on the rails
const CODES = ['B2', 'D1', 'C5'];
const BROKEN_LAMP = [1.2, 7.6, -7.4];
const SPARK_SECONDS = 1.6;

const isFloor = (x, z) => PLATFORMS.some(({ minX, maxX, minZ, maxZ }) => x > minX && x < maxX && z > minZ && z < maxZ);

function addHull(builder) {
  const { box, lamp, label, materials } = builder;
  const tunnel = createTunnel(builder, { length: CARGO_LENGTH, outline: HULL, startZ: 0 });
  const mirror = ([x, y]) => [-x, y];
  HULL.slice(1).forEach((corner, i) => {
    tunnel.sweep([HULL[i], corner], materials.hull);
    tunnel.sweep([mirror(corner), mirror(HULL[i])], materials.hull);
  });
  tunnel.sweep([HULL.at(-1), mirror(HULL.at(-1))], materials.ceiling);
  for (const depth of RIBS) tunnel.addRib(depth, 0.26, 0.42, materials.petrol);
  for (const side of [-1, 1]) {
    tunnel.sweepPipe(side * 6.72, 3.9, 0.13, materials.steel);
    tunnel.sweepPipe(side * 6.52, 4.4, 0.08, materials.orange);
    tunnel.sweepPipe(side * 6.6, 2.75, 0.06, materials.dark);
    LAMPS.slice(side === 1 ? 5 : 0, side === 1 ? 10 : 5).forEach((isOn, i) => {
      const z = -(RIBS[i] + RIBS[i + 1]) / 2;
      box([0.5, 0.1, 2.6], materials.dark, [side * 1.9, 8.12, z]);
      if (isOn) lamp(new THREE.BoxGeometry(0.3, 0.04, 2.4), 0xe3f0ff, [side * 1.9, 8.06, z]);
    });
  }
  const width = HULL[1][0] * 2 + 0.2;
  addDoorWall(builder, width, HULL.at(-1)[1] + 0.1, WALL / 2);
  addDoorWall(builder, width, HULL.at(-1)[1] + 0.1, -CARGO_LENGTH - WALL / 2);
  label('Salida al puente de mando', [2.6, 0.28], [0, 2.86, -CARGO_LENGTH + 0.03], undefined, { background: '#17393f', color: '#f3ead6' });
}

function addWallSign({ label }, text, size, [x, y, z], colors) {
  const side = Math.sign(x);
  const wallX = CARGO_SIDE + y * Math.tan(LEAN);
  label(text, size, [side * (wallX - 0.04), y, z], [0, 0, 0], colors).rotation.set(-LEAN, -side * HALF_TURN, 0, 'YXZ');
}

// Platforms with torn edges, held by beams that come out of the walls
function addFloor(builder, { torn, alarm }) {
  const { add, box, panel, block, lamp, label, materials } = builder;
  for (const { minX, maxX, minZ, maxZ } of PLATFORMS) {
    const [width, length] = [maxX - minX, maxZ - minZ];
    const [x, z] = [(minX + maxX) / 2, (minZ + maxZ) / 2];
    panel([width, length], materials.floor, [x, 0, z], [-HALF_TURN, 0, 0]);
    box([width, 0.42, length], materials.dark, [x, -0.22, z]);
  }
  for (const side of [-1, 1]) {
    block(side * (CARGO_SIDE + WALL / 2), -CARGO_LENGTH / 2, WALL, CARGO_LENGTH);
    for (const z of [-9.1, -12.3]) {
      addBeam(builder, materials.petrol, [side * 6.9, -0.62, z], [side * 2.4, -0.62, z], 0.34);
      addBeam(builder, materials.orange, [side * 6.8, -4, z], [side * 2.8, -0.7, z], 0.2);
    }
  }
  for (const x of [-4.2, 0, 4.2]) {
    for (const [wall, edge] of [[0, -3.8], [-CARGO_LENGTH, -17.6]]) {
      addBeam(builder, materials.petrol, [x, -0.62, wall], [x, -0.62, edge], 0.34);
      addBeam(builder, materials.orange, [x, -3.9, wall], [x, -0.7, edge], 0.2);
    }
  }
  // Shelves for the containers that wait
  const low = -0.6 - CONTAINER.height;
  for (const [wall, edge, z] of [[7, 1.2, -5.4], [7, 1.2, -7], [-7, -1.1, -14], [-7, -1.1, -16.4]]) {
    addBeam(builder, materials.petrol, [wall, low - 0.17, z], [edge, low - 0.17, z], 0.3);
    addBeam(builder, materials.petrol, [wall * 0.97, low - 2.2, z], [(wall + edge) / 2, low - 0.3, z], 0.22);
  }

  const plates = [];
  for (const [x, z, toX, toZ] of RAILS) {
    const [sizeX, sizeZ] = [Math.abs(toX - x), Math.abs(toZ - z)];
    const middle = [(x + toX) / 2, (z + toZ) / 2];
    for (const y of [RAIL_HEIGHT, 0.55]) box([sizeX + 0.06, 0.06, sizeZ + 0.06], materials.orange, [middle[0], y, middle[1]]);
    const posts = Math.ceil((sizeX + sizeZ) / 1.5);
    for (let i = 0; i <= posts; i++) {
      const part = i / posts;
      box([0.06, RAIL_HEIGHT, 0.06], materials.steel, [x + (toX - x) * part, RAIL_HEIGHT / 2, z + (toZ - z) * part]);
    }

    // To the void: x or z, 1 or -1
    const isAcross = sizeX > 0;
    const out = isFloor(middle[0] + (isAcross ? 0 : 0.1), middle[1] + (isAcross ? 0.1 : 0)) ? -1 : 1;
    const [outX, outZ] = isAcross ? [0, out] : [out, 0];
    panel([Math.max(sizeX, 0.2), Math.max(sizeZ, 0.2)], materials.hazard, [middle[0] - outX * 0.13, isAcross ? 0.006 : 0.009, middle[1] - outZ * 0.13], [-HALF_TURN, 0, 0]);
    lamp(new THREE.BoxGeometry(Math.max(sizeX - 0.1, 0.03), 0.05, Math.max(sizeZ - 0.1, 0.03)), 0, [middle[0] + outX * 0.01, -0.2, middle[1] + outZ * 0.01]).material = alarm;
    // Bent plates, and cables that were under the floor
    const getPoint = (part, away, y) => new THREE.Vector3(x + (toX - x) * part + outX * away, y, z + (toZ - z) * part + outZ * away);
    const count = Math.max(1, Math.round((sizeX + sizeZ) / 0.8));
    for (let i = 0; i < count; i++) {
      const size = 0.16 + 0.34 * Math.abs(Math.sin(i * 2.7 + x + z));
      if (i % 4 === 2) {
        const curve = new THREE.CatmullRomCurve3([getPoint((i + 0.5) / count, 0, -0.3), getPoint((i + 0.6) / count, 0.12, -0.8), getPoint((i + 0.45) / count, 0.1, -1 - size * 2)]);
        add(new THREE.TubeGeometry(curve, 12, 0.025, 7), materials.dark, [0, 0, 0]);
        continue;
      }
      plates.push([getPoint(i / count, 0.01, -0.38), getPoint((i + 0.96) / count, 0.01, -0.38), getPoint((i + 0.92) / count, size * 0.6, -0.4 - size), getPoint((i + 0.05) / count, size * 0.5, -0.4 - size * 0.8)]);
    }
  }
  addTorn(add, torn, plates);

  const danger = { background: '#c22a1c', color: '#fff4e6' };
  box([2.86, 0.42, 0.04], materials.dark, [-1.1, 0.8, -3.94]);
  label('Peligro: fondo abierto', [2.8, 0.36], [-1.1, 0.8, -3.915], undefined, danger);
  addWallSign(builder, 'Zona A', [1.8, 0.45], [1, 1.75, TRIPS[1].from.z], { background: '#d9601f', color: '#fff4e6' });
  addWallSign(builder, 'Zona B', [1.8, 0.45], [-1, 1.75, -9.4], { background: '#d9601f', color: '#fff4e6' });
}

// Lamps that turn on the rails, with two beams of light. Returns what turns them.
function createBeacons({ add, pipe, lamp, materials }, group) {
  const light = new THREE.MeshBasicMaterial({
    map: createGlowTexture(),
    color: COLORS.amber,
    transparent: true,
    opacity: 0.4,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const heads = BEACONS.map(([x, z]) => {
    pipe(0.09, 0.05, materials.dark, [x, RAIL_HEIGHT + 0.05, z]);
    lamp(new THREE.CapsuleGeometry(0.06, 0.05, 6, 16), COLORS.amber, [x, RAIL_HEIGHT + 0.13, z]);
    const head = new THREE.Group();
    head.userData.moves = true;
    head.position.set(x, RAIL_HEIGHT + 0.14, z);
    group.add(head);
    for (const tilt of [0, HALF_TURN]) add(new THREE.PlaneGeometry(3.4, 0.55), light, [0, 0, 0], [tilt, 0, 0], head);
    return head;
  });
  return (time) => heads.forEach((head, i) => (head.rotation.y = time * 2.6 + i));
}

export function createCargo(scene, colliders, materials, startZ, titles, play) {
  const group = new THREE.Group();
  group.position.z = startZ;
  scene.add(group);
  const parts = createBuilder(group, colliders, materials);
  const builder = { ...parts, block: (x, z, width, depth) => parts.block(x, startZ + z, width, depth) };
  const place = ({ minZ, maxZ, ...sides }) => ({ ...sides, minZ: startZ + minZ, maxZ: startZ + maxZ });

  addHull(builder);
  const shaft = createShaft(builder, group);
  addFloor(builder, shaft);
  colliders.push(...PITS.map(place));
  const turnBeacons = createBeacons(builder, group);

  // In the order the player repairs them: next to the entrance, left and right.
  const terminals = [
    { x: 1.8, z: -3.2, turn: 0, sign: 'Báscula' },
    { x: -CARGO_SIDE + 0.65, z: -11.6, turn: HALF_TURN, sign: 'Seguros' },
    { x: CARGO_SIDE - 0.65, z: -10.7, turn: -HALF_TURN, sign: 'Inventario' },
  ];
  const consoles = terminals.map((position, i) => {
    const terminal = createCargoConsole(builder, position, titles[i], position.sign);
    terminal.setState('off');
    group.add(terminal.group);
    return terminal;
  });

  // The containers of the bridges, and two more next to the last one
  const rust = new THREE.MeshStandardMaterial({ color: 0x7d3420, roughness: 0.7, metalness: 0.3 });
  const paints = [materials.orange, materials.enamel, materials.cloth];
  const containers = TRIPS.map(({ from, turn }, i) => createContainer(builder, group, from, turn, CODES[i], paints[i]));
  createContainer(builder, group, { ...TRIPS[2].from, x: -4.8 }, 0, 'A7', rust);
  // This one fell from its shelf, and only two cables hold it.
  createContainer(builder, group, { x: 0.75, y: -2.9, z: -15.2 }, 0, 'F9', rust).rotation.z = -0.95;
  for (const z of [-13.6, -16.8]) addBeam(builder, materials.steel, [-0.9, -0.6, -17.5], [0.1, -2.1, z], 0.035);
  const lock = new THREE.Group();
  lock.userData.moves = true;
  containers[1].add(lock);
  const lockLight = builder.lamp(new THREE.BoxGeometry(CONTAINER.width - 0.5, 0.02, 0.14), COLORS.red, [0, 0.01, 0.9], undefined, lock).material;

  const setClaw = createCrane(builder, group);
  const bridges = TRIPS.map((trip) => createBridge(builder, group, trip));
  const barriers = TRIPS.map((trip) => place(getBridge(trip)));
  colliders.push(...barriers);

  const effects = TRIPS.map((trip, i) => {
    let lastStep = 0;
    return {
      duration: getTripSeconds(i),
      show(progress) {
        const pose = getCranePose(i, progress);
        setClaw(pose);
        containers[i].position.copy(pose.container);
        for (const end of bridges[i]) {
          end.setLatch(pose.latch);
          end.setGate(THREE.MathUtils.smoothstep(progress, 0.94, 1));
        }
        if (i === 1) lockLight.color.set(COLORS.green);
        if (pose.step !== lastStep) {
          lastStep = pose.step;
          play(pose.sound, pose.seconds);
          if (pose.sound === 'weld') {
            play('containerLands');
            for (const end of bridges[i]) end.startSparks();
          }
        }
        // The player can cross only when the claw is far and the container is in its place.
        if (progress < 1) return;
        colliders.splice(colliders.indexOf(barriers[i]), 1);
        play('gate');
      },
    };
  });
  setClaw(getCranePose(0, 0));

  // Four lights and one with shadow, like the other levels (reactor.js explains why). The red one is under the floor.
  const lamps = [
    [0xdbe9ff, 30, [0, 6, -10.7]],
    [0xffc58a, 12, [0, 4.6, -2.2]],
    [0xcfe6ff, 12, [0, 4.6, -18.8]],
    [COLORS.red, 60, [0, -3.4, -10.7]],
  ].map(([color, strength, position]) => {
    const light = new THREE.PointLight(color, strength);
    light.position.set(...position);
    group.add(light);
    return light;
  });
  lamps[0].castShadow = true;
  lamps[0].shadow.mapSize.set(1024, 1024);
  lamps[0].shadow.bias = -0.002;
  lamps[0].shadow.normalBias = 0.03;
  // From below comes the blue light of the planet.
  group.add(new THREE.HemisphereLight(0x9fb8cc, 0x4a6f96, 0.3));

  joinMeshes(group, true);
  const abyss = shaft.addMoving();
  const sparks = createSparks(group, BROKEN_LAMP, -30);

  const repairs = createRepairs(effects, play);
  const weak = { strain: null, fall: null }; // seconds since each part of the second bridge started to fail
  let pose = getBrokenPose(0, null);
  let drop = 0;
  let waitForSparks = 3;
  let waitForCreak = 5;

  // The second bridge breaks behind the player: first its left end, and later the right one.
  function breakBridge(seconds, player) {
    if (weak.strain === null) {
      if (colliders.includes(barriers[1]) || !isOnWeakPart(player)) return false;
      weak.strain = 0;
      colliders.push(place(BACK_BARRIER));
      play('bridgeBreaks');
      bridges[1][0].startSparks();
    } else if (weak.fall === null && isOutOfBridge(player)) {
      weak.fall = 0;
      colliders.push(barriers[1]);
    }
    if (pose.isGone) return false;

    const before = weak.fall ?? 0;
    weak.strain += seconds;
    if (weak.fall !== null) weak.fall += seconds;
    const [left, right] = bridges[1];
    left.setLatch(Math.max(0, 1 - weak.strain * 7));
    left.setGate(Math.max(0, 1 - weak.strain * 3));
    // Later, or it would hide the container.
    if (weak.fall > HANG_SECONDS + 4) right.setGate(Math.max(0, 1 - (weak.fall - HANG_SECONDS - 4) * 2));
    const [, slip, lastLatch, clash] = FALL_EVENTS;
    const open = (event) => THREE.MathUtils.clamp(1 - (weak.fall - event.seconds) * 9, 0, 1);
    if (weak.fall > slip.seconds) right.setLatch(open(lastLatch), open(slip));
    for (const event of FALL_EVENTS) {
      if (before >= event.seconds || weak.fall < event.seconds) continue;
      play(event.sound);
      if (event === slip || event === clash) right.startSparks();
    }

    pose = getBrokenPose(weak.strain, weak.fall);
    containers[1].position.copy(pose);
    containers[1].rotation.set(pose.twist, TRIPS[1].turn + pose.turn, pose.angle);
    containers[1].visible = !pose.isGone;
    // Far away it does not change the shadows.
    return pose.y > -12;
  }

  return {
    group,
    terminals: terminals.map(({ x, z }) => ({ x, z: startZ + z })),
    setTerminal: (index, state) => consoles[index].setState(state),
    repair: repairs.start,
    getHum: () => ({ loudness: 0.55, heat: 0 }),
    // The ship shakes when the bridge breaks, and the player goes down with it.
    getShock() {
      const getShake = (time, strength, length) => (time > 0 && time < length ? strength * (1 - time / length) ** 2 : 0);
      const { strain, fall } = weak;
      const shakes = FALL_EVENTS.map((event) => getShake(fall - event.seconds, event.shake, 0.8));
      return { shake: shakes.reduce((total, shake) => total + shake, getShake(strain, 0.55, 0.9)), dark: 0, drop };
    },
    animate(time) {
      turnBeacons(time);
      abyss.animate(time);
      // Slow, so it does not bother sensitive eyes
      const strength = 0.5 + 0.5 * Math.sin(time * 2.4);
      shaft.alarm.color.setRGB(0.35 + 0.65 * strength, 0.02 + 0.06 * strength, 0.02);
      lamps[3].intensity = 14 + 34 * strength;
      lamps[2].intensity = 11 + 3 * Math.sin(time * 7) * Math.sin(time * 1.3);
    },
    update(seconds, player) {
      const position = { x: player.x, z: player.z - startZ };
      abyss.update(seconds);
      for (const end of bridges.flat()) end.update(seconds);
      const isMoving = repairs.update(seconds, player);
      const isBreaking = breakBridge(seconds, position);
      const target = getDrop(position, pose);
      drop += (target - drop) * Math.min(1, seconds * 16);

      waitForSparks -= seconds;
      if (waitForSparks < -SPARK_SECONDS) waitForSparks = 3 + Math.random() * 6;
      else if (waitForSparks <= 0 && waitForSparks > -seconds) play('zap');
      sparks(-waitForSparks);
      waitForCreak -= seconds;
      if (waitForCreak <= 0) {
        waitForCreak = 7 + Math.random() * 8;
        play('creak');
      }
      return isMoving || isBreaking;
    },
  };
}
