import * as THREE from 'three';
import { addDoorWall } from './airlock.js';
import { COLORS, createBuilder } from './builder.js';
import { createConsole } from './console.js';
import { createRepairs } from './repairs.js';
import { createRobot } from './robot.js';
import { BOX_RADIUS, getRobotPose, isInTheWay, ROBOT_RADIUS, ROUTE_SECONDS } from './route.js';

// Room of level 3: a workshop like a fan, narrow at the entrance and wide at the end, with the robot in the middle.
// Inside this file, z = 0 is the entrance and the exit is at z = -WORKSHOP_LENGTH.
export const WORKSHOP_LENGTH = 12;
const HEIGHT = 4;
const WALL = 0.3;
const HALF_TURN = Math.PI / 2;
// The corners of the right side. The left side is the same.
const CORNERS = [
  [2.5, 0],
  [6.5, -8],
  [6.5, -WORKSHOP_LENGTH],
];
const WIDTH = CORNERS[2][0] * 2;

function addHull(builder, colliders, startZ) {
  const { add, panel, label, materials } = builder;
  // The floor and the ceiling have the same outline. Each one turns to a different side.
  for (const [side, y, material] of [[1, 0, materials.floor], [-1, HEIGHT, materials.ceiling]]) {
    const right = CORNERS.map(([x, z]) => new THREE.Vector2(x, -z * side));
    const left = CORNERS.map(([x, z]) => new THREE.Vector2(-x, -z * side)).reverse();
    add(new THREE.ShapeGeometry(new THREE.Shape([...right, ...left])), material, [0, y, 0], [-side * HALF_TURN, 0, 0]);
  }

  for (const side of [-1, 1]) {
    for (const [i, [x, z]] of CORNERS.slice(0, -1).entries()) {
      const [toX, toZ] = CORNERS[i + 1];
      const turn = Math.atan2(side * (toZ - z), x - toX);
      const middle = [(side * (x + toX)) / 2, HEIGHT / 2, (z + toZ) / 2];
      panel([Math.hypot(toX - x, toZ - z), HEIGHT], materials.hull, middle, [0, turn, 0]);
      colliders.push({ x: side * x, z: startZ + z, toX: side * toX, toZ: startZ + toZ, radius: 0 });
    }
  }
  addDoorWall(builder, CORNERS[0][0] * 2, HEIGHT, WALL / 2);
  addDoorWall(builder, WIDTH, HEIGHT, -WORKSHOP_LENGTH - WALL / 2);
  label('Salida a la bodega', [2.1, 0.28], [0, 2.86, -WORKSHOP_LENGTH + 0.03], undefined, { background: '#17393f', color: '#f3ead6' });
}

export function createWorkshop(scene, colliders, materials, startZ, titles, play) {
  const group = new THREE.Group();
  group.position.z = startZ;
  scene.add(group);
  const parts = createBuilder(group, colliders, materials);
  const builder = { ...parts, block: (x, z, width, depth) => parts.block(x, startZ + z, width, depth) };
  const { add, box, label } = builder;

  addHull(builder, colliders, startZ);

  // In the order the player repairs them: next to the robot, left and right.
  const terminals = [
    { x: 1.9, z: -5.2, turn: 0 },
    { x: -5.9, z: -10, turn: HALF_TURN },
    { x: 5.9, z: -10, turn: -HALF_TURN },
  ];
  const consoles = terminals.map((position, i) => {
    const terminal = createConsole(builder, position, titles[i]);
    terminal.setState('off');
    group.add(terminal.group);
    return terminal;
  });
  label('Brazos del robot', [1.5, 0.22], [-6.47, 2.4, -10], [0, HALF_TURN, 0], { background: '#f4c542' });
  label('Ruta del robot', [1.5, 0.22], [6.47, 2.4, -10], [0, -HALF_TURN, 0], { background: '#f4c542' });

  // The place where the robot charges
  add(new THREE.RingGeometry(0.95, 1.1, 48), materials.orange, [0, 0.008, -5.5], [-HALF_TURN, 0, 0]);
  const robot = createRobot(builder, group);
  const crate = new THREE.Group();
  group.add(crate);
  box([1.6, 1.4, 1], materials.petrol, [0, 0.7, 0], undefined, crate);
  for (const x of [-0.6, 0.6]) box([0.16, 1.44, 1.04], materials.orange, [x, 0.7, 0], undefined, crate);
  // The shadows are drawn only once, so the things that move cannot have one.
  for (const thing of [robot.group, crate]) thing.traverse((part) => (part.castShadow = false));

  // The player cannot walk through them, also while they move.
  const getCircles = ({ robot: { x, z }, box: { x: boxX, z: boxZ } }) => [
    { x, z: startZ + z, radius: ROBOT_RADIUS },
    { x: boxX, z: startZ + boxZ, radius: BOX_RADIUS },
  ];
  const circles = getCircles(getRobotPose(0));
  colliders.push(...circles);

  function showRoute(progress) {
    const pose = getRobotPose(progress * ROUTE_SECONDS);
    robot.setPose(pose.robot);
    crate.position.set(pose.box.x, pose.box.y, pose.box.z);
    crate.rotation.y = pose.box.turn;
    getCircles(pose).forEach((circle, i) => Object.assign(circles[i], circle));
  }

  // Four lights and one with shadow, like the other levels (reactor.js explains why).
  const lamps = [
    [0xfff1dc, 26, [0, 3.6, -7.5]],
    [0xbfe0ff, 9, [-4.8, 2.9, -10]],
    [0xbfe0ff, 9, [4.8, 2.9, -10]],
    [COLORS.amber, 6, [0, 2.8, -1.8]],
  ].map(([color, strength, position]) => {
    const light = new THREE.PointLight(color, strength);
    light.position.set(...position);
    group.add(light);
    return light;
  });
  lamps[0].castShadow = true;
  lamps[0].shadow.mapSize.set(1024, 1024);
  lamps[0].shadow.bias = -0.002;
  lamps[0].shadow.normalBias = 0.03;
  group.add(new THREE.HemisphereLight(0xcfe3ff, 0x3a3428, 0.9));

  const repairs = createRepairs(
    [
      { show: robot.setCharge, duration: 1.6 },
      { show: robot.setStrength, duration: 1.8 },
      {
        show: showRoute,
        duration: ROUTE_SECONDS,
        // The robot waits, so it never pushes the player or closes the way.
        isBlocked: (progress, player) => isInTheWay(player, getCircles(getRobotPose(progress * ROUTE_SECONDS))),
      },
    ],
    play,
  );
  showRoute(0);
  robot.setCharge(0);
  robot.setStrength(0);

  return {
    group,
    terminals: terminals.map(({ x, z }) => ({ x, z: startZ + z })),
    setTerminal: (index, state) => consoles[index].setState(state),
    repair: repairs.start,
    update: repairs.update,
  };
}
