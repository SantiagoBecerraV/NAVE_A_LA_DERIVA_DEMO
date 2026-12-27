import * as THREE from 'three';
import { HALL } from '../world/ship.js';
import { createOutside } from './outside.js';
import { DOCKED, getMoment, SCENES } from './timeline.js';

const PLANET = new THREE.Vector3(-0.75, -0.3, -1); // where it is outside

// Plays the scenes of the end, like intro.js: the ship arrives at the station ("docking"), and the shuttle goes
// back to the Earth ("home").
export function createFinale({ scene, camera, ship, sound, earthPictures }) {
  const element = document.querySelector('#intro');
  const subtitle = document.querySelector('#subtitle');
  const outside = createOutside(scene, ship.materials, earthPictures);
  outside.group.visible = false;
  const hall = ship.rooms[HALL];
  let name = null; // of the scene that is playing
  let time = 0;
  let place = null;
  let onEnd = null;

  function goTo(next) {
    place = next;
    outside.group.visible = place !== 'hall';
    if (place === 'hall') {
      ship.showRoom(HALL);
      return true;
    }
    ship.hideRooms();
    ship.space.setPlanet(PLANET, 1.1);
    ship.space.setRocks();
    if (place !== 'outside') ship.space.hidePlanet();
    return true;
  }

  // Returns true if the shadows must be drawn again.
  function show(moment) {
    let changed = moment.place !== place && goTo(moment.place);
    const [x, y, z, lookX, lookY, lookZ] = moment.camera;
    const start = place === 'hall' ? hall.group.position.z : 0;
    camera.position.set(x, y + Math.sin(time * 61) * 0.12 * moment.shake, start + z);
    camera.lookAt(lookX, lookY, start + lookZ);
    camera.rotateZ(Math.sin(time * 38) * 0.02 * moment.shake);
    if (place === 'hall') {
      hall.door.setOpen(moment.door);
      changed = true;
    } else {
      ship.space.follow(camera.position);
      outside.show({ ...moment, docked: DOCKED }, time, name === 'docking');
    }
    element.style.setProperty('--eyes', moment.eyes);
    element.style.setProperty('--bands', moment.bands);
    if (subtitle.textContent !== moment.line) subtitle.textContent = moment.line;
    return changed;
  }

  function finish() {
    sound.stopVoice();
    time = SCENES[name].duration;
    show(getMoment(SCENES[name], time));
    name = null;
    element.hidden = true;
    onEnd();
  }

  return {
    group: outside.group,
    showAll: outside.showAll,
    animate: outside.animate,
    isPlaying: () => name !== null,
    // Calls "whenDone" after the last moment, or when the player skips it.
    play(next, whenDone) {
      name = next;
      time = 0;
      onEnd = whenDone;
      element.hidden = false;
      show(getMoment(SCENES[name], 0));
    },
    skip: finish,
    // Returns true if the shadows must be drawn again.
    update(seconds) {
      const before = time;
      time += seconds;
      const { duration, events, lines } = SCENES[name];
      if (time >= duration) {
        finish();
        return true;
      }
      const isNow = (moment) => moment > before && moment <= time;
      for (const event of events) if (isNow(event.time)) sound.play(event.sound);
      for (const line of lines) if (isNow(line.from)) sound.say(line.id, true);
      return show(getMoment(SCENES[name], time));
    },
  };
}
