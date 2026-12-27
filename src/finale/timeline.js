// The two scenes of the end as data: what happens at each second, like in intro/timeline.js.
// Every moment depends only on the time, so a scene can be paused or skipped at any point.
import { follow } from '../intro/timeline.js';
import { HALL_START } from '../world/hall.js';
import { SHUTTLE_PORT } from '../world/station.js';

const EYES = 1.65; // height
const CUT = 0.01; // seconds between two shots

// Outside, the station is at the origin and its door looks to +z. The ship comes from there with its nose to -z.
export const DOCKED = 41.4; // z of the middle of the ship when it touches the station
const TOUCH = 18;
const BLACK = 21.4;
const OPEN = 24.6;

// Each row is a time and the values at that time. Between two rows the values change softly.
const docking = {
  duration: 31.5,
  // Where the camera is, and the point where it looks
  places: [{ time: 0, place: 'outside' }, { time: BLACK, place: 'hall' }],
  tracks: {
    camera: [
      // Behind the ship
      [0, 26, 17, 236, 0, 2, 120],
      [7, 24, 11, 168, 0, 3, 60],
      // From the station
      [7 + CUT, 44, 15, 34, 0, 1, 66],
      [13.4, 34, 9, 26, 0, 0, 46],
      // Close to the door
      [13.4 + CUT, 11, 5.5, 10.5, 0, 0, 27],
      [BLACK - CUT, 13.5, 6.5, 12, 0, 0, 24],
      // Inside the tube, on foot. Here z starts at the closed end.
      [BLACK, 0, EYES, -0.9, 0, EYES, -5],
      [23, 0, EYES, -1.6, 0, EYES, -6],
      [26, 0, EYES, -3.6, 0, EYES, -9],
      [28.4, 0, EYES, -6.6, -2.5, 1.95, -13],
      [30, 0, EYES, HALL_START.z + 0.1, 2, 1.8, -13],
      [31.5, HALL_START.x, EYES, HALL_START.z, 0, EYES, -16],
    ],
    // Middle of the ship (z)
    ship: [[0, 205], [7, 118], [7 + CUT, 104], [13.4, 58], [13.4 + CUT, 52], [TOUCH, DOCKED]],
    push: [[0, 0.8], [3, 0.6], [6, 0]],
    shake: [[TOUCH - CUT, 0], [TOUCH, 0.7], [19.2, 0]],
    eyes: [[0, 0], [1.2, 1], [BLACK - 1, 1], [BLACK, 0], [BLACK + 0.3, 0], [BLACK + 1.3, 1]],
    bands: [[30.4, 1], [31.5, 0]],
    door: [[OPEN, 0], [OPEN + 1.4, 1], [29.2, 1], [30.4, 0]],
  },
  // The id is the name of the audio file in the folder "voice", like in the opening scene.
  lines: [
    { id: 'sighted', from: 1.2, to: 5.6, text: 'Estación a la vista. Apagando los motores.' },
    { id: 'approaching', from: 9, to: 13, text: 'Acercándose a la puerta de acople.' },
    { id: 'docked', from: 18.8, to: 21.2, text: 'Acople completo.' },
    { id: 'arrived', from: 27, to: 30.6, text: 'Llegaste a la estación.' },
  ],
  events: [
    { time: 0.1, sound: 'approach' },
    { time: 7.4, sound: 'thrusters' },
    { time: 13.6, sound: 'brake' },
    { time: TOUCH, sound: 'docking' },
    { time: OPEN, sound: 'stationDoor' },
    { time: 29.2, sound: 'stationDoorCloses' },
  ],
};

// The shuttle waits with its tail at its door, that is 3.4 meters behind its middle.
const PARKED = [SHUTTLE_PORT.x, 0, SHUTTLE_PORT.z + 3.5];
const LIFTED = [SHUTTLE_PORT.x, 2.4, SHUTTLE_PORT.z + 4.4]; // it goes up first, so it touches nothing
const AWAY = [60, 8, 39];
const LEAVE = 1.2;
const FLY = 2.6;
const FAST = 6.6;
const EARTH = 11.8;
const HEAT = 18.4;

const home = {
  duration: 27.5,
  places: [{ time: 0, place: 'outside' }, { time: FAST, place: 'travel' }, { time: EARTH, place: 'earth' }],
  tracks: {
    camera: [
      // Between the ship of the player and the shuttle, so there is only space behind it when it flies away
      [0, 9.5, 3.4, 26.5, ...PARKED],
      [LEAVE, 9.7, 3.5, 26.8, ...PARKED],
      [FLY, 10, 3.7, 27.2, ...LIFTED],
      [FAST - CUT, 13, 5, 29, ...AWAY],
      // Behind the shuttle, very fast
      [FAST, 7, 3.4, 10, 0, 0.4, -6],
      [EARTH - CUT, -5.5, 2.6, 13, 0, 0.6, -10],
      // Here the Earth is in front: it comes from z = -300 to z = -150, and its radius is 60.
      [EARTH, 6, 3, 14, 3, 0, -60],
      [HEAT, 4, 3.4, 12, 3, -1, -80],
      [23, 2, 6, 4, 14, -1, -140],
      [27.5, 0, 5, -27, 45, 1, -150],
    ],
    // Place of the shuttle, and how much it turns to the right (radians)
    shuttle: [
      [0, ...PARKED, Math.PI],
      [LEAVE, ...PARKED, Math.PI],
      [FLY, ...LIFTED, 2.95],
      [FAST - CUT, ...AWAY, 2.06],
      [FAST, 0, 0, 0, 0],
      [HEAT, 0, 0, 0, 0],
      [24, 0, -4, -88, 0],
    ],
    size: [[HEAT, 1], [24, 0.02]], // the Earth is much bigger than it, so it gets very small
    push: [[FLY - 0.2, 0], [3.4, 0.8], [5, 1.2], [EARTH - 1, 1.3], [EARTH + 2, 0.6], [HEAT + 2, 1]],
    // The lines of the fast travel
    speed: [[FAST, 0.25], [FAST + 1.4, 1], [EARTH - 1.2, 1], [EARTH - CUT, 0.3]],
    // How close the Earth is, from 0 (far) to 1
    earth: [[EARTH, 0], [HEAT + 1.5, 1]],
    heat: [[HEAT + 0.6, 0], [20.6, 1], [24, 1]],
    shake: [[HEAT + 0.6, 0], [20, 0.22], [22, 0]],
    eyes: [[0, 0], [1, 1], [EARTH - 0.6, 1], [EARTH - CUT, 0], [EARTH, 0], [EARTH + 1.2, 1]],
    bands: [[26, 1], [27.5, 0]],
  },
  lines: [
    { id: 'leaving', from: 1, to: 5, text: 'Lanzadera en camino. Destino: la Tierra.' },
    { id: 'earthSeen', from: 14.8, to: 18.4, text: 'La Tierra a la vista.' },
    { id: 'home', from: 21.6, to: 25.8, text: 'Ya estás en casa.' },
  ],
  events: [
    { time: 1.3, sound: 'undock' },
    { time: 2.4, sound: 'shuttle' },
    { time: FAST, sound: 'travel' },
    { time: EARTH + 0.6, sound: 'earth' },
    { time: HEAT + 0.4, sound: 'heat' },
  ],
};

export const SCENES = { docking, home };

export function getMoment({ tracks, lines, places }, time) {
  const moment = {};
  for (const [name, track] of Object.entries(tracks)) {
    const values = follow(track, time);
    moment[name] = values.length === 1 ? values[0] : values;
  }
  moment.line = lines.find(({ from, to }) => time >= from && time < to)?.text ?? '';
  moment.place = places.findLast((row) => time >= row.time).place;
  return moment;
}
