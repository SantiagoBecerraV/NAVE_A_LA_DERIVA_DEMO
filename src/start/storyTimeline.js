// The views of the first screens, and the story of the game as data: what happens at each second, like in
// intro/timeline.js. The texts tell why the player is in the ship, and the story ends when the ship breaks.
import { follow } from '../intro/timeline.js';
import { getPlace } from './solarSystem.js';

const CUT = 0.01; // seconds between two shots
const TO_SATURN = 7.4;
const BESIDE = 11.6;
const BEHIND = 18;
const ACCIDENT = 22.7;
export const DURATION = 24.6;

const EARTH = getPlace('earth');
const SATURN = getPlace('saturn');
const JUPITER = getPlace('jupiter');
const [wayX, , wayZ] = SATURN.map((value, i) => value - EARTH[i]);
const COURSE = Math.atan2(-wayX, -wayZ); // the turn of a ship that flies from the Earth to Saturn

// A place next to a planet: meters to the sun, to its right side (seen from the sun) and up
function near([x, y, z], toSun, side, up) {
  const far = Math.hypot(x, z);
  const [sunX, sunZ] = [-x / far, -z / far];
  return [x + sunX * toSun + sunZ * side, y + up, z + sunZ * toSun - sunX * side];
}
// A place in the way to Saturn: from 0 (the Earth) to 1, and then meters to the right and up
function along(part, right = 0, up = 0) {
  const far = Math.hypot(wayX, wayZ);
  return [EARTH[0] + wayX * part - (wayZ / far) * right, up, EARTH[2] + wayZ * part + (wayX / far) * right];
}

// Where the camera is, and the point where it looks
export const COVER = [30, 28, 118, -13, -18, 0];
export const SETUP = [...near(JUPITER, 21, 7, 4), ...near(JUPITER, 0, -11, -5)];
// The ship floats without control in front of the cover. The size is the same as in the story.
export const ADRIFT = { place: [28, 21.9, 107.5], size: 0.24 };

// The ship leaves the Earth from the first place to the second one.
const [FROM, TO] = [near(EARTH, 1.5, -0.5, 0.3), near(EARTH, 3.2, 0.62, 0.7)];
const LEAVING = Math.atan2(FROM[0] - TO[0], FROM[2] - TO[2]);

// Each row is a time and the values at that time. Between two rows the values change softly.
const TRACKS = {
  camera: [
    [0, ...SETUP],
    [3.4, ...near(EARTH, 3.6, 2.6, 1.3), ...near(EARTH, 0, -2.2, 0.1)],
    [TO_SATURN - CUT, ...near(EARTH, 4.2, 2.2, 1.1), ...near(EARTH, 0.4, -2.3, 0.1)],
    [TO_SATURN, ...near(SATURN, 24, 9, 4.4), ...near(SATURN, 0, -4.5, 0)],
    [BESIDE - CUT, ...near(SATURN, 21, 8, 3.8), ...near(SATURN, 0, -4, 0)],
    [BESIDE, ...along(0.4, 2.15, 0.44), ...along(0.398, -0.4, -0.08)],
    [BEHIND - CUT, ...along(0.425, 1.85, 0.32), ...along(0.41, -0.4, -0.08)],
    [BEHIND, ...along(0.63, -0.5, 0.75), ...along(0.76, -1.1, -1.3)],
    [DURATION, ...along(0.645, -0.4, 0.62), ...along(0.76, -0.9, -1.3)],
  ],
  place: [
    [0, ...FROM],
    [2, ...FROM],
    [TO_SATURN - CUT, ...TO],
    [TO_SATURN, ...near(SATURN, 21.4, 6.9, 4.1)],
    [BESIDE - CUT, ...near(SATURN, 13, 1.6, 2.8)],
    [BESIDE, ...along(0.4)],
    [BEHIND - CUT, ...along(0.418)],
    [BEHIND, ...along(0.66)],
    [ACCIDENT, ...along(0.677)],
    [DURATION, ...along(0.683, 0.12, -0.08)],
  ],
  // The turns around x (look up), y (to the left) and z (around itself)
  angles: [
    [0, 0.14, LEAVING, 0],
    [TO_SATURN - CUT, 0.14, LEAVING, 0.35],
    [TO_SATURN, -0.12, COURSE + 0.42, 0],
    [BESIDE - CUT, -0.12, COURSE + 0.42, 0.3],
    [BESIDE, 0, COURSE, 0],
    [ACCIDENT, 0, COURSE, 0.12],
    [DURATION, 0.35, COURSE + 0.5, 1.1],
  ],
  size: [[TO_SATURN - CUT, 0.05], [TO_SATURN, 0.085], [BESIDE - CUT, 0.085], [BESIDE, 0.12]],
  push: [[0, 0.9], [BESIDE - CUT, 0.9], [BESIDE, 0.5], [ACCIDENT - 0.7, 0.5], [ACCIDENT - 0.5, 0.12], [ACCIDENT - 0.3, 0.45], [ACCIDENT, 0.3], [ACCIDENT + 0.12, 0]],
  blast: [[ACCIDENT - 0.02, 0], [ACCIDENT + 0.12, 1], [ACCIDENT + 0.9, 0.12], [DURATION, 0]],
  shake: [[ACCIDENT - 0.02, 0], [ACCIDENT, 1], [DURATION, 0]],
  // From 0 to 1 (black), like the closed eyes of the next scene
  dark: [[ACCIDENT + 0.6, 0], [DURATION - 0.3, 1]],
};

// The id is the name of the audio file in the folder "voice", and a line without id is the next sentence of the same
// audio. To change a text, its audio has to be made again.
export const LINES = [
  { id: 'crew', from: 1.4, to: 3.45, text: 'Somos trabajadores espaciales.' },
  { from: 3.5, to: 7.1, text: 'Salimos de la Tierra para hacer una investigación en Saturno.' },
  { id: 'team', from: 7.9, to: 10.6, text: 'El resto del equipo nos espera en la estación.' },
  { id: 'sleep', from: 12.2, to: 13.6, text: 'El viaje es largo.' },
  { from: 13.7, to: 17.3, text: 'Por eso duermes en una cápsula, mientras yo piloto la nave.' },
  { id: 'accident', from: 18.4, to: 20.1, text: 'Todo iba según el plan.' },
  { from: 20.7, to: ACCIDENT, text: 'Hasta que hubo un accidente…' },
];

// Things that happen once.
export const EVENTS = [
  { time: 0.1, name: 'engine' },
  { time: ACCIDENT, name: 'explosion' },
  ...LINES.filter(({ id }) => id).map(({ id, from }) => ({ time: from, name: 'voice', id })),
];

const SHOTS = [0, TO_SATURN, BESIDE, BEHIND];

// "isStill" is for the people who asked their computer for less movement: the camera only changes with each shot.
export function getMoment(time, isStill = false) {
  const moment = {};
  for (const [name, track] of Object.entries(TRACKS)) {
    const values = follow(track, time);
    moment[name] = values.length === 1 ? values[0] : values;
  }
  if (isStill) {
    const shot = SHOTS.findLast((start) => time >= start);
    moment.camera = follow(TRACKS.camera, shot === 0 ? 3.4 : shot);
    moment.shake = 0;
  }
  moment.line = LINES.find(({ from, to }) => time >= from && time < to)?.text ?? '';
  return moment;
}
