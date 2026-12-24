import * as THREE from 'three';
import { TERMINAL_POSITIONS } from '../world/room.js';
import { createSparks, createSteam } from './effects.js';
import { DURATION, EVENTS, getMoment } from './timeline.js';

// Plays the opening scene: the player wakes up, looks around and the ship gets hit.
// It is done from the beginning when the game starts in another level.
export function createIntro({ camera, canvas, room, door, sound, isDone }) {
  const element = document.querySelector('#intro');
  const subtitle = document.querySelector('#subtitle');
  const steam = createSteam(room.group);
  const sparks = createSparks(room.group, [3.4, 2.8, 1.9]);
  const angles = new THREE.Euler(0, 0, 0, 'YXZ');
  let time = 0;
  let isStarted = false;

  function show(moment) {
    const [x, y, z, turn, tilt] = moment.camera;
    // Waves of different speeds look like a random shake.
    const shake = moment.shake;
    camera.position.set(x + Math.sin(time * 47) * 0.05 * shake, y + Math.sin(time * 61) * 0.06 * shake, z);
    angles.set(tilt + Math.sin(time * 53) * 0.03 * shake, turn, Math.sin(time * 38) * 0.04 * shake);
    camera.quaternion.setFromEuler(angles);

    room.setCapsule(moment.capsule);
    room.setLights(moment.lights);
    room.setAlert(moment.alert * (0.6 + 0.4 * Math.sin(time * 5.7)));
    door.setOpen(moment.door);
    room.setRock(moment.rock);
    steam(moment.sinceSteam);
    sparks(moment.sinceImpact);

    canvas.style.filter = moment.blur > 0 ? `blur(${moment.blur}px)` : '';
    element.style.setProperty('--eyes', moment.eyes);
    element.style.setProperty('--bands', moment.bands);
    // Writing the same text again would make screen readers repeat it.
    if (subtitle.textContent !== moment.line) subtitle.textContent = moment.line;
  }

  function breakShip() {
    room.breakWindow();
    for (const index of TERMINAL_POSITIONS.keys()) room.setTerminal(index, 'off');
  }

  function finish() {
    time = DURATION;
    isDone = true;
    show(getMoment(time));
    room.setAlarm(true);
    breakShip();
    room.setTerminal(0, 'broken');
    sound.stop();
    element.hidden = true;
  }

  function run({ name, id }) {
    if (name === 'voice') sound.say(id);
    else sound.play(name);
    if (name === 'alarm') room.setAlarm(true);
    if (name === 'impact') breakShip();
    if (name === 'terminal') room.setTerminal(0, 'broken');
  }

  return {
    isDone: () => isDone,
    // Also continues after a pause.
    play() {
      if (isDone) return;
      if (isStarted) {
        sound.resume();
        return;
      }
      isStarted = true;
      sound.start();
      room.setAlarm(false);
      for (const index of TERMINAL_POSITIONS.keys()) room.setTerminal(index, 'online');
      element.hidden = false;
      show(getMoment(0));
    },
    pause() {
      if (!isDone) sound.pause();
    },
    skip: finish,
    update(seconds) {
      const before = time;
      time += seconds;
      if (time >= DURATION) {
        finish();
        return;
      }
      for (const event of EVENTS) if (event.time > before && event.time <= time) run(event);
      show(getMoment(time));
    },
  };
}
