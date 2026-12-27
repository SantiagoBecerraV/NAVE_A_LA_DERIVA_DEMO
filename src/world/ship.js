import * as THREE from 'three';
import { createAirlock, getAirlockLength } from './airlock.js';
import { createBridge } from './bridge.js';
import { createBuilder } from './builder.js';
import { createCargo } from './cargo.js';
import { CARGO_LENGTH } from './crane.js';
import { createHall } from './hall.js';
import { HALLWAYS } from './hallways.js';
import { createReactor, REACTOR_LENGTH } from './reactor.js';
import { createRoom, ROOM_END } from './room.js';
import { createSpace } from './space.js';
import { WORKSHOP_LENGTH } from './route.js';
import { createWalls } from './wallTextures.js';
import { createWorkshop } from './workshop.js';

// Where the player sees the planet from each room: from the left window, through the dome of the reactor and through
// the broken wall of the workshop. In the cargo bay it is under the broken floor, very close, and there is less light.
// The bridge has the same view, because the glass tunnel between them would show the change.
const LIGHT_STRENGTH = 5; // of the airlocks
const BELOW = { planet: new THREE.Vector3(0.1, -0.62, -1), size: 1.45, light: 0.13 };
const VIEWS = [
  { light: null }, // level 1 changes it with its lamps
  { planet: new THREE.Vector3(-0.55, 1, -0.6), light: 0.25 },
  { planet: new THREE.Vector3(0.75, -0.05, -1), light: 0.25 },
  BELOW,
  BELOW,
  { planet: new THREE.Vector3(-0.62, 0.02, -1), size: 1.1, light: 0.4 },
];
export const HALL = 5; // the room inside the station, that has no level
const HALL_DISTANCE = 32; // meters after the start of the bridge

// The whole ship: the rooms go one after another, with an airlock between them. After the last one there is a room
// of the station. "play" makes a sound. The parts are made one by one, and "rest" waits between them, so the page does
// not stop for seconds.
export async function createShip(scene, titles, play, rest) {
  async function build(parts) {
    const built = [];
    for (const create of parts) {
      built.push(create());
      await rest();
    }
    return built;
  }

  const colliders = [];
  const builder = createBuilder(scene, colliders);
  const [firstLength, secondLength, thirdLength, fourthLength] = HALLWAYS.map(getAirlockLength);
  const reactorStart = ROOM_END - firstLength;
  const reactorEnd = reactorStart - REACTOR_LENGTH;
  const workshopStart = reactorEnd - secondLength;
  const workshopEnd = workshopStart - WORKSHOP_LENGTH;
  const cargoStart = workshopEnd - thirdLength;
  const cargoEnd = cargoStart - CARGO_LENGTH;
  const bridgeStart = cargoEnd - fourthLength;
  const space = createSpace(scene);
  const rockPlaces = [0, reactorStart, workshopStart, cargoStart, bridgeStart - 8]; // where the rocks pass in each room

  const airlocks = await build(
    [ROOM_END, reactorEnd, workshopEnd, cargoEnd].map((z, i) => () => createAirlock(scene, colliders, builder.materials, z, HALLWAYS[i], space, play)),
  );
  // Each level has walls of a different material.
  const [quiet, welded, ribbed, triangles] = createWalls().map((walls) => ({ ...builder.materials, ...walls }));
  await rest();
  const rooms = await build([
    () => createRoom(scene, colliders, quiet, titles[0], space, play),
    () => createReactor(scene, colliders, welded, reactorStart, titles[1], play),
    () => createWorkshop(scene, colliders, ribbed, workshopStart, titles[2], play),
    () => createCargo(scene, colliders, triangles, cargoStart, titles[3], play),
    () => createBridge(scene, colliders, builder.materials, bridgeStart, titles[4], space, play),
    () => createHall(scene, colliders, builder.materials, bridgeStart - HALL_DISTANCE, play),
  ]);

  // The airlocks share one light, because each light makes the game slower. It follows the player.
  const airlockLight = new THREE.PointLight(0xffffff, LIGHT_STRENGTH);
  scene.add(airlockLight);
  let current = 0; // the airlock with the light

  function lightAirlock(playerZ) {
    const { light, getLightPlace } = airlocks[current];
    const { x, z } = getLightPlace(playerZ);
    airlockLight.position.set(x, 2, z);
    airlockLight.color.copy(light.color);
    airlockLight.intensity = LIGHT_STRENGTH * light.strength;
  }

  return {
    colliders,
    rooms,
    airlocks,
    materials: builder.materials,
    space,
    openAirlock(index) {
      current = index;
      airlocks[index].open();
    },
    update(seconds, player) {
      for (const airlock of airlocks) airlock.update(seconds, player);
      lightAirlock(player.z);
    },
    canRun: (z) => airlocks.every((airlock) => airlock.canRun(z)),
    // How much the ship shakes, how dark it is, and how far down the floor of the player is.
    getShock: (index) => rooms[index].getShock?.() ?? airlocks[current].getShock(),
    // How close the ship is to the planet, from 0 to 1.
    setDanger: space.setDanger,
    // For the scenes outside the ship
    hideRooms() {
      for (const { group } of [...rooms, ...airlocks]) group.visible = false;
    },
    // Movement that is only decoration. Time in seconds.
    animate(time, index, player) {
      space.update(time);
      rooms[index].animate?.(time, player);
    },
    // Only one room is drawn at a time, with the airlocks at its two sides. The closed doors hide the change.
    showRoom(index) {
      rooms.forEach(({ group }, i) => (group.visible = i === index));
      airlocks.forEach(({ group }, i) => (group.visible = i === index || i === index - 1));
      const { planet, size, light } = VIEWS[index];
      space.setPlanet(planet, size);
      space.setRocks(rockPlaces[index]);
      if (index === HALL) space.follow(rooms[HALL].group.position);
      // The player comes in from the airlock before the room. The station has none.
      current = Math.min(airlocks.length - 1, Math.max(0, index - 1));
      lightAirlock(airlocks[current].middleZ);
      if (light) scene.environmentIntensity = light;
    },
  };
}
