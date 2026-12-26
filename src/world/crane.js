// The plan of the cargo bay: platforms over the void, and a crane that puts containers between them, like bridges.
// Pure math only, so it is easy to test.
// x and z are inside the room: z = 0 is the entrance and it goes down to the exit. y = 0 is the floor.
import { PLAYER_RADIUS } from './movement.js';

export const CARGO_LENGTH = 21;
export const CARGO_SIDE = 6; // from the middle to each side wall
export const CONTAINER = { width: 2.2, height: 2, length: 4.4 };
const CARRY_Y = 4.2; // the containers travel at this height, above the player
const SHELF_Y = -0.6; // the ones that wait are a bit under the floor
const SPEED = 5.5; // meters per second

const area = (minX, maxX, minZ, maxZ) => ({ minX, maxX, minZ, maxZ });

// Entrance, left, right and exit
export const PLATFORMS = [
  area(-CARGO_SIDE, CARGO_SIDE, -4, 0),
  area(-CARGO_SIDE, -2.2, -13, -8.4),
  area(2.2, CARGO_SIDE, -13, -8.4),
  area(-CARGO_SIDE, CARGO_SIDE, -CARGO_LENGTH, -17.4),
];

// The parts of the void that never have a bridge
export const PITS = [
  area(-CARGO_SIDE, -5.2, -8.4, -4),
  area(-3, CARGO_SIDE, -8.4, -4),
  area(-2.2, 2.2, -9.6, -8.4),
  area(-2.2, 2.2, -13, -11.8),
  area(-CARGO_SIDE, 3, -17.4, -13),
  area(5.2, CARGO_SIDE, -17.4, -13),
];

// Where the crane takes each container and where it leaves it, in the order of the repairs. The place is the middle
// of its top, so with y = 0 it is level with the floor. A turned container goes from left to right.
export const TRIPS = [
  { from: { x: -4.1, y: CARRY_Y, z: -6.2 }, to: { x: -4.1, y: 0, z: -6.2 }, turn: 0 },
  { from: { x: 3.6, y: SHELF_Y, z: -6.2 }, to: { x: 0, y: 0, z: -10.7 }, turn: Math.PI / 2 },
  { from: { x: -2.4, y: SHELF_Y, z: -15.2 }, to: { x: 4.1, y: 0, z: -15.2 }, turn: 0 },
];

// The part of the void that a container covers at the end of its trip
export function getBridge({ to: { x, z }, turn }) {
  const { width, length } = CONTAINER;
  const [sizeX, sizeZ] = turn ? [length, width] : [width, length];
  return area(x - sizeX / 2, x + sizeX / 2, z - sizeZ / 2, z + sizeZ / 2);
}

const above = ({ x, z }) => ({ x, y: CARRY_Y, z });

// All the steps of each trip. The place is the one of the claw, "grip" is 1 when the claw is closed, and "latch" is 1
// when the platforms hold the container. A step without seconds lasts as long as its movement.
const ALL_STEPS = TRIPS.map(({ from, to, turn }, index) => {
  const last = TRIPS[index - 1];
  // The crane already holds the first container.
  const start = last ? { ...above(last.to), turn: last.turn, grip: 0, latch: 0 } : { ...from, turn, grip: 1, latch: 0 };
  const take = [
    { ...above(from), turn, sound: 'craneMoves' },
    { ...from, sound: 'craneGoesDown' },
    { grip: 1, seconds: 0.7, sound: 'clawCloses' },
    { ...above(from), sound: 'craneLifts' },
    { ...above(to), sound: 'craneMoves' },
  ];
  const leave = [
    { ...to, sound: 'craneGoesDown' },
    { latch: 1, seconds: 1.3, sound: 'weld' },
    { grip: 0, seconds: 0.5, sound: 'clawOpens' },
    { ...above(to), sound: 'craneMoves' },
  ];
  return [...(last ? take : []), ...leave].reduce(
    (steps, change) => {
      const before = steps.at(-1);
      const step = { ...before, ...change };
      const distance = Math.hypot(step.x - before.x, step.y - before.y, step.z - before.z);
      return [...steps, { ...step, seconds: change.seconds ?? distance / SPEED }];
    },
    [{ ...start, seconds: 0 }],
  );
});

export const getTripSeconds = (index) => ALL_STEPS[index].reduce((total, { seconds }) => total + seconds, 0);

// Where everything is during a trip. Progress goes from 0 to 1.
export function getCranePose(index, progress) {
  const steps = ALL_STEPS[index];
  const { from, to } = TRIPS[index];
  let rest = progress * getTripSeconds(index);
  let number = 1;
  while (number < steps.length - 1 && rest > steps[number].seconds) {
    rest -= steps[number].seconds;
    number += 1;
  }

  const [before, step] = [steps[number - 1], steps[number]];
  const part = Math.min(1, rest / step.seconds);
  const soft = part * part * (3 - 2 * part); // starts and stops softly
  const pose = {};
  for (const name of ['x', 'y', 'z', 'turn', 'grip', 'latch']) pose[name] = before[name] + (step[name] - before[name]) * soft;

  const { x, y, z } = pose;
  const isCarried = before.grip === 1 && before.latch === 0;
  const container = isCarried ? { x, y, z } : before.latch === 1 ? to : from;
  return { ...pose, container, step: number, sound: step.sound, seconds: step.seconds };
}

// The second bridge fails when the player is on it. First its left end goes down and it hangs from the right one.
// It waits like that until the player is out, and then it falls.
const BRIDGE = getBridge(TRIPS[1]);
const STRAIN_X = -1.1;
const STRAIN_ANGLE = 0.08; // radians
const HANG_ANGLE = 0.46;
export const HANG_SECONDS = 2; // enough to turn around and see it
const WEIGHT = 5; // the ship is broken, so things fall slowly: meters per second, each second
const TOP_SPEED = 11;
const GONE_SECONDS = 16;

export const isOnWeakPart = ({ x, z }) => x > STRAIN_X && x < BRIDGE.maxX && z > BRIDGE.minZ && z < BRIDGE.maxZ;
export const isOutOfBridge = ({ x }) => x > BRIDGE.maxX + PLAYER_RADIUS;
// Behind the player, because the left end is too low to go back.
export const BACK_BARRIER = area(BRIDGE.minX - 0.3, BRIDGE.minX, BRIDGE.minZ, BRIDGE.maxZ);

// Goes down fast, and bounces a little before it stops.
const bounce = (seconds, speed) => (seconds <= 0 ? 0 : 1 - Math.exp(-speed * seconds) * Math.cos(speed * 2.2 * seconds));

// The place of the container and its angle. "strain" and "fall" are the seconds since each part started, or null.
export function getBrokenPose(strain, fall) {
  const free = Math.max(0, (fall ?? 0) - HANG_SECONDS); // seconds without anything that holds it
  const angle =
    STRAIN_ANGLE * bounce(strain, 5) + (HANG_ANGLE - STRAIN_ANGLE) * bounce((fall ?? 0) - 0.15, 4) + free * 0.55;
  const fast = TOP_SPEED / WEIGHT; // outside the ship there is no weight, so the speed does not change
  const down = free < fast ? (WEIGHT / 2) * free ** 2 : (WEIGHT / 2) * fast ** 2 + TOP_SPEED * (free - fast);
  const half = CONTAINER.length / 2;
  return {
    // It goes away from the player, who looks at it from the right platform.
    x: BRIDGE.maxX - Math.cos(angle) * half - Math.min(free, fast) * 1.9,
    y: -Math.sin(angle) * half - down,
    z: TRIPS[1].to.z - Math.max(0, free - fast) * 6,
    angle,
    isGone: free > GONE_SECONDS,
  };
}

// How far the feet of the player go down on the bridge
export function getDrop({ x, z }, { angle }) {
  return x > BRIDGE.minX && x < BRIDGE.maxX && z > BRIDGE.minZ && z < BRIDGE.maxZ ? (BRIDGE.maxX - x) * Math.sin(angle) : 0;
}
