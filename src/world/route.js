// The way of the robot when it takes the heavy load away from the exit. Pure math only, so it is easy to test.
// x and z are inside the workshop: z = 0 is the entrance and it goes down to the exit.
import { PLAYER_RADIUS } from './movement.js';

export const WORKSHOP_LENGTH = 13;
export const DOCK_Z = -6; // where the robot waits
export const ROBOT_RADIUS = 0.7;
export const LOAD_RADIUS = 1.05;
export const LOAD_LIFT = 0.3; // how high the robot holds the load
export const LOAD_REACH = 1.38; // meters between the middle of the robot and the middle of the load
const LOAD_Z = -WORKSHOP_LENGTH + 0.8;
const STRIDE = 1.9; // meters of two footsteps

// Turn is 0 when the robot looks at the entrance. The others go from 0 to 1: "dock" puts the body
// on the legs, "free" takes the chains away, "arms" goes to the load and "lift" raises it.
const START = { x: 0, z: DOCK_Z, turn: 0, dock: 0, free: 0, arms: 0, lift: 0 };
// What changes in each step, how long it takes and the sound at its start.
const CHANGES = [
  { seconds: 1.2, dock: 1, sound: 'robotDock' },
  { seconds: 0.9, turn: Math.PI, free: 1 },
  { seconds: 2.6, z: LOAD_Z + LOAD_REACH },
  { seconds: 0.6, arms: 1 },
  { seconds: 1.1, lift: 1, sound: 'robotLift' },
  { seconds: 1.8, z: -8.4 },
  { seconds: 1.2, turn: Math.PI * 1.5 },
  { seconds: 1.7, x: -3 },
  { seconds: 0.8, lift: 0, sound: 'robotDrop' },
  { seconds: 0.6, arms: 0 },
  { seconds: 0.9, x: -2.2 }, // walks back, so its arms do not touch the load when it turns
  { seconds: 1, turn: Math.PI * 2 },
];
const STEPS = CHANGES.reduce((steps, change) => [...steps, { ...steps.at(-1), sound: undefined, ...change }], [START]);
const TAKE_STEP = STEPS.findIndex(({ lift }) => lift === 1); // the load moves with the robot from this step...
const PUT_STEP = STEPS.findLastIndex(({ arms }) => arms === 1); // ...to this one

export const ROUTE_SECONDS = CHANGES.reduce((total, { seconds }) => total + seconds, 0);

const getFront = ({ x, z, turn }) => ({
  x: x + Math.sin(turn) * LOAD_REACH,
  z: z + Math.cos(turn) * LOAD_REACH,
  turn,
});

// Meters of a step, less than 0 if the robot walks back.
function getLength(from, to) {
  const [x, z] = [to.x - from.x, to.z - from.z];
  return Math.hypot(x, z) * Math.sign(x * Math.sin(to.turn) + z * Math.cos(to.turn));
}

// Where the robot and the load are after some seconds.
export function getRobotPose(time) {
  let index = 1;
  let rest = time;
  while (index < STEPS.length - 1 && rest > STEPS[index].seconds) {
    rest -= STEPS[index].seconds;
    index += 1;
  }

  const [from, to] = [STEPS[index - 1], STEPS[index]];
  const part = Math.min(1, rest / to.seconds);
  const progress = part * part * (3 - 2 * part); // starts and stops softly
  const robot = {};
  for (const name of Object.keys(START)) robot[name] = from[name] + (to[name] - from[name]) * progress;

  // How far apart the legs are, from -1 to 1. They are together at the start and at the end of each step.
  const walked = getLength(from, to) * progress;
  robot.swing = Math.sin((walked / STRIDE) * Math.PI * 2) * Math.min(1, part * 5, (1 - part) * 5);

  const load = getFront(index < TAKE_STEP ? STEPS[TAKE_STEP] : index > PUT_STEP ? STEPS[PUT_STEP] : robot);
  return {
    robot,
    load: { ...load, y: robot.lift * LOAD_LIFT },
    // To know when there is something new to hear
    step: index,
    sound: to.sound,
    footsteps: Math.floor((Math.abs(walked) / STRIDE) * 2),
  };
}

// True if the player touches one of these circles.
export function isInTheWay(player, circles) {
  return circles.some(({ x, z, radius }) => Math.hypot(player.x - x, player.z - z) < radius + PLAYER_RADIUS);
}
