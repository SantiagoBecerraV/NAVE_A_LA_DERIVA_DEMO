// Shape and movements of the bridge, the room of level 5. Pure math only (no Three.js), so it is easy to test.
// z = 0 is the entrance. An angle of 0 looks to the front of the ship, and it grows to the right.
export const BRIDGE_RADIUS = 7;
const PARTS = 25; // straight parts of the round wall. An odd number, so there is no post at the center of the window.
const PART = (Math.PI * 2) / PARTS;
const WINDOW_ANGLE = 1.3; // radians, at each side of the front

// The wall of the door is flat and takes the place of two parts.
export const DOOR_WALL_WIDTH = 2 * BRIDGE_RADIUS * Math.sin(PART);
export const CENTER_Z = -BRIDGE_RADIUS * Math.cos(PART);

const getPoint = (angle) => ({ x: Math.sin(angle) * BRIDGE_RADIUS, z: CENTER_Z - Math.cos(angle) * BRIDGE_RADIUS });

// The other parts. Each one is a line on the floor.
export const WALLS = Array.from({ length: PARTS - 2 }, (_, i) => {
  const from = -Math.PI + PART * (i + 1);
  const [start, end] = [getPoint(from), getPoint(from + PART)];
  const angle = from + PART / 2;
  return { x: start.x, z: start.z, toX: end.x, toZ: end.z, radius: 0, angle, isWindow: Math.abs(angle) < WINDOW_ANGLE };
});

export const TABLE = { x: 0, z: CENTER_Z, radius: 1.1 };

// In the order the player repairs them: left, right and front.
export const TERMINALS = [
  { x: -5.7, z: CENTER_Z, turn: Math.PI / 2 },
  { x: 5.7, z: CENTER_Z, turn: -Math.PI / 2 },
  { x: 0, z: CENTER_Z - 4.4, turn: 0 },
];

export const TURN = 1.4; // radians that the ship turns to look at the station
export const LAUNCH_SECONDS = 12;
const COUNT = 3; // seconds before the engines start
const FAR = 190; // meters to the station
const NEAR = 75;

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
