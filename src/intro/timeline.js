// The opening scene as data: what happens at each second. No 3D and no HTML, so it is easy to test.
// Every moment depends only on the time, so the scene can be paused or skipped at any point.
import { START_POSITION } from '../world/room.js';

const EYES = 1.65; // height
const LEFT = 1.12;
const RIGHT = -1.15;
const IMPACT = 13.4;
const DOOR_CLOSES = 15.9;

export const DURATION = 20.4;

// Each row is a time and the values at that time. Between two rows the values change softly.
const TRACKS = {
  // x, height, z, turn (left is positive), look up or down
  camera: [
    [0, 0, 1.76, 5.27, 0.06, -0.42],
    [2.6, 0, 1.76, 5.27, 0.06, -0.34],
    [4.1, 0, 1.78, 5.27, 0, 0.02],
    [5, 0, 1.78, 5.27, 0.2, 0.03],
    [5.9, 0, 1.78, 5.27, -0.12, 0],
    [7.1, 0, 1.78, 5.27, 0, -0.06],
    [8, 0.06, 1.62, 4.65, 0.1, -0.2],
    [8.8, 0, EYES, 4.1, 0.35, -0.02],
    // To the left window, and then to the right one
    [10, -1.3, EYES, 2.7, LEFT, 0.04],
    [11.1, -1.4, EYES, 2.6, LEFT - 0.06, 0.02],
    [12.3, 1, EYES, 3.2, RIGHT, 0],
    [IMPACT, 1.1, EYES, 3.15, RIGHT, 0.01],
    // The hit pushes the player back.
    [13.7, 0.6, 1.5, 3.5, RIGHT + 0.12, 0.14],
    [14.4, 0.4, 1.2, 3.7, -0.7, -0.3],
    [15.4, 0, 1.55, 4.02, 0, -0.02],
    [17.2, 0, EYES, START_POSITION.z, 0, 0],
    [18, 0, EYES, START_POSITION.z, 1.05, -0.04],
    [19.4, 0, EYES, START_POSITION.z, 1.05, -0.04],
    [DURATION, START_POSITION.x, EYES, START_POSITION.z, 0, 0],
  ],
  // From 0 (closed) to 1 (open): two slow blinks before waking up
  eyes: [[1, 0], [1.8, 0.4], [2.3, 0.05], [3, 0.65], [3.3, 0.2], [4.1, 1]],
  blur: [[1, 14], [2.6, 9], [4.4, 0]],
  // Black bands of the scene
  bands: [[DURATION - 0.9, 1], [DURATION, 0]],
  capsule: [[5.6, 0], [7.8, 1]],
  // Few and slow flashes: fast ones are dangerous for some people.
  lights: [[4.2, 0.8], [4.8, 0.45], [IMPACT, 0.45], [13.5, 0.05], [13.9, 0.5], [14.1, 0.05], [14.5, 0.25], [14.9, 0]],
  alert: [[4.2, 0], [4.6, 1], [17, 1], [DURATION, 0]],
  door: [[DOOR_CLOSES - 0.5, 1], [DOOR_CLOSES, 0]],
  // The rock that hits the ship, from far away (0) to the window (1)
  rock: [[10.6, 0], [IMPACT, 1]],
  shake: [[IMPACT - 0.02, 0], [IMPACT, 1], [15.2, 0], [DOOR_CLOSES - 0.02, 0], [DOOR_CLOSES, 0.3], [16.4, 0]],
};

// What the computer of the ship says, and when the text goes away.
// The id is the name of the audio file in the folder "voice". To change a text, its audio has to be made again.
export const LINES = [
  { id: 'wake', from: 1.5, to: 4.6, text: 'Cápsula 7. Despertar de emergencia.' },
  { id: 'alert', from: 4.8, to: 9, text: 'Alerta. La nave perdió el rumbo y cae hacia el planeta.' },
  // The hit cuts the last word.
  { id: 'evacuate', from: 9.9, to: IMPACT, text: 'Hay rocas en la ruta. Evacúa la nave. Repito, evacúa…' },
  { id: 'impact', from: 14.8, to: 17.6, text: 'Impacto en el casco. Salida bloqueada.' },
  { id: 'repair', from: 17.8, to: DURATION, text: 'Repara las terminales para salir.' },
];

// Things that happen once.
export const EVENTS = [
  { time: 0.1, name: 'engine' },
  { time: 0.5, name: 'chime' },
  { time: 4.2, name: 'alarm' },
  { time: 5.6, name: 'steam' },
  { time: IMPACT, name: 'windowHit' },
  { time: DOOR_CLOSES, name: 'door' },
  { time: 18, name: 'terminal' },
  ...LINES.map(({ from, id }) => ({ time: from, name: 'voice', id })),
];

export function follow(track, time) {
  const next = track.findIndex(([rowTime]) => rowTime > time);
  if (next === 0) return track[0].slice(1);
  if (next === -1) return track.at(-1).slice(1);
  const [start, ...from] = track[next - 1];
  const [end, ...to] = track[next];
  const progress = (time - start) / (end - start);
  const soft = progress * progress * (3 - 2 * progress);
  return from.map((value, i) => value + (to[i] - value) * soft);
}

export function getMoment(time) {
  const moment = {};
  for (const [name, track] of Object.entries(TRACKS)) {
    const values = follow(track, time);
    moment[name] = values.length === 1 ? values[0] : values;
  }
  moment.line = LINES.find(({ from, to }) => time >= from && time < to)?.text ?? '';
  moment.sinceSteam = time - 5.6;
  moment.sinceImpact = time - IMPACT;
  return moment;
}
