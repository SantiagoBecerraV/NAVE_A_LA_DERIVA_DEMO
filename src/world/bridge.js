import * as THREE from 'three';
import { addDoorWall } from './airlock.js';
import {
  BRIDGE_RADIUS,
  CENTER_Z,
  DOOR_WALL_WIDTH,
  getLaunch,
  LAUNCH_SECONDS,
  TABLE,
  TERMINALS,
  TURN,
  WALLS,
} from './bridgePlan.js';
import { COLORS, createBuilder } from './builder.js';
import { createConsole } from './console.js';
import { joinMeshes } from './join.js';
import { createRepairs } from './repairs.js';

// Room of level 5, the last one: a round bridge with a big window. Inside this file, z = 0 is the entrance.
const HEIGHT = 5.2;
const WALL = 0.3;
const WINDOW = { from: 0.15, to: 4.5 };
const HALF_TURN = Math.PI / 2;
const OFF = new THREE.Color(0x16292e); // a lamp without energy
const DARK = 0.25; // how much light there is before the first repair
const STATION_HEIGHT = 0.3; // radians over the horizon, so the terminal does not hide it
// Where the map shows each station: x, z and height. The last one is the nearest.
const MAP = [[-0.7, 0.35, 0.75], [0.6, 0.55, 0.5], [0.35, -0.5, 0.65]];

function addHull(builder, colliders, startZ) {
  const { add, box, panel, materials } = builder;
  const circle = new THREE.ShapeGeometry(new THREE.Shape().absarc(0, 0, BRIDGE_RADIUS, 0, Math.PI * 2), 48);
  add(circle, materials.floor, [0, 0, CENTER_Z], [-HALF_TURN, 0, 0]);
  add(circle, materials.ceiling, [0, HEIGHT, CENTER_Z], [HALF_TURN, 0, 0]);
  addDoorWall(builder, DOOR_WALL_WIDTH, HEIGHT, WALL / 2);

  for (const { x, z, toX, toZ, radius, angle, isWindow } of WALLS) {
    const width = Math.hypot(toX - x, toZ - z);
    const addPart = (from, to, material) =>
      panel([width, to - from], material, [(x + toX) / 2, (from + to) / 2, (z + toZ) / 2], [0, -angle, 0]);
    if (isWindow) {
      addPart(0, WINDOW.from, materials.petrol);
      addPart(WINDOW.from, WINDOW.to, materials.glass);
      addPart(WINDOW.to, HEIGHT, materials.petrol);
    } else {
      addPart(0, HEIGHT, materials.hull);
    }
    box([0.14, HEIGHT, 0.14], materials.petrol, [x, HEIGHT / 2, z], [0, -angle, 0]);
    colliders.push({ x, z: startZ + z, toX, toZ: startZ + toZ, radius });
  }
}

// The table in the middle, and over it the map with the ship and the stations. Returns what turns it on and marks the nearest.
function createMap({ add, pipe, lamp, materials }, group) {
  pipe(0.5, 0.8, materials.petrol, [0, 0.4, CENTER_Z]);
  pipe(TABLE.radius, 0.12, materials.dark, [0, 0.86, CENTER_Z]);
  add(new THREE.TorusGeometry(TABLE.radius, 0.05, 10, 48), materials.orange, [0, 0.9, CENTER_Z], [HALF_TURN, 0, 0]);

  const map = new THREE.Group();
  map.userData.moves = true;
  map.position.set(0, 0.93, CENTER_Z);
  map.visible = false;
  group.add(map);
  lamp(new THREE.ConeGeometry(0.06, 0.2, 12), COLORS.amber, [0, 0.3, 0], [-HALF_TURN, 0, 0], map); // the ship
  for (const radius of [0.45, 0.9]) lamp(new THREE.TorusGeometry(radius, 0.006, 6, 64), COLORS.blue, [0, 0.02, 0], [HALF_TURN, 0, 0], map);
  const stations = MAP.map(([x, z, y]) => {
    lamp(new THREE.CylinderGeometry(0.004, 0.004, y), COLORS.blue, [x, y / 2, z], undefined, map);
    return lamp(new THREE.SphereGeometry(0.06, 16, 12), COLORS.blue, [x, y, z], undefined, map);
  });
  return {
    turnOn(value) {
      map.visible = true;
      map.scale.setScalar(value);
    },
    markNearest: () => stations.at(-1).material.color.set(COLORS.green),
  };
}

// The station where the ship goes. Its pivot turns with everything that is outside.
function createStation({ pipe, add, lamp, materials }, group) {
  const pivot = new THREE.Group();
  pivot.userData.moves = true;
  pivot.position.set(0, 1.65, CENTER_Z);
  pivot.visible = false;
  group.add(pivot);
  const station = new THREE.Group();
  station.userData.moves = true;
  pivot.add(station);
  pipe(3, 22, materials.enamel, [0, 0, 0], undefined, station);
  add(new THREE.TorusGeometry(13, 1.6, 12, 48), materials.enamel, [0, 0, 0], [HALF_TURN - 0.35, 0, 0], station);
  for (const y of [-11.5, 11.5]) lamp(new THREE.SphereGeometry(1.6, 16, 12), COLORS.green, [0, y, 0], undefined, station);
  // The lamps of the ship are too far to light it.
  station.add(new THREE.Mesh(new THREE.TorusGeometry(13, 0.5, 8, 48).rotateX(HALF_TURN - 0.35).scale(1.12, 1.12, 1.12), new THREE.MeshBasicMaterial({ color: 0xcfe6ff })));

  return {
    setAngle(angle) {
      pivot.visible = true;
      pivot.rotation.y = angle;
    },
    setDistance: (distance) => station.position.set(0, Math.sin(STATION_HEIGHT) * distance, -Math.cos(STATION_HEIGHT) * distance),
  };
}

export function createBridge(scene, colliders, materials, startZ, titles, space, play) {
  const group = new THREE.Group();
  group.position.z = startZ;
  scene.add(group);
  const parts = createBuilder(group, colliders, materials);
  const builder = { ...parts, block: (x, z, width, depth) => parts.block(x, startZ + z, width, depth) };
  const { label, lamp } = builder;

  addHull(builder, colliders, startZ);
  colliders.push({ ...TABLE, z: startZ + TABLE.z });
  const consoles = TERMINALS.map((position, i) => {
    const terminal = createConsole(builder, position, titles[i]);
    terminal.setState('off');
    group.add(terminal.group);
    return terminal;
  });
  const ceilingLamp = lamp(new THREE.TorusGeometry(3.6, 0.07, 10, 64), OFF, [0, HEIGHT - 0.12, CENTER_Z], [HALF_TURN, 0, 0]);

  // The countdown, in front of the window
  const numbers = [1, 2, 3].map((number) => {
    const sign = new THREE.Group();
    sign.userData.moves = true;
    sign.visible = false;
    group.add(sign);
    label(String(number), [1.1, 0.9], [0, 3.1, CENTER_Z - BRIDGE_RADIUS + 0.4], undefined, { background: '#17393f', color: '#f4c542' }, sign);
    return sign;
  });

  // Four lights and one with shadow, like the other levels (reactor.js explains why).
  const lamps = [
    [0xfff1dc, 45, [0, 4.6, CENTER_Z]],
    [0xcfe6ff, 16, [-4.6, 3.6, CENTER_Z]],
    [0xcfe6ff, 16, [4.6, 3.6, CENTER_Z]],
    [COLORS.blue, 10, [0, 2.6, CENTER_Z - 4.8]],
  ].map(([color, strength, position]) => {
    const light = new THREE.PointLight(color, strength * DARK);
    light.position.set(...position);
    group.add(light);
    return { light, strength };
  });
  const [{ light: main }] = lamps;
  main.castShadow = true;
  main.shadow.mapSize.set(1024, 1024);
  main.shadow.bias = -0.002;
  main.shadow.normalBias = 0.03;
  group.add(new THREE.HemisphereLight(0xcfe3ff, 0x3a3428, 0.6));

  const map = createMap(builder, group);
  const station = createStation(builder, group);
  station.setDistance(getLaunch(0).distance);
  joinMeshes(group, true);

  let engines = getLaunch(0);
  let isOver = false;
  const { smoothstep } = THREE.MathUtils;
  const on = new THREE.Color(0xfff1dc);
  const effects = [
    {
      duration: 2.5,
      show(progress) {
        for (const { light, strength } of lamps) light.intensity = strength * (DARK + (1 - DARK) * progress);
        ceilingLamp.material.color.lerpColors(OFF, on, progress);
        map.turnOn(smoothstep(progress, 0.3, 1));
      },
    },
    {
      duration: 7,
      show(progress) {
        map.markNearest();
        const angle = TURN * smoothstep(progress, 0, 1);
        space.setTurn(angle, startZ + CENTER_Z);
        station.setAngle(angle - TURN); // it comes from the right
      },
    },
    {
      duration: LAUNCH_SECONDS,
      show(progress) {
        engines = getLaunch(progress);
        numbers.forEach((sign, i) => (sign.visible = i + 1 === engines.number));
        station.setDistance(engines.distance);
        isOver = progress === 1;
      },
    },
  ];
  const repairs = createRepairs(effects, play);

  return {
    group,
    terminals: TERMINALS.map(({ x, z }) => ({ x, z: startZ + z })),
    setTerminal: (index, state) => consoles[index].setState(state),
    repair: repairs.start,
    update: repairs.update,
    // The engines sound like the reactor, but hotter.
    getHum: () => ({ loudness: 0.4 + engines.push * 1.6, heat: engines.push }),
    getShock: () => ({ shake: engines.shake, dark: 0 }),
    // True when the ship arrives: the end of the story.
    isOver: () => isOver,
  };
}
