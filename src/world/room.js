import * as THREE from 'three';
import { COLORS, createBuilder } from './builder.js';
import { createConsole } from './console.js';
import {
  addBench,
  addCapsule,
  addExtinguisher,
  addLockers,
  addOxygenTanks,
  addPowerCabinet,
  addSupplies,
} from './props.js';
import { createSpace } from './space.js';
import { createCrackTexture, createEmergencyTexture, createMapTexture } from './textures.js';

const WIDTH = 10;
const DEPTH = 12;
const HEIGHT = 3.2;
const WALL = 0.3;
const DOOR_WIDTH = 2;
const DOOR_HEIGHT = 2.4;
const HALLWAY = 3;
const DOOR_SECONDS = 1.5;
const HALF_TURN = Math.PI / 2;

export const START_POSITION = { x: 0, z: 4 };
// In the order the player repairs them: lights, alarm and door.
export const TERMINAL_POSITIONS = [
  { x: -1.8, z: 1 },
  { x: -2.5, z: -5.4 },
  { x: 2.5, z: -5.4 },
];
// Past this point the player has left the room through the door.
export const EXIT_Z = -DEPTH / 2 - WALL - HALLWAY / 2;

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
    block(side * (WIDTH / 2 + WALL / 2), 0, WALL, DEPTH);
  }

  // The window that breaks in the opening scene
  const crack = add(
    new THREE.PlaneGeometry(2.3, 1.5),
    new THREE.MeshBasicMaterial({ map: createCrackTexture(), transparent: true, opacity: 0.75, depthWrite: false }),
    [WIDTH / 2 + 0.13, 1.6, 1.5],
    [0, -HALF_TURN, 0],
  );
  crack.visible = false;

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
  plate(backWall, WALL, materials.hull, [0, 0, DEPTH / 2]);
  block(0, DEPTH / 2 + WALL / 2, WIDTH, WALL);
  for (const [x, map] of [[2.4, createMapTexture()], [-2.4, createEmergencyTexture()]]) {
    box([2.12, 1.62, 0.06], materials.dark, [x, 1.6, 5.96]);
    add(new THREE.PlaneGeometry(2, 1.5), new THREE.MeshStandardMaterial({ map, roughness: 0.6 }), [x, 1.6, 5.925], [0, Math.PI, 0]);
  }
  return crack;
}

// Front wall with the exit, and the hallway to the next sector.
function addExit({ panel, plate, box, lamp, glow, label, block, materials }) {
  const half = DOOR_WIDTH / 2;
  const frontWall = new THREE.Shape()
    .moveTo(-5, 0)
    .lineTo(-half, 0)
    .lineTo(-half, DOOR_HEIGHT)
    .lineTo(half, DOOR_HEIGHT)
    .lineTo(half, 0)
    .lineTo(5, 0)
    .lineTo(5, HEIGHT)
    .lineTo(-5, HEIGHT);
  const wallZ = -DEPTH / 2 - WALL / 2;
  plate(frontWall, WALL, materials.hull, [0, 0, -DEPTH / 2 - WALL]);
  const sideWidth = (WIDTH - DOOR_WIDTH) / 2;
  for (const side of [-1, 1]) block(side * (half + sideWidth / 2), wallZ, sideWidth, WALL);

  // Door frame and sign
  for (const side of [-1, 1]) {
    box([0.24, 2.62, 0.16], materials.orange, [side * 1.13, 1.31, -5.97]);
    panel([0.12, 2.3], materials.hazard, [side * 1.13, 1.25, -5.885]);
  }
  box([2.5, 0.22, 0.18], materials.orange, [0, 2.52, -5.97]);
  label('Salida al reactor', [2.1, 0.28], [0, 2.86, -5.765], undefined, { background: '#17393f', color: '#f3ead6' });

  // Hallway
  const middleZ = -DEPTH / 2 - WALL - HALLWAY / 2;
  const endZ = middleZ - HALLWAY / 2;
  panel([DOOR_WIDTH, HALLWAY + WALL], materials.path, [0, 0.004, middleZ + WALL / 2], [-HALF_TURN, 0, 0]);
  panel([DOOR_WIDTH, HALLWAY + WALL], materials.ceiling, [0, DOOR_HEIGHT, middleZ + WALL / 2], [HALF_TURN, 0, 0]);
  for (const side of [-1, 1]) {
    panel([HALLWAY, DOOR_HEIGHT], materials.hull, [side * half, DOOR_HEIGHT / 2, middleZ], [0, -side * HALF_TURN, 0]);
    lamp(new THREE.BoxGeometry(0.03, 0.05, HALLWAY), COLORS.blue, [side * 0.97, 2.1, middleZ]);
    block(side * (half + WALL / 2), middleZ, WALL, HALLWAY);
    for (const z of [-0.9, 0.5]) box([0.12, DOOR_HEIGHT, 0.16], materials.petrol, [side * 0.96, DOOR_HEIGHT / 2, middleZ + z]);
  }
  // Closed door of the next sector, with a round window
  const nextDoor = new THREE.Shape().moveTo(-half, 0).lineTo(half, 0).lineTo(half, DOOR_HEIGHT).lineTo(-half, DOOR_HEIGHT);
  nextDoor.holes.push(new THREE.Path().absarc(0, 1.6, 0.36, 0, Math.PI * 2));
  plate(nextDoor, 0.12, materials.enamel, [0, 0, endZ - 0.12]);
  panel([DOOR_WIDTH, 0.25], materials.hazard, [0, 0.6, endZ + 0.004]);
  label('Sector 2', [0.8, 0.2], [0, 0.95, endZ + 0.006]);
  block(0, endZ - WALL / 2, DOOR_WIDTH, WALL);
  glow(COLORS.blue, 1, [0, 2.1, middleZ]);
  return wallZ;
}

function createDoor({ box, panel, pipe, lamp, block, materials }, scene, colliders, wallZ) {
  const barrier = block(0, wallZ, DOOR_WIDTH, 0.2);
  // Level with the wall, so the player does not get caught in the door frame.
  barrier.maxZ = -DEPTH / 2;

  const leaves = [-1, 1].map((side) => {
    const leaf = new THREE.Group();
    leaf.position.set((side * DOOR_WIDTH) / 4, DOOR_HEIGHT / 2, wallZ);
    box([DOOR_WIDTH / 2, DOOR_HEIGHT, 0.18], materials.enamel, [0, 0, 0], undefined, leaf);
    box([0.72, 0.66, 0.03], materials.petrol, [side * 0.04, 0.62, 0.09], undefined, leaf);
    box([0.72, 0.5, 0.03], materials.petrol, [side * 0.04, -0.78, 0.09], undefined, leaf);
    panel([DOOR_WIDTH / 2 - 0.01, 0.3], materials.hazard, [0, -0.12, 0.092], undefined, leaf);
    pipe(0.025, 0.7, materials.steel, [-side * 0.38, 0.6, 0.13], undefined, leaf);
    scene.add(leaf);
    return leaf;
  });
  const light = lamp(new THREE.BoxGeometry(1.9, 0.07, 0.05), COLORS.red, [0, 2.52, -5.87]);
  let progress = 0; // from 0 (closed) to 1 (open)
  let isOpening = false;

  function setOpen(value) {
    progress = value;
    leaves[0].position.x = -DOOR_WIDTH / 4 - (progress * DOOR_WIDTH) / 2;
    leaves[1].position.x = DOOR_WIDTH / 4 + (progress * DOOR_WIDTH) / 2;
    light.material.color.set(progress > 0 ? COLORS.green : COLORS.red);
  }

  return {
    // Only moves the door. The opening scene uses it, when the player cannot walk.
    setOpen,
    open() {
      isOpening = true;
    },
    update(seconds) {
      if (!isOpening || progress === 1) return;
      setOpen(Math.min(1, progress + seconds / DOOR_SECONDS));
      // The way is free only when the door is fully open.
      if (progress === 1) colliders.splice(colliders.indexOf(barrier), 1);
    },
  };
}

function createAlarm({ add, pipe, lamp, glow, label, materials }, scene, { x }) {
  const z = -5.74;
  pipe(0.2, 0.1, materials.dark, [x, 2.4, z], [HALF_TURN, 0, 0]);
  const bulb = lamp(new THREE.SphereGeometry(0.15, 24, 16), COLORS.red, [x, 2.4, z + 0.07]);
  for (const angle of [0, HALF_TURN]) {
    add(new THREE.TorusGeometry(0.19, 0.012, 8, 24), materials.steel, [x, 2.4, z + 0.05], [0, HALF_TURN, angle]);
  }
  label('Alarma de presión', [1.4, 0.22], [x, 2.06, -5.97], undefined, { background: '#f4c542' });
  const halo = glow(COLORS.red, 1.8, [x, 2.4, z + 0.15]);
  const light = new THREE.PointLight(COLORS.red, 9);
  light.position.set(x, 2.3, -5);
  scene.add(light);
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

function createLights({ box, lamp, materials }, scene) {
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
  const hallway = new THREE.PointLight(COLORS.blue, 5);
  hallway.position.set(0, 2, EXIT_Z);
  scene.add(ambient, main, emergency, starlight, hallway);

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
export function createRoom(scene, titles) {
  const colliders = [];
  const builder = createBuilder(scene, colliders);

  const space = createSpace(scene);
  const crack = addHull(builder);
  const wallZ = addExit(builder);
  const door = createDoor(builder, scene, colliders, wallZ);
  const alarm = createAlarm(builder, scene, TERMINAL_POSITIONS[1]);
  const lights = createLights(builder, scene);

  const consoles = TERMINAL_POSITIONS.map((position, index) => {
    const terminal = createConsole(builder, position, titles[index]);
    terminal.setState('off');
    scene.add(terminal.group);
    return terminal;
  });
  builder.label('Control de puerta', [1.4, 0.22], [TERMINAL_POSITIONS[2].x, 2.06, -5.97], undefined, { background: '#f4c542' });

  const setCapsule = addCapsule(scene, builder, 0, 5.4);
  addLockers(builder, 4.45, 4.35);
  addOxygenTanks(builder, -4.45, 4.3);
  addSupplies(scene, builder, 4.1, -4.1);
  addPowerCabinet(builder, -4.62, -4.3);
  addBench(builder, -4.5, 1.5);
  addBench(builder, 4.5, -1.5);
  addExtinguisher(builder, 1.75, 1.3, -5.85);

  return {
    colliders,
    door,
    turnOnLights: () => lights.setLevel(1),
    calmAlarm: alarm.calm,
    // How close the ship is to the planet, from 0 to 1.
    setDanger: space.setDanger,
    // For the opening scene
    setLights: lights.setLevel,
    setAlert: lights.setAlert,
    setAlarm: alarm.setOn,
    setCapsule,
    setRock: space.setRock,
    breakWindow() {
      crack.visible = true;
    },
    setTerminal: (index, state) => consoles[index].setState(state),
    // Movement that is only decoration. Time in seconds.
    animate(time) {
      space.update(time);
      alarm.update(time);
    },
  };
}
