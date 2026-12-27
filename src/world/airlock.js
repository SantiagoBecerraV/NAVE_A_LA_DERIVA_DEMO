import * as THREE from 'three';
import { COLORS, createBuilder } from './builder.js';
import { createSpray } from './effects.js';
import { joinMeshes } from './join.js';
import { createTunnel, getPlace, getWalls } from './tunnel.js';

const WALL = 0.3;
const DOOR_WIDTH = 2;
const DOOR_HEIGHT = 2.4;
const DOOR_SECONDS = 1.5;

// A wall with a hole at the bottom center. Its middle is at the origin. "cut" is the size of the diagonal corners of the hole.
export function createWallShape(width, height, holeWidth = DOOR_WIDTH, holeHeight = DOOR_HEIGHT, cut = 0) {
  return new THREE.Shape()
    .moveTo(-width / 2, 0)
    .lineTo(-holeWidth / 2, 0)
    .lineTo(-holeWidth / 2, holeHeight - cut)
    .lineTo(-holeWidth / 2 + cut, holeHeight)
    .lineTo(holeWidth / 2 - cut, holeHeight)
    .lineTo(holeWidth / 2, holeHeight - cut)
    .lineTo(holeWidth / 2, 0)
    .lineTo(width / 2, 0)
    .lineTo(width / 2, height)
    .lineTo(-width / 2, height);
}

// The wall of a room that has a door of an airlock. It can have more holes.
export function addDoorWall({ plate, block, materials }, width, height, z, holes = []) {
  const shape = createWallShape(width, height);
  shape.holes.push(...holes);
  plate(shape, WALL, materials.hull, [0, 0, z - WALL / 2]);
  const sideWidth = (width - DOOR_WIDTH) / 2;
  for (const side of [-1, 1]) block((side * (DOOR_WIDTH + sideWidth)) / 2, z, sideWidth, WALL);
}

// How most doors look from their room: orange, with safety lines. Another design has the same three things.
const safetyDoor = {
  colors: { closed: COLORS.red, open: COLORS.green },
  // Returns the light that shows if the door is open.
  addFrame({ box, panel, lamp, materials }, z, side) {
    for (const x of [-1.13, 1.13]) {
      box([0.24, 2.62, 0.16], materials.orange, [x, 1.31, z + side * 0.18]);
      panel([0.12, 2.3], materials.hazard, [x, 1.25, z + side * 0.265], [0, side === 1 ? 0 : Math.PI, 0]);
    }
    box([2.5, 0.22, 0.18], materials.orange, [0, 2.52, z + side * 0.18]);
    return lamp(new THREE.BoxGeometry(1.9, 0.07, 0.05), COLORS.red, [0, 2.52, z + side * 0.28]);
  },
  addFace({ box, panel, pipe, materials }, leaf, half, face) {
    box([0.72, 0.66, 0.03], materials.petrol, [half * 0.04, 0.62, face * 0.09], undefined, leaf);
    box([0.72, 0.5, 0.03], materials.petrol, [half * 0.04, -0.78, face * 0.09], undefined, leaf);
    panel([DOOR_WIDTH / 2 - 0.01, 0.3], materials.hazard, [0, -0.12, face * 0.092], [0, face === 1 ? 0 : Math.PI, 0], leaf);
    pipe(0.025, 0.7, materials.steel, [-half * 0.38, 0.6, face * 0.13], undefined, leaf);
  },
};

// The frame goes on the side of the room: 1 looks back (to the start of the ship) and -1 looks forward.
export function createDoor(builder, scene, colliders, z, side, play, design = safetyDoor) {
  const { box, block, materials } = builder;
  // Level with the wall on both sides, so the player does not get caught in the frame.
  const barrier = block(0, z, DOOR_WIDTH, WALL);

  box([DOOR_WIDTH, 0.04, WALL + 0.02], materials.dark, [0, -0.012, z]); // threshold
  const light = design.addFrame(builder, z, side);

  const leaves = [-1, 1].map((half) => {
    const leaf = new THREE.Group();
    leaf.userData.moves = true;
    leaf.position.set((half * DOOR_WIDTH) / 4, DOOR_HEIGHT / 2, z);
    box([DOOR_WIDTH / 2, DOOR_HEIGHT, 0.18], materials.enamel, [0, 0, 0], undefined, leaf);
    // From a hallway, all of them look the same.
    for (const face of [-1, 1]) (face === side || design.isDouble ? design : safetyDoor).addFace(builder, leaf, half, face);
    scene.add(leaf);
    return leaf;
  });

  let progress = 0; // from 0 (closed) to 1 (open)
  let target = 0;
  setOpen(0);

  function setOpen(value) {
    progress = value;
    leaves[0].position.x = -DOOR_WIDTH / 4 - (progress * DOOR_WIDTH) / 2;
    leaves[1].position.x = DOOR_WIDTH / 4 + (progress * DOOR_WIDTH) / 2;
    light.material.color.set(progress > 0 ? design.colors.open : design.colors.closed);
  }

  return {
    // Only moves the door. The opening scene uses it, when the player cannot walk.
    setOpen,
    isClosed: () => progress === 0,
    open() {
      target = 1;
    },
    close() {
      target = 0;
      // The way is closed from the first moment, so the door never catches the player.
      if (!colliders.includes(barrier)) colliders.push(barrier);
    },
    update(seconds) {
      if (progress === target) return;
      if (progress === 0) play('doorOpens');
      if (progress === 1) play('doorCloses');
      const step = seconds / DOOR_SECONDS;
      setOpen(target === 1 ? Math.min(1, progress + step) : Math.max(0, progress - step));
      // The way is free only when the door is fully open.
      if (progress === 1) colliders.splice(colliders.indexOf(barrier), 1);
    },
  };
}

// The end of a hallway: a wall with a door, and a frame around it.
function addEnd({ add, box, materials }, z, outline, side) {
  const right = outline.map(([x, y]) => new THREE.Vector2(x, y));
  const left = outline.map(([x, y]) => new THREE.Vector2(-x, y)).reverse();
  const half = DOOR_WIDTH / 2;
  const door = [[-half, 0], [-half, DOOR_HEIGHT], [half, DOOR_HEIGHT], [half, 0]].map(([x, y]) => new THREE.Vector2(x, y));
  add(new THREE.ShapeGeometry(new THREE.Shape([...door, ...right, ...left])), materials.hull, [0, 0, z], [0, side === 1 ? 0 : Math.PI, 0]);
  for (const x of [-half - 0.05, half + 0.05]) box([0.1, DOOR_HEIGHT, 0.1], materials.orange, [x, DOOR_HEIGHT / 2, z + side * 0.04]);
  box([DOOR_WIDTH + 0.2, 0.1, 0.1], materials.orange, [0, DOOR_HEIGHT + 0.05, z + side * 0.04]);
}

export const getAirlockLength = (hallway) => hallway.length + 2 * WALL;

// The hallway between two rooms, with a door at each end. startZ is where the first room ends.
export function createAirlock(scene, colliders, materials, startZ, design, space, play) {
  const group = new THREE.Group();
  scene.add(group);
  const builder = createBuilder(group, colliders, materials);
  const hallway = { ...design, startZ: startZ - WALL };
  const endZ = hallway.startZ - hallway.length;
  const chamberZ = endZ + hallway.chamber;

  const entry = createDoor(builder, group, colliders, startZ - WALL / 2, 1, play);
  const exit = createDoor(builder, group, colliders, endZ - WALL / 2, -1, play, design.exitDoor);
  addEnd(builder, hallway.startZ - 0.005, hallway.outline, -1);
  addEnd(builder, endZ + 0.005, hallway.outline, 1);
  colliders.push(...getWalls(hallway));

  const tunnel = createTunnel(builder, hallway);
  const parts = hallway.build({ builder, group, tunnel, hallway, startZ: hallway.startZ, space, play });
  const spray = createSpray(group, parts.nozzles, { size: hallway.steam });
  const light = parts.light ?? { color: new THREE.Color(hallway.color), strength: 1 };
  joinMeshes(group);
  let isSpraying = false;
  let isArmed = false;

  return {
    group,
    entry,
    exit,
    light,
    closeZ: hallway.startZ - 1.5, // here the door closes behind the player
    chamberZ, // here the last part starts, the one with the steam
    middleZ: chamberZ - hallway.chamber / 2, // of that last part
    open() {
      isArmed = true;
      entry.open();
    },
    setSpray(value) {
      isSpraying = value;
      spray.setOn(value);
    },
    // Some hallways do not allow running, from one door to the other.
    canRun: (z) => !hallway.noRunning || z > startZ || z < endZ - WALL,
    // Where its light must be: above the player, but never outside.
    getLightPlace(playerZ) {
      const depth = Math.min(hallway.length - 1, Math.max(1, hallway.startZ - playerZ));
      return getPlace(depth, 0, hallway);
    },
    // How much the ship shakes, and how dark it is
    getShock: () => parts.getShock?.() ?? { shake: 0, dark: 0 },
    update(seconds, player) {
      for (const part of [entry, exit, spray]) part.update(seconds);
      parts.update(seconds, { depth: hallway.startZ - player.z, isSpraying, isArmed });
    },
  };
}
