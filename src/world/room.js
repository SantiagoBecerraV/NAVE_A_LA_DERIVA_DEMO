import * as THREE from 'three';
import { addDoorWall } from './airlock.js';
import { COLORS, createBuilder } from './builder.js';
import { joinMeshes } from './join.js';
import {
  addBench,
  addCapsule,
  addExtinguisher,
  addLockers,
  addOxygenTanks,
  addPowerCabinet,
} from './props.js';
import { addFirstAid, addSupplyRack } from './supplies.js';
import { createCrackTexture, createEmergencyTexture, createMapTexture } from './textures.js';
import { addWorkstation } from './workstation.js';

const WIDTH = 10;
const DEPTH = 12;
const HEIGHT = 3.2;
const WALL = 0.3;
const HALF_TURN = Math.PI / 2;

export const START_POSITION = { x: 0, z: 4 };
// In the order the player repairs them: lights, alarm and door. They are at both sides, so the middle is free.
export const TERMINAL_POSITIONS = [
  { x: -4.65, z: 1.5, turn: HALF_TURN },
  { x: 4.65, z: -1.5, turn: -HALF_TURN },
  { x: -4.65, z: -4.4, turn: HALF_TURN },
];
const TERMINALS = [
  { kind: 'lights', name: 'Control de luces' },
  { kind: 'pressure', name: 'Alarma de presión' },
  { kind: 'door', name: 'Control de puerta' },
];
// Where the room ends and its airlock starts
export const ROOM_END = -DEPTH / 2;

function drawRoundedRectangle(path, x, y, width, height, radius) {
  path.moveTo(x + radius, y);
  path.lineTo(x + width - radius, y);
  path.quadraticCurveTo(x + width, y, x + width, y + radius);
  path.lineTo(x + width, y + height - radius);
  path.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
  path.lineTo(x + radius, y + height);
  path.quadraticCurveTo(x, y + height, x, y + height - radius);
  path.lineTo(x, y + radius);
  path.quadraticCurveTo(x, y, x + radius, y);
  return path;
}

// Floor, ceiling, walls with windows and the ribs that hold the ship together. Returns the cracks of the window.
function addHull({ add, panel, plate, box, pipe, glow, lamp, block, materials }) {
  panel([WIDTH, DEPTH], materials.floor, [0, 0, 0], [-HALF_TURN, 0, 0]);
  panel([WIDTH, DEPTH], materials.ceiling, [0, HEIGHT, 0], [HALF_TURN, 0, 0]);

  // Side walls: x is the length of the room and the holes are the windows.
  const windows = [-1.5, 1.5];
  const sideWall = new THREE.Shape()
    .moveTo(-DEPTH / 2, 0)
    .lineTo(DEPTH / 2, 0)
    .lineTo(DEPTH / 2, HEIGHT)
    .lineTo(-DEPTH / 2, HEIGHT);
  for (const x of windows) {
    sideWall.holes.push(drawRoundedRectangle(new THREE.Path(), x - 1.15, 0.85, 2.3, 1.5, 0.3));
  }
  const windowFrame = drawRoundedRectangle(new THREE.Shape(), -1.32, -0.92, 2.64, 1.84, 0.4);
  windowFrame.holes.push(drawRoundedRectangle(new THREE.Path(), -1.13, -0.73, 2.26, 1.46, 0.28));

  for (const side of [-1, 1]) {
    const rotation = [0, -side * HALF_TURN, 0];
    const wallX = side * (WIDTH / 2 + WALL);
    plate(sideWall, WALL, materials.hull, [wallX, 0, 0], rotation);
    for (const z of windows) {
      plate(windowFrame, 0.09, materials.enamel, [side * WIDTH / 2, 1.6, z], rotation);
      panel([2.3, 1.5], materials.glass, [side * (WIDTH / 2 + 0.15), 1.6, z], rotation);
      for (const y of [-0.83, 0.83]) {
        for (const boltZ of [-0.9, -0.3, 0.3, 0.9]) {
          pipe(0.03, 0.03, materials.steel, [side * (WIDTH / 2 - 0.1), 1.6 + y, z + boltZ], [0, 0, HALF_TURN]);
        }
      }
    }
    // Sloped panels between the walls and the ceiling
    panel([1.2, DEPTH], materials.ceiling, [side * 4.53, 2.82, 0], [HALF_TURN, side * 0.7, 0]);
    // Air ducts and cables
    pipe(0.15, DEPTH, materials.steel, [side * 3.35, 2.98, 0], [HALF_TURN, 0, 0]);
    pipe(0.05, DEPTH, materials.orange, [side * 3.05, 3.08, 0], [HALF_TURN, 0, 0]);
    block(side * (WIDTH / 2 + WALL / 2), 0, WALL + 0.44, DEPTH); // with the ribs, that come out of the wall
  }

  // The window that breaks in the opening scene
  const crack = add(
    new THREE.PlaneGeometry(2.3, 1.5),
    new THREE.MeshBasicMaterial({ map: createCrackTexture(), transparent: true, opacity: 0.75, depthWrite: false }),
    [WIDTH / 2 + 0.13, 1.6, 1.5],
    [0, -HALF_TURN, 0],
  );
  crack.material.visible = false; // the material, because the meshes are joined at the end

  // Ribs
  const rib = new THREE.Shape().moveTo(-5, 0).lineTo(5, 0).lineTo(5, HEIGHT).lineTo(-5, HEIGHT);
  rib.holes.push(
    new THREE.Path()
      .moveTo(-4.78, 0.4)
      .lineTo(-4.55, 0.001)
      .lineTo(4.55, 0.001)
      .lineTo(4.78, 0.4)
      .lineTo(4.78, 2.42)
      .lineTo(4.02, 3.06)
      .lineTo(-4.02, 3.06)
      .lineTo(-4.78, 2.42)
      .lineTo(-4.78, 0.4),
  );
  for (const z of [-5.98, -3.1, -0.1, 2.9, 5.78]) plate(rib, 0.2, materials.petrol, [0, 0, z]);

  // Path to the door, with emergency lights that never turn off
  panel([1.7, DEPTH], materials.path, [0, 0.006, 0], [-HALF_TURN, 0, 0]);
  for (const side of [-1, 1]) {
    lamp(new THREE.BoxGeometry(0.035, 0.012, DEPTH), COLORS.amber, [side * 0.9, 0.01, 0]);
    for (let z = -5; z <= 5; z += 2.5) glow(COLORS.amber, 0.45, [side * 0.9, 0.05, z]);
  }

  // Back wall
  const backWall = new THREE.Shape().moveTo(-5, 0).lineTo(5, 0).lineTo(5, HEIGHT).lineTo(-5, HEIGHT);
  plate(backWall, WALL, materials.hull, [0, 0, DEPTH / 2 + WALL], [0, Math.PI, 0]);
  block(0, DEPTH / 2 + WALL / 2, WIDTH, WALL);
  for (const [x, map] of [[2.4, createMapTexture()], [-2.4, createEmergencyTexture()]]) {
    box([2.12, 1.62, 0.06], materials.dark, [x, 1.6, 5.96]);
    add(new THREE.PlaneGeometry(2, 1.5), new THREE.MeshStandardMaterial({ map, roughness: 0.6 }), [x, 1.6, 5.925], [0, Math.PI, 0]);
  }
  return crack;
}

// The red lamp of the alarm. It hangs from the sloped panel over its computer.
function createAlarm({ add, box, pipe, lamp, glow, materials }, group, { x, z }) {
  const side = Math.sign(x);
  const place = [side * 4.42, 2.89, z];
  const base = new THREE.Group(); // its y goes out of the panel
  base.position.set(...place);
  base.rotation.z = side * 2.44;
  group.add(base);
  box([0.36, 0.03, 0.36], materials.dark, [0, 0.015, 0], undefined, base);
  pipe(0.13, 0.06, materials.steel, [0, 0.06, 0], undefined, base);
  const profile = [[0.105, 0], [0.105, 0.12], [0.09, 0.165], [0.05, 0.19], [0, 0.195]].map((point) => new THREE.Vector2(...point));
  const bulb = lamp(new THREE.LatheGeometry(profile, 32), COLORS.red, [0, 0.09, 0], undefined, base);
  // The cage that protects it
  for (const y of [0.13, 0.2]) add(new THREE.TorusGeometry(0.125, 0.006, 8, 32).rotateX(HALF_TURN), materials.steel, [0, y, 0], undefined, base);
  for (const turn of [0, HALF_TURN]) {
    add(new THREE.TorusGeometry(0.125, 0.006, 8, 24, Math.PI), materials.steel, [0, 0.2, 0], [0, turn, 0], base);
    for (const end of [-1, 1]) pipe(0.006, 0.14, materials.steel, [Math.cos(turn) * end * 0.125, 0.13, Math.sin(turn) * end * 0.125], undefined, base);
  }
  const halo = glow(COLORS.red, 1.8, [side * 4.28, 2.74, z]);
  const light = new THREE.PointLight(COLORS.red, 9);
  light.position.set(side * 3.7, 2.3, z);
  group.add(light);
  let isOn = true;
  let isCalm = false;

  return {
    setOn(value) {
      isOn = value;
      bulb.material.color.set(isOn ? COLORS.red : 0x4a1410);
    },
    calm() {
      isCalm = true;
      for (const { color } of [bulb.material, halo.material, light]) color.set(COLORS.green);
    },
    update(time) {
      // A slow beat while there is danger, and a steady light after the repair.
      const strength = !isOn ? 0 : isCalm ? 0.45 : 0.65 + 0.35 * Math.sin(time * 2.6);
      light.intensity = 9 * strength;
      halo.material.opacity = strength;
    },
  };
}

// The oil goes from the computer of the door to the two motors that move it.
function addDoorPipes({ add, box, pipe, label, materials }, { x, z }) {
  const [wallX, wallZ] = [x - 0.17, ROOM_END + 0.09];
  [[2.52, materials.rail], [2.62, materials.steel]].forEach(([y, material], i) => {
    const points = [[wallX, 1.45, z - 0.84], [wallX, y, z - 0.84], [wallX + 0.02, y, wallZ + 0.02], [-1.5, y, wallZ]].map((point) => new THREE.Vector3(...point));
    const path = new THREE.CurvePath();
    // Straight tubes with round corners
    let from = points[0];
    for (let corner = 1; corner < points.length - 1; corner++) {
      const before = points[corner].clone().lerp(points[corner - 1], 0.09 / points[corner].distanceTo(points[corner - 1]));
      const after = points[corner].clone().lerp(points[corner + 1], 0.09 / points[corner].distanceTo(points[corner + 1]));
      path.add(new THREE.LineCurve3(from, before));
      path.add(new THREE.QuadraticBezierCurve3(before, points[corner], after));
      from = after;
    }
    path.add(new THREE.LineCurve3(from, points.at(-1)));
    add(new THREE.TubeGeometry(path, 90, 0.024, 12), material, [i * 0.001, 0, 0]);
  });
  for (const clampX of [-4.3, -3.3, -2.3]) box([0.05, 0.2, 0.09], materials.dark, [clampX, 2.57, ROOM_END + 0.05]);
  for (const side of [-1, 1]) {
    box([0.3, 0.3, 0.2], materials.petrol, [side * 1.46, 2.56, ROOM_END + 0.1]);
    pipe(0.06, 0.32, materials.steel, [side * 1.46, 2.56, ROOM_END + 0.2], [0, 0, HALF_TURN]);
    label('MOTOR', [0.14, 0.034], [side * 1.46, 2.46, ROOM_END + 0.2015], undefined, { background: '#f4c542' });
  }
}

function createLights({ box, lamp, materials }, group, scene) {
  // The room starts almost dark, but the player can still see the walls.
  const ambient = new THREE.HemisphereLight(0xcfe3ff, 0x3a3428, 0.35);
  const main = new THREE.PointLight(0xfff1dc, 0, 0, 1.6);
  main.position.set(0, 2.75, 0);
  main.castShadow = true;
  main.shadow.mapSize.set(1024, 1024);
  main.shadow.bias = -0.002;
  main.shadow.normalBias = 0.03;
  const emergency = new THREE.PointLight(COLORS.amber, 2.2);
  emergency.position.set(0, 0.5, 2.5);
  const starlight = new THREE.PointLight(0x9cc8e6, 4);
  starlight.position.set(-4.2, 1.9, 0);
  group.add(ambient, main, emergency, starlight);

  const tubes = [];
  for (const z of [-4.4, -1.5, 1.5, 4.4]) {
    box([2.3, 0.1, 0.9], materials.dark, [0, HEIGHT - 0.05, z]);
    for (const offset of [-0.22, 0.22]) {
      tubes.push(lamp(new THREE.BoxGeometry(2, 0.04, 0.24), 0x1b2426, [0, HEIGHT - 0.11, z + offset]));
    }
  }

  const { lerp } = THREE.MathUtils;
  const [tubeOff, tubeOn] = [new THREE.Color(0x1b2426), new THREE.Color(0xfff3df)];
  const [amber, red] = [new THREE.Color(COLORS.amber), new THREE.Color(COLORS.red)];

  return {
    // From 0 (only emergency lights) to 1 (all the lights)
    setLevel(level) {
      ambient.intensity = lerp(0.35, 1.15, level);
      main.intensity = 24 * level;
      scene.environmentIntensity = lerp(0.1, 0.45, level);
      for (const tube of tubes) tube.material.color.lerpColors(tubeOff, tubeOn, level);
    },
    // The emergency light turns red and fills the room: from 0 to 1.
    setAlert(level) {
      emergency.color.lerpColors(amber, red, Math.min(1, level * 4));
      emergency.intensity = lerp(2.2, 22, level);
      emergency.position.y = lerp(0.5, 2.3, Math.min(1, level * 4));
    },
  };
}

// Builds the room. Returns the boxes the player cannot walk through and the parts that react to repairs.
export function createRoom(scene, colliders, materials, titles, space, play) {
  const group = new THREE.Group();
  scene.add(group);
  const builder = createBuilder(group, colliders, materials);

  const crack = addHull(builder);
  addDoorWall(builder, WIDTH, HEIGHT, ROOM_END - WALL / 2);
  builder.label('Salida al reactor', [2.1, 0.28], [0, 2.86, -5.765], undefined, { background: '#17393f', color: '#f3ead6' });
  const alarm = createAlarm(builder, group, TERMINAL_POSITIONS[1]);
  const lights = createLights(builder, group, scene);

  const consoles = TERMINALS.map(({ kind, name }, index) => {
    const terminal = addWorkstation(builder, group, TERMINAL_POSITIONS[index], { kind, name, title: titles[index] });
    terminal.setState('off');
    return terminal;
  });
  addDoorPipes(builder, TERMINAL_POSITIONS[2]);

  const setCapsule = addCapsule(group, builder, 0, 5.4);
  addPowerCabinet(builder, group, { x: -4.8, z: 4.35, turn: HALF_TURN });
  addBench(builder, group, { x: -4.7, z: -1.5, turn: HALF_TURN });
  addFirstAid(builder, group, { x: -2.35, y: 1.42, z: ROOM_END });
  addExtinguisher(builder, group, { x: 1.62, y: 1.25, z: ROOM_END });
  addOxygenTanks(builder, group, { x: 2.75, z: ROOM_END + 0.27 });
  addSupplyRack(builder, group, { x: 4.7, z: -4.35, turn: -HALF_TURN });
  addBench(builder, group, { x: 4.7, z: 1.5, turn: -HALF_TURN });
  addLockers(builder, group, { x: 4.72, z: 4.35, turn: -HALF_TURN });
  // The open door of the locker, the first aid cabinet and the extinguisher
  for (const [x, z, width, depth] of [[4.16, 3.89, 0.68, 0.32], [-2.35, ROOM_END + 0.1, 0.76, 0.22], [1.62, ROOM_END + 0.1, 0.3, 0.22]]) builder.block(x, z, width, depth);
  joinMeshes(group, true);

  return {
    group,
    terminals: TERMINAL_POSITIONS,
    // The third repair opens the door, and the door is part of the airlock.
    repair(index) {
      if (index === 0) {
        lights.setLevel(1);
        play('lights');
      }
      if (index === 1) {
        alarm.calm();
        play('alarm');
      }
    },
    // For the opening scene
    setLights: lights.setLevel,
    setAlert: lights.setAlert,
    setAlarm: alarm.setOn,
    setCapsule,
    setRock: space.setRock,
    breakWindow() {
      crack.material.visible = true;
    },
    setTerminal: (index, state) => consoles[index].setState(state),
    // Movement that is only decoration. Time in seconds.
    animate: alarm.update,
  };
}
