// The way of the robot when it takes the box away from the exit. Pure math only, so it is easy to test.
// x and z are inside the workshop: z = 0 is the entrance and it goes down to the exit.
import { PLAYER_RADIUS } from './movement.js';

export const ROBOT_RADIUS = 0.65;
export const BOX_RADIUS = 0.95;
const REACH = 1.35; // meters between the robot and the box that it holds
const LIFT = 0.3; // how high it holds the box

// Where the robot is at the end of each step. Turn is 0 when it looks at the entrance.
// "arms" and "lift" go from 0 (down) to 1 (up).
const STEPS = [
  { seconds: 0, x: 0, z: -5.5, turn: 0, arms: 0, lift: 0 },
  { seconds: 0.8, x: 0, z: -5.5, turn: Math.PI, arms: 0, lift: 0 },
  { seconds: 2.2, x: 0, z: -9.85, turn: Math.PI, arms: 0, lift: 0 },
  { seconds: 0.6, x: 0, z: -9.85, turn: Math.PI, arms: 1, lift: 0 },
  { seconds: 0.7, x: 0, z: -9.85, turn: Math.PI, arms: 1, lift: 1 },
  { seconds: 1.4, x: 0, z: -7.2, turn: Math.PI, arms: 1, lift: 1 },
  { seconds: 0.9, x: 0, z: -7.2, turn: Math.PI * 1.5, arms: 1, lift: 1 },
  { seconds: 1.3, x: -2.6, z: -7.2, turn: Math.PI * 1.5, arms: 1, lift: 1 },
  { seconds: 0.7, x: -2.6, z: -7.2, turn: Math.PI * 1.5, arms: 1, lift: 0 },
  { seconds: 0.5, x: -2.6, z: -7.2, turn: Math.PI * 1.5, arms: 0, lift: 0 },
];
const TAKE_STEP = 4; // from this step the box moves with the robot

export const ROUTE_SECONDS = STEPS.reduce((total, { seconds }) => total + seconds, 0);

const getFront = ({ x, z, turn }) => ({ x: x + Math.sin(turn) * REACH, z: z + Math.cos(turn) * REACH });

// Where the robot and the box are after some seconds.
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
  const mix = (name) => from[name] + (to[name] - from[name]) * progress;
  const robot = { x: mix('x'), z: mix('z'), turn: mix('turn'), arms: mix('arms'), lift: mix('lift') };
  return { robot, box: { ...getFront(index < TAKE_STEP ? STEPS[TAKE_STEP] : robot), y: robot.lift * LIFT, turn: robot.turn } };
}

// True if the player touches one of these circles.
export function isInTheWay(player, circles) {
  return circles.some(({ x, z, radius }) => Math.hypot(player.x - x, player.z - z) < radius + PLAYER_RADIUS);
}
