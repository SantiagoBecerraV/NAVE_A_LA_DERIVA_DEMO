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

// The second bridge fails when the player is on it. First its left end goes down a little. When the player is out, that
// end falls and the container hangs from two latches. Then one of them breaks, and later the other one.
const BRIDGE = getBridge(TRIPS[1]);
const STRAIN_X = -1.1;
const STRAIN_ANGLE = 0.08; // radians, like all these angles
const HANG_ANGLE = 0.46;
const SLIP = { angle: 0.12, twist: -0.3, seconds: 0.26 };
const HIT_SECONDS = 0.62; // all of these start when the player is out
const SLIP_SECONDS = 1.25;
export const HANG_SECONDS = 2; // enough to turn around and see it
const CLASH_SECONDS = 0.42; // after it falls, one corner hits the platform. That makes it turn and pushes it away.
const WEIGHT = 6.5; // meters per second, each second
const SPEED_AFTER_CLASH = 2.2;
const TOP_SPEED = 11; // outside the ship there is no weight, so the speed does not change
const GONE_SECONDS = 16;
const BOUNCE = 0.25;

// What the player hears and feels in each moment of the fall
export const FALL_EVENTS = [
  { seconds: HIT_SECONDS, sound: 'bridgeHangs', shake: 0.5 },
  { seconds: SLIP_SECONDS, sound: 'bridgeSlips', shake: 0.3 },
  { seconds: HANG_SECONDS, sound: 'bridgeFalls', shake: 0.2 },
  { seconds: HANG_SECONDS + CLASH_SECONDS, sound: 'bridgeClashes', shake: 0.4 },
];

export const isOnWeakPart = ({ x, z }) => x > STRAIN_X && x < BRIDGE.maxX && z > BRIDGE.minZ && z < BRIDGE.maxZ;
export const isOutOfBridge = ({ x }) => x > BRIDGE.maxX + PLAYER_RADIUS;
// Behind the player, because the left end is too low to go back.
export const BACK_BARRIER = area(BRIDGE.minX - 0.3, BRIDGE.minX, BRIDGE.minZ, BRIDGE.maxZ);

// Goes down fast, and shakes a little before it stops.
const sink = (seconds, speed) => 1 - Math.exp(-speed * seconds) * Math.cos(speed * 2.2 * seconds);

// Something heavy that falls faster and faster until it hits, and then jumps once. From 0 to 1, the place of the hit.
function drop(seconds, hitSeconds) {
  if (seconds <= 0) return 0;
  if (seconds < hitSeconds) return (seconds / hitSeconds) ** 2;
  const jump = Math.min(1, (seconds - hitSeconds) / (2 * BOUNCE * hitSeconds));
  return 1 - 4 * BOUNCE ** 2 * jump * (1 - jump);
}

// How many meters it goes down with its weight, from a first speed
function getFall(seconds, speed) {
  const fast = Math.min(seconds, (TOP_SPEED - speed) / WEIGHT);
  return speed * fast + (WEIGHT / 2) * fast ** 2 + TOP_SPEED * (seconds - fast);
}

// The place of the container and its angles: "angle" lowers its left end, "twist" lowers one side and "turn" looks to
// another place. "strain" and "fall" are the seconds since each part started, or null.
export function getBrokenPose(strain, fall) {
  const held = Math.min(fall ?? 0, HANG_SECONDS); // seconds on the latches, and then without them
  const free = (fall ?? 0) - held;
  const slip = drop(held - SLIP_SECONDS, SLIP.seconds);
  let angle = STRAIN_ANGLE * sink(strain, 5) + (HANG_ANGLE - STRAIN_ANGLE) * drop(held - 0.12, HIT_SECONDS - 0.12) + SLIP.angle * slip;
  let twist = SLIP.twist * slip;

  // It turns around the corner of the last latch.
  const [half, width] = [CONTAINER.length / 2, CONTAINER.width / 2];
  const position = {
    x: BRIDGE.maxX - Math.cos(angle) * half - Math.sin(angle) * Math.sin(twist) * width,
    y: -Math.sin(angle) * half + Math.cos(angle) * Math.sin(twist) * width,
    z: BRIDGE.maxZ - Math.cos(twist) * width,
  };
  if (free === 0) return { ...position, angle, twist, turn: 0, isGone: false };

  // In the air it turns around its middle, which is under the middle of its top.
  const move = (sign) => {
    position.x -= sign * Math.sin(angle) * Math.cos(twist) * (CONTAINER.height / 2);
    position.y += sign * Math.cos(angle) * Math.cos(twist) * (CONTAINER.height / 2);
    position.z += sign * Math.sin(twist) * (CONTAINER.height / 2);
  };
  move(-1);
  const before = Math.min(free, CLASH_SECONDS);
  const after = free - before;
  angle += 0.4 * before + 1.15 * after;
  twist -= 0.3 * before + 0.8 * after;
  move(1);
  return {
    x: position.x - 2.2 * after,
    y: position.y - getFall(before, 0) - getFall(after, SPEED_AFTER_CLASH),
    z: position.z - (0.9 * after ** 2) / (1 + 0.15 * after), // little by little, the ship leaves it behind
    angle,
    twist,
    turn: 0.5 * after,
    isGone: free > GONE_SECONDS,
  };
}

// How far the feet of the player go down on the bridge
export function getDrop({ x, z }, { angle }) {
  return x > BRIDGE.minX && x < BRIDGE.maxX && z > BRIDGE.minZ && z < BRIDGE.maxZ ? (BRIDGE.maxX - x) * Math.sin(angle) : 0;
}
