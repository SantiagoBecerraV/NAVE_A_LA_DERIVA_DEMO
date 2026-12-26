// The plan of the cargo bay: platforms over a deep pit, and a crane that puts containers between them, like bridges.
// Pure math only, so it is easy to test.
// x and z are inside the room: z = 0 is the entrance and it goes down to the exit. y = 0 is the floor.

export const CARGO_LENGTH = 21;
export const CARGO_SIDE = 6; // from the middle to each side wall
export const PIT_DEPTH = 5;
export const CONTAINER = { width: 2.2, height: 2, length: 4.4 };
const CARRY_Y = 4.2; // the containers travel at this height, above the player
const SPEED = 4.5; // meters per second

const area = (minX, maxX, minZ, maxZ) => ({ minX, maxX, minZ, maxZ });

// Entrance, left, right and exit
export const PLATFORMS = [
  area(-CARGO_SIDE, CARGO_SIDE, -4, 0),
  area(-CARGO_SIDE, -2.2, -13, -8.4),
  area(2.2, CARGO_SIDE, -13, -8.4),
  area(-CARGO_SIDE, CARGO_SIDE, -CARGO_LENGTH, -17.4),
];

// The parts of the pit that never have a bridge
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
const ON_THE_BOTTOM = CONTAINER.height - PIT_DEPTH;
export const TRIPS = [
  { from: { x: -4.1, y: CARRY_Y, z: -6.2 }, to: { x: -4.1, y: 0, z: -6.2 }, isTurned: false },
  { from: { x: 3.6, y: ON_THE_BOTTOM, z: -6.2 }, to: { x: 0, y: 0, z: -10.7 }, isTurned: true },
  { from: { x: -2.4, y: ON_THE_BOTTOM, z: -15.2 }, to: { x: 4.1, y: 0, z: -15.2 }, isTurned: false },
];

// The part of the pit that a container covers at the end of its trip
export function getBridge({ to: { x, z }, isTurned }) {
  const { width, length } = CONTAINER;
  const [sizeX, sizeZ] = isTurned ? [length, width] : [width, length];
  return area(x - sizeX / 2, x + sizeX / 2, z - sizeZ / 2, z + sizeZ / 2);
}

const above = ({ x, z }) => ({ x, y: CARRY_Y, z });
const getDistance = (a, b) => Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z);

// The points where the hook goes. The crane already holds the first container.
function getPoints(index) {
  const { from, to } = TRIPS[index];
  if (index === 0) return [from, to];
  const start = TRIPS[index - 1].to;
  return [start, above(start), above(from), from, above(from), above(to), to];
}

export function getTripSeconds(index) {
  const points = getPoints(index);
  return points.slice(1).reduce((total, point, i) => total + getDistance(points[i], point), 0) / SPEED;
}

// Where the hook and the container are. Progress goes from 0 to 1.
export function getCranePose(index, progress) {
  const points = getPoints(index);
  const { from } = TRIPS[index];
  let rest = progress * getTripSeconds(index) * SPEED; // meters
  let step = 0;
  while (step < points.length - 2 && rest > getDistance(points[step], points[step + 1])) {
    rest -= getDistance(points[step], points[step + 1]);
    step += 1;
  }

  const [a, b] = [points[step], points[step + 1]];
  const part = Math.min(1, rest / getDistance(a, b));
  const soft = part * part * (3 - 2 * part); // starts and stops softly
  const hook = { x: a.x + (b.x - a.x) * soft, y: a.y + (b.y - a.y) * soft, z: a.z + (b.z - a.z) * soft };
  return { hook, container: step >= points.indexOf(from) ? hook : from };
}
