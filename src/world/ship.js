import * as THREE from 'three';
import { AIRLOCK_LENGTH, createAirlock } from './airlock.js';
import { COLORS, createBuilder } from './builder.js';
import { createReactor, REACTOR_LENGTH } from './reactor.js';
import { createRoom, ROOM_END } from './room.js';

// The whole ship: the rooms go one after another, with an airlock after each one.
export function createShip(scene, titles) {
  const colliders = [];
  const builder = createBuilder(scene, colliders);
  const reactorStart = ROOM_END - AIRLOCK_LENGTH;

  const airlocks = [ROOM_END, reactorStart - REACTOR_LENGTH].map((z) => createAirlock(builder, scene, colliders, z));
  const rooms = [
    createRoom(scene, colliders, builder.materials, titles[0]),
    createReactor(scene, colliders, builder.materials, reactorStart, titles[1]),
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
    // Only one room is drawn at a time. The closed doors hide the change.
    showRoom(index) {
      rooms.forEach(({ group }, i) => (group.visible = i === index));
      // Level 1 changes it with its lights.
      if (index > 0) scene.environmentIntensity = 0.35;
    },
  };
}
