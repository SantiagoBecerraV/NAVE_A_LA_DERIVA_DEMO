// Shape and movements of the bridge, the room of level 5. Pure math only (no Three.js), so it is easy to test.
// It is the nose of the ship: round at the back and pointed at the front. z = 0 is the entrance.
export const SILL = 0.65; // height where the windows start
const HEAD = 1.8; // the windows lean, so at this height there is less room than on the floor
const LEAN_Z = -6.5; // the windows lean to this place

// The right half, from the entrance to the nose: x and z on the floor, height of the top of the wall,
// how much of its width is left there, and the height of the ceiling in the middle.
const RIGHT = [
  [2.3, 0, 3.9, 1, 4.5],
  [4.7, -1.2, 4.2, 0.96, 4.9],
  [6.2, -3.4, 4.4, 0.93, 5.1],
  [6.7, -6.2, 4.4, 0.9, 5.15],
  [6.3, -9, 4.2, 0.86, 4.95],
  [5.2, -11.7, 4, 0.84, 4.6],
  [3.6, -14, 3.75, 0.82, 4.15],
  [1.8, -15.4, 3.5, 0.8, 3.65],
];
export const FIRST_WINDOW = 2; // the walls before this rib are not windows
export const FIRST_SKYLIGHT = 3; // the ceiling before this rib is not a window

// Each rib is a point on the floor, one at the top of the wall and one in the middle of the ceiling.
export const RIBS = RIGHT.map(([x, z, height, lean, middle]) => {
  const topZ = LEAN_Z + (z - LEAN_Z) * lean;
  return { floor: [x, 0, z], sill: [x, SILL, z], top: [x * lean, height, topZ], middle: [0, middle, topZ] };
});

// Where the player can walk: the outline of the room at the height of the head.
const right = RIBS.map(({ sill, top }) => {
  const part = (HEAD - SILL) / (top[1] - SILL);
  return { x: sill[0] + (top[0] - sill[0]) * part, z: sill[2] + (top[2] - sill[2]) * part };
});
export const OUTLINE = [...right, ...right.map(({ x, z }) => ({ x: -x, z })).reverse()];
// The wall of the entrance has a door, so it is not here.
export const WALLS = OUTLINE.slice(1).map(({ x, z }, i) => ({ x: OUTLINE[i].x, z: OUTLINE[i].z, toX: x, toZ: z, radius: 0.2 }));

export const TABLE = { x: 0, z: -4.4, radius: 1.35 };

// The three terminals are one big computer around the pilot, in the order the player repairs them: left, right and front.
export const PILOT = { x: 0, z: -9.7 };
const ANGLES = [-1.07, 1.07, 0];
const getPlace = (angle, distance) => ({ x: Math.sin(angle) * distance, z: PILOT.z - Math.cos(angle) * distance });
export const DESK_WIDTH = 2.5;
export const DESKS = ANGLES.map((angle) => ({ ...getPlace(angle, 2.6), turn: -angle }));
// The narrow pieces between two desks
export const CORNERS = [-0.535, 0.535].map((angle) => ({ ...getPlace(angle, 2.78), turn: -angle }));
export const TERMINALS = ANGLES.map((angle) => getPlace(angle, 2.25));
export const DESK_WALLS = DESKS.map(({ x, z, turn }) => {
  const [sideX, sideZ] = [(Math.cos(turn) * DESK_WIDTH) / 2, (-Math.sin(turn) * DESK_WIDTH) / 2];
  return { x: x - sideX, z: z - sideZ, toX: x + sideX, toZ: z + sideZ, radius: 0.42 };
});

// Where the chair of the pilot stops, seen from the middle: beside the table, at each computer, and in the middle
// to see the trip. It always looks to its angle, so with a negative distance it is behind the middle.
// "look" is how much the head goes up there (radians).
export const STOPS = [{ angle: 0, distance: -1.75 }, ...ANGLES.map((angle) => ({ angle, distance: 1.3 })), { angle: 0, distance: -0.3, look: 0.2 }];
export const CHAIR = { ...getPlace(STOPS[0].angle, STOPS[0].distance), radius: 0.52 };

// The trip of the chair between two stops. It only turns in the middle, because it moves on rails.
export function getRide(from, to) {
  const [start, end] = [STOPS[from], STOPS[to]];
  const places = start.angle === end.angle ? [start, end] : [start, { ...start, distance: 0 }, { ...end, distance: 0 }, end];
  const steps = places.slice(1).map((place, i) => {
    const [distance, angle] = [Math.abs(place.distance - places[i].distance), Math.abs(place.angle - places[i].angle)];
    return { from: places[i], to: place, seconds: 0.45 + distance / 1.35 + angle / 1.5 };
  });
  const startOf = (step) => steps.slice(0, step).reduce((sum, { seconds }) => sum + seconds, 0);
  const getStep = (time) => Math.max(0, steps.findLastIndex((_, i) => time >= startOf(i)));
  return {
    steps,
    duration: startOf(steps.length),
    getStep,
    getPlace(time) {
      const step = getStep(time);
      const part = Math.min(1, (time - startOf(step)) / steps[step].seconds);
      const soft = part * part * (3 - 2 * part);
      const mix = (name) => steps[step].from[name] + (steps[step].to[name] - steps[step].from[name]) * soft;
      return { ...getPlace(mix('angle'), mix('distance')), angle: mix('angle') };
    },
  };
}

// A place against the wall between two ribs. Its turn looks to the inside of the room.
function getWallPlace(side, rib, distance, width, depth) {
  const [a, b] = [RIGHT[rib], RIGHT[rib + 1]];
  const length = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const [wayX, wayZ] = [(side * (b[0] - a[0])) / length, (b[1] - a[1]) / length];
  const [inX, inZ] = [side * wayZ, -side * wayX];
  const [x, z] = [(side * (a[0] + b[0])) / 2 + inX * distance, (a[1] + b[1]) / 2 + inZ * distance];
  const half = width / 2 - depth / 2;
  const wall = { x: x - wayX * half, z: z - wayZ * half, toX: x + wayX * half, toZ: z + wayZ * half, radius: depth / 2 };
  return { side, x, z, turn: Math.atan2(inX, inZ), wall };
}
export const CABINETS = [-1, 1].map((side) => getWallPlace(side, 1, 0.34, 2, 0.42));
export const SEATS = [-1, 1].map((side) => getWallPlace(side, 2, 0.4, 2.4, 0.54));

// Everything that the player cannot walk through, but the wall of the door
export const OBSTACLES = [...WALLS, { ...TABLE, radius: TABLE.radius + 0.12 }, CHAIR, ...DESK_WALLS, ...[...CABINETS, ...SEATS].map(({ wall }) => wall)];

// Radians that the ship turns to look at the station. Before that, the wall of the entrance hides it.
export const TURN = 2.5;
export const LAUNCH_SECONDS = 13;
const COUNT = 3; // seconds before the engines start
const FAR = 240; // meters to the station
const NEAR = 78;

// The engines, from progress 0 to 1: the number of the countdown (0 when it is over), how strong they push,
// how much the ship shakes, and the distance to the station.
export function getLaunch(progress) {
  const time = progress * LAUNCH_SECONDS;
  const flight = Math.max(0, (time - COUNT) / (LAUNCH_SECONDS - COUNT));
  const push = Math.max(0, Math.sin(Math.PI * Math.sqrt(flight))); // strong at the start, and calm at the end
  return {
    number: Math.max(0, COUNT - Math.floor(time)),
    push,
    shake: push * 0.45,
    distance: FAR + (NEAR - FAR) * flight ** 2 * (3 - 2 * flight),
  };
}
