import * as THREE from 'three';
import { COLORS } from './builder.js';
import { createSpray } from './effects.js';

const WALL = 0.3;
const HALLWAY = 3;
const DOOR_WIDTH = 2;
const DOOR_HEIGHT = 2.4;
const DOOR_SECONDS = 1.5;
const HALF_TURN = Math.PI / 2;

// From the room before it to the room after it, with the two walls.
export const AIRLOCK_LENGTH = HALLWAY + 2 * WALL;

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

// The frame goes on the side of the room: 1 looks back (to the start of the ship) and -1 looks forward.
function createDoor({ box, panel, pipe, lamp, block, materials }, scene, colliders, z, side, play) {
  // Level with the wall on both sides, so the player does not get caught in the frame.
  const barrier = block(0, z, DOOR_WIDTH, WALL);
  const turn = side === 1 ? 0 : Math.PI;

  for (const x of [-1.13, 1.13]) {
    box([0.24, 2.62, 0.16], materials.orange, [x, 1.31, z + side * 0.18]);
    panel([0.12, 2.3], materials.hazard, [x, 1.25, z + side * 0.265], [0, turn, 0]);
  }
  box([2.5, 0.22, 0.18], materials.orange, [0, 2.52, z + side * 0.18]);
  const light = lamp(new THREE.BoxGeometry(1.9, 0.07, 0.05), COLORS.red, [0, 2.52, z + side * 0.28]);

  const leaves = [-1, 1].map((half) => {
    const leaf = new THREE.Group();
    leaf.position.set((half * DOOR_WIDTH) / 4, DOOR_HEIGHT / 2, z);
    box([DOOR_WIDTH / 2, DOOR_HEIGHT, 0.18], materials.enamel, [0, 0, 0], undefined, leaf);
    for (const face of [-1, 1]) {
      box([0.72, 0.66, 0.03], materials.petrol, [half * 0.04, 0.62, face * 0.09], undefined, leaf);
      box([0.72, 0.5, 0.03], materials.petrol, [half * 0.04, -0.78, face * 0.09], undefined, leaf);
      panel([DOOR_WIDTH / 2 - 0.01, 0.3], materials.hazard, [0, -0.12, face * 0.092], [0, face === 1 ? 0 : Math.PI, 0], leaf);
      pipe(0.025, 0.7, materials.steel, [-half * 0.38, 0.6, face * 0.13], undefined, leaf);
    }
    scene.add(leaf);
    return leaf;
  });

  let progress = 0; // from 0 (closed) to 1 (open)
  let target = 0;

  function setOpen(value) {
    progress = value;
    leaves[0].position.x = -DOOR_WIDTH / 4 - (progress * DOOR_WIDTH) / 2;
    leaves[1].position.x = DOOR_WIDTH / 4 + (progress * DOOR_WIDTH) / 2;
    light.material.color.set(progress > 0 ? COLORS.green : COLORS.red);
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

// The hallway between two rooms, with a door at each end. startZ is where the first room ends.
export function createAirlock(builder, scene, colliders, startZ, play) {
  const { panel, box, pipe, lamp, glow, block, materials } = builder;
  const middleZ = startZ - AIRLOCK_LENGTH / 2;

  panel([DOOR_WIDTH, AIRLOCK_LENGTH], materials.path, [0, 0.004, middleZ], [-HALF_TURN, 0, 0]);
  panel([DOOR_WIDTH, AIRLOCK_LENGTH], materials.ceiling, [0, DOOR_HEIGHT, middleZ], [HALF_TURN, 0, 0]);
  for (const side of [-1, 1]) {
    panel([HALLWAY, DOOR_HEIGHT], materials.hull, [(side * DOOR_WIDTH) / 2, DOOR_HEIGHT / 2, middleZ], [0, -side * HALF_TURN, 0]);
    lamp(new THREE.BoxGeometry(0.03, 0.05, HALLWAY), COLORS.blue, [side * 0.97, 2.1, middleZ]);
    block(side * (DOOR_WIDTH / 2 + WALL / 2), middleZ, WALL, HALLWAY);
    for (const z of [-0.9, 0.5]) box([0.12, DOOR_HEIGHT, 0.16], materials.petrol, [side * 0.96, DOOR_HEIGHT / 2, middleZ + z]);
  }
  glow(COLORS.blue, 1, [0, 2.1, middleZ]);

  // Two pipes on the ceiling, with the nozzles that clean the player and fill the tank
  const nozzles = [];
  for (const x of [-0.55, 0.55]) {
    pipe(0.045, HALLWAY, materials.steel, [x, DOOR_HEIGHT - 0.06, middleZ], [HALF_TURN, 0, 0]);
    for (const z of [-1, 0, 1]) {
      pipe(0.06, 0.1, materials.orange, [x, DOOR_HEIGHT - 0.13, middleZ + z]);
      nozzles.push([x, DOOR_HEIGHT - 0.18, middleZ + z]);
    }
  }
  const spray = createSpray(scene, nozzles, { fall: 2.1, size: 1.8 });
  const entry = createDoor(builder, scene, colliders, startZ - WALL / 2, 1, play);
  const exit = createDoor(builder, scene, colliders, startZ - AIRLOCK_LENGTH + WALL / 2, -1, play);

  return {
    middleZ,
    entry,
    exit,
    setSpray: spray.setOn,
    update(seconds) {
      for (const part of [entry, exit, spray]) part.update(seconds);
    },
  };
}
