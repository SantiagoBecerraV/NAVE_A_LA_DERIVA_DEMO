import * as THREE from 'three';
import { createBridgeComputer } from './bridgeConsole.js';
import { addHull } from './bridgeHull.js';
import { getLaunch, LAUNCH_SECONDS, OBSTACLES, PILOT, TERMINALS, TURN } from './bridgePlan.js';
import { COLORS, createBuilder } from './builder.js';
import { joinMeshes } from './join.js';
import { createMapTable } from './mapTable.js';
import { createPilotChair } from './pilotChair.js';
import { createRepairs } from './repairs.js';
import { createStation, createStationMaterials } from './station.js';
import { createGlowTextTexture } from './textures.js';

// Room of level 5, the last one: the bridge, in the nose of the ship. Inside this file, z = 0 is the entrance.
const SEE_SECONDS = [2.2, 1.6, 0.2]; // that the chair waits after each repair
const DARK = 0.3; // how much light there is before the first repair
const STATION_HEIGHT = 0.27; // radians over the horizon, so the computer does not hide it
const FLIGHT = 2.6; // the rocks are closer than the station, so they pass faster

// The station where the ship goes. Its pivot turns with everything that is outside.
function addStation(builder, group) {
  const pivot = new THREE.Group();
  pivot.userData.moves = true;
  pivot.position.set(0, 1.65, PILOT.z);
  group.add(pivot);
  const station = createStation(builder, createStationMaterials());
  pivot.add(station.group);
  station.group.rotation.set(0.22, -0.42, 0); // a little from the side, so all its parts are visible
  joinMeshes(pivot); // without shadows: it is too far
  pivot.scale.setScalar(0.0001); // not hidden, so it is already loaded when it appears

  return {
    update: station.update,
    setAngle(angle) {
      pivot.scale.setScalar(1);
      pivot.rotation.y = angle;
    },
    setDistance: (distance) => station.group.position.set(0, Math.sin(STATION_HEIGHT) * distance, -Math.cos(STATION_HEIGHT) * distance),
  };
}

export function createBridge(scene, colliders, materials, startZ, titles, space, play) {
  const group = new THREE.Group();
  group.position.z = startZ;
  scene.add(group);
  const parts = createBuilder(group, colliders, materials);
  const builder = { ...parts, block: (x, z, width, depth) => parts.block(x, startZ + z, width, depth) };

  const hull = addHull(builder, group);
  for (const obstacle of OBSTACLES) {
    const { z, toZ = z } = obstacle;
    colliders.push({ ...obstacle, z: startZ + z, toZ: startZ + toZ, toX: obstacle.toX ?? obstacle.x });
  }
  const map = createMapTable(builder, group);
  const desks = createBridgeComputer(builder, group, titles);
  desks.forEach((desk) => desk.setState('off'));
  const [, , engineDesk] = desks;
  const seat = createPilotChair(builder, group, startZ, play);

  // The countdown, made of light. From the third terminal, it is between its screen and the ceiling.
  const numbers = [1, 2, 3].map((number) => {
    const material = new THREE.MeshBasicMaterial({
      map: createGlowTextTexture(String(number), '#ffb45e'),
      transparent: true,
      depthWrite: false,
      toneMapped: false,
    });
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(1.05, 1.05), material);
    sign.userData.moves = true;
    sign.position.set(0, 2.88, -13.4);
    sign.visible = false;
    return sign;
  });

  // Four lights and one with shadow, like the other levels (reactor.js explains why).
  const lamps = [
    [0xffe6c4, 46, [0, 4.1, -6.6]],
    [0xffd9a8, 15, [-3.9, 2.9, -3.4]],
    [0xffd9a8, 15, [3.9, 2.9, -3.4]],
    [COLORS.blue, 11, [0, 2.5, -11]],
  ].map(([color, strength, position]) => {
    const light = new THREE.PointLight(color);
    light.position.set(...position);
    group.add(light);
    return { light, strength };
  });
  const [{ light: main }] = lamps;
  main.castShadow = true;
  main.shadow.mapSize.set(1024, 1024);
  main.shadow.bias = -0.002;
  main.shadow.normalBias = 0.03;
  group.add(new THREE.HemisphereLight(0xcfe3ff, 0x4a3a28, 0.7));

  const station = addStation(builder, group);
  joinMeshes(group, true);
  group.add(...numbers); // after joining, because they appear and disappear

  let engines = getLaunch(0);
  let isOver = false;
  const { smoothstep } = THREE.MathUtils;
  const middle = startZ + PILOT.z;

  function setLight(value) {
    for (const { light, strength } of lamps) light.intensity = strength * (DARK + (1 - DARK) * value);
    hull.setLight(value);
    map.turnOn(smoothstep(value, 0.3, 1));
  }
  function turn(value) {
    space.setTurn(TURN * value, middle);
    station.setAngle(TURN * (value - 1)); // it comes from the right
  }
  setLight(0);
  station.setDistance(engines.distance);

  const effects = [
    {
      duration: 3,
      sound: 'bridgePower',
      show(progress) {
        setLight(progress);
        scene.environmentIntensity = 0.13 + 0.2 * progress; // from the value of ship.js: now the metal shines
      },
    },
    {
      duration: 9,
      sound: 'bridgeTurn',
      show(progress) {
        map.markNearest(smoothstep(progress, 0, 0.15));
        turn(smoothstep(progress, 0, 1));
      },
    },
    {
      duration: LAUNCH_SECONDS,
      show(progress) {
        const before = engines;
        engines = getLaunch(progress);
        if (engines.number !== before.number || progress < 0.01) play(engines.number > 0 ? 'countdown' : 'launch');
        numbers.forEach((sign, i) => (sign.visible = i + 1 === engines.number));
        // The screen leaves the window free to see the trip.
        const isLowering = engines.number === 2 && before.number === 3;
        if (isLowering) play('screenDown', 1.8);
        engineDesk.hideScreen(smoothstep(progress * LAUNCH_SECONDS, 1, 2.8));
        station.setDistance(engines.distance);
        engineDesk.setPush(engines.push);
        map.setPush(engines.push);
        if (engines.push > 0) space.setFlight((getLaunch(0).distance - engines.distance) * FLIGHT);
        isOver = progress === 1;
      },
    },
  ];
  const repairs = createRepairs(effects, play);

  return {
    group,
    terminals: TERMINALS.map(({ x, z }) => ({ x, z: startZ + z })),
    setTerminal: (index, state) => desks[index].setState(state),
    seat,
    repair(index) {
      repairs.start(index);
      // To the next computer. After the last one, to the middle, to see the trip.
      seat.goTo(index + 2, SEE_SECONDS[index]);
    },
    update: repairs.update,
    animate(time) {
      map.animate(time);
      station.update(time);
      desks.forEach((desk) => desk.animate?.(time));
    },
    // The engines sound like the reactor, but hotter.
    getHum: () => ({ loudness: 0.4 + engines.push * 1.6, heat: engines.push }),
    getShock: () => ({ shake: engines.shake, dark: 0 }),
    // True when the ship is close to the station.
    isOver: () => isOver,
  };
}
