import * as THREE from 'three';
import { AIRLOCK_LENGTH, createAirlock } from './airlock.js';
import { COLORS, createBuilder } from './builder.js';
import { createReactor, REACTOR_LENGTH } from './reactor.js';
import { createRoom, ROOM_END } from './room.js';
import { createSpace } from './space.js';

// Where the player sees the planet from each room: from the left window, and through the dome of the reactor.
const PLANET_DIRECTIONS = [undefined, new THREE.Vector3(-0.55, 1, -0.6)];

// The whole ship: the rooms go one after another, with an airlock after each one. "play" makes a sound.
export function createShip(scene, titles, play) {
  const colliders = [];
  const builder = createBuilder(scene, colliders);
  const reactorStart = ROOM_END - AIRLOCK_LENGTH;
  const space = createSpace(scene);

  const airlocks = [ROOM_END, reactorStart - REACTOR_LENGTH].map((z) => createAirlock(builder, scene, colliders, z, play));
  const rooms = [
    createRoom(scene, colliders, builder.materials, titles[0], space, play),
    createReactor(scene, colliders, builder.materials, reactorStart, titles[1], play),
  ];

  // The airlocks share one light, because each light makes the game slower.
  const airlockLight = new THREE.PointLight(COLORS.blue, 5);
  scene.add(airlockLight);

  function openAirlock(index) {
    airlockLight.position.set(0, 2, airlocks[index].middleZ);
    airlocks[index].entry.open();
  }
  airlockLight.position.set(0, 2, airlocks[0].middleZ);

  return {
    colliders,
    rooms,
    airlocks,
    openAirlock,
    // How close the ship is to the planet, from 0 to 1.
    setDanger: space.setDanger,
    // Movement that is only decoration. Time in seconds.
    animate(time, index) {
      space.update(time);
      rooms[index].animate(time);
    },
    // Only one room is drawn at a time. The closed doors hide the change.
    showRoom(index) {
      rooms.forEach(({ group }, i) => (group.visible = i === index));
      space.setPlanet(PLANET_DIRECTIONS[index]);
      // Level 1 changes it with its lights.
      if (index > 0) scene.environmentIntensity = 0.25;
    },
  };
}
