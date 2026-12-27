import * as THREE from 'three';
import { addDoorWall } from './airlock.js';
import { createBreach, createHole } from './breach.js';
import { COLORS, createBuilder } from './builder.js';
import { createEnergy } from './energy.js';
import { addBrokenFloor, addChain, createLoad } from './load.js';
import { createRepairs } from './repairs.js';
import { createArm, createHelmet, createRobot } from './robot.js';
import { DOCK_Z, getRobotPose, isInTheWay, LOAD_RADIUS, ROBOT_RADIUS, ROUTE_SECONDS, WORKSHOP_LENGTH } from './route.js';
import { createBlueprintTexture } from './textures.js';
import { createWorkbench } from './workbench.js';

// Room of level 3: a workshop like a fan, narrow at the entrance and wide at the end. The robot hangs in
// the middle, and a rock broke the wall at the end.
// Inside this file, z = 0 is the entrance and the exit is at z = -WORKSHOP_LENGTH.
const HEIGHT = 5.2;
const WALL = 0.3;
const HALF_TURN = Math.PI / 2;
// The corners of the right side. The left side is the same.
const CORNERS = [
  [2.6, 0],
  [7, -7.5],
  [7, -WORKSHOP_LENGTH],
];
const [[ENTRANCE], [SIDE, SIDE_START]] = CORNERS;
const POST = 2.15; // from the middle to each post of the dock
const BREACH = [4.3, 2.55, -WORKSHOP_LENGTH];
const CHARGER = { x: 1.35, y: 1.2, z: 1.25 }; // the battery, from the robot

// Floor, ceiling and walls. Returns one group for each diagonal wall: x goes along the wall and z into the room.
function addHull(builder, group, colliders, startZ) {
  const { add, box, panel, lamp, label, block, materials } = builder;
  // The floor and the ceiling have the same outline. Each one turns to a different side.
  for (const [side, y, material] of [[1, 0, materials.floor], [-1, HEIGHT, materials.ceiling]]) {
    const right = CORNERS.map(([x, z]) => new THREE.Vector2(x, -z * side));
    const left = CORNERS.map(([x, z]) => new THREE.Vector2(-x, -z * side)).reverse();
    add(new THREE.ShapeGeometry(new THREE.Shape([...right, ...left])), material, [0, y, 0], [-side * HALF_TURN, 0, 0]);
  }

  const diagonals = [-1, 1].map((side) => {
    const walls = CORNERS.slice(0, -1).map(([x, z], i) => {
      const [toX, toZ] = CORNERS[i + 1];
      const length = Math.hypot(toX - x, toZ - z);
      const wall = new THREE.Group();
      wall.position.set((side * (x + toX)) / 2, 0, (z + toZ) / 2);
      wall.rotation.y = Math.atan2(side * (toZ - z), x - toX);
      group.add(wall);
      panel([length, HEIGHT], materials.hull, [0, HEIGHT / 2, 0], undefined, wall);
      // Thick plates below, with an orange line
      box([length, 0.85, 0.1], materials.petrol, [0, 0.42, 0.03], undefined, wall);
      box([length, 0.06, 0.12], materials.orange, [0, 0.88, 0.03], undefined, wall);
      colliders.push({ x: side * x, z: startZ + z, toX: side * toX, toZ: startZ + toZ, radius: 0 });
      return wall;
    });
    return walls[0];
  });
  addDoorWall(builder, ENTRANCE * 2, HEIGHT, WALL / 2);
  addDoorWall(builder, SIDE * 2, HEIGHT, -WORKSHOP_LENGTH - WALL / 2, [createHole(BREACH[0], BREACH[1])]);
  label('Salida a la bodega', [2.1, 0.28], [0, 2.86, -WORKSHOP_LENGTH + 0.03], undefined, { background: '#17393f', color: '#f3ead6' });

  // Beams from wall to wall, each one with its columns and two lamps
  for (const z of [-1.4, SIDE_START, -11.8]) {
    const x = z > SIDE_START ? ENTRANCE + ((SIDE - ENTRANCE) * z) / SIDE_START : SIDE;
    box([x * 2, 0.34, 0.3], materials.petrol, [0, HEIGHT - 0.17, z]);
    for (const side of [-1, 1]) {
      box([0.34, HEIGHT, 0.4], materials.petrol, [side * (x - 0.1), HEIGHT / 2, z]);
      block(side * (x - 0.1), z, 0.34, 0.4);
      box([1.1, 0.14, 0.14], materials.petrol, [side * (x - 0.55), HEIGHT - 0.62, z], [0, 0, side * 0.75]);
      lamp(new THREE.BoxGeometry(1.3, 0.04, 0.14), 0xffe9c9, [side * x * 0.52, HEIGHT - 0.36, z]);
    }
  }
  return diagonals;
}

// What makes it a workshop: the plan of the robot, spare parts and tools.
function addProps(builder, group, colliders, startZ, energy, [leftWall, rightWall]) {
  const { add, box, pipe, panel, label, lamp, materials } = builder;

  // Left: the plan, above a table with helmets
  box([3.1, 1.96, 0.08], materials.dark, [-0.5, 2.5, 0.05], undefined, leftWall);
  const plan = new THREE.MeshBasicMaterial({ map: createBlueprintTexture(), color: 0xb8c4c8 });
  add(new THREE.PlaneGeometry(2.9, 1.8), plan, [-0.5, 2.5, 0.1], undefined, leftWall).castShadow = false;
  box([3.3, 0.1, 0.75], materials.steel, [-0.5, 0.98, 0.45], undefined, leftWall);
  for (const x of [-2, 1]) box([0.12, 0.95, 0.65], materials.dark, [x, 0.47, 0.45], undefined, leftWall);
  for (const [x, paint, turn] of [[-1.6, materials.orange, 0.3], [-0.75, materials.petrol, -0.15]]) {
    createHelmet(builder, leftWall, [x, 1.03, 0.45], paint).head.rotation.y = turn;
  }
  box([0.62, 0.28, 0.36], materials.orange, [0.45, 1.17, 0.45], [0, 0.2, 0], leftWall); // toolbox
  box([0.3, 0.05, 0.05], materials.dark, [0.45, 1.36, 0.45], [0, 0.2, 0], leftWall);

  // Right: batteries that still have energy, and tools
  box([2.1, 1.3, 0.16], materials.petrol, [0.6, 2.2, 0.08], undefined, rightWall);
  label('Baterías', [0.9, 0.2], [0.6, 3.02, 0.06], undefined, { background: '#f4c542' }, rightWall);
  for (let i = 0; i < 4; i++) {
    const x = 0.6 + (i - 1.5) * 0.48;
    // The last one is empty: its battery is in the charger.
    if (i < 3) add(new THREE.CylinderGeometry(0.12, 0.12, 0.8, 24), energy.createFlow(COLORS.blue, 1), [x, 2.2, 0.22], undefined, rightWall).castShadow = false;
    for (const y of [1.74, 2.66]) pipe(0.16, 0.1, materials.steel, [x, y, 0.22], undefined, rightWall);
  }
  for (const [i, length] of [0.7, 0.55, 0.85].entries()) {
    const x = -1.3 - i * 0.36;
    box([0.07, length, 0.05], materials.steel, [x, 2.4 - length / 2, 0.06], undefined, rightWall);
    add(new THREE.TorusGeometry(0.09, 0.035, 8, 20, Math.PI * 1.5), materials.steel, [x, 2.46, 0.06], [0, 0, -0.8], rightWall);
  }

  // Next to the terminal of the arms: a rack with two more
  const rack = new THREE.Group();
  rack.position.set(-3.7, 0, -WORKSHOP_LENGTH + 0.1);
  group.add(rack);
  rack.updateMatrixWorld();
  box([2.6, 0.14, 0.2], materials.dark, [0, 3.1, 0.08], undefined, rack);
  for (const x of [-0.75, 0.05]) createArm(builder, rack, [x, 2.85, 0.3], x < 0 ? -1 : 1);
  box([0.5, 1.5, 0.04], materials.petrol, [0.9, 2.2, 0.04], undefined, rack);
  for (const y of [1.75, 2.2, 2.65]) lamp(new THREE.BoxGeometry(0.34, 0.05, 0.02), COLORS.amber, [0.9, y, 0.07], undefined, rack);
  label('Brazos de repuesto', [1.6, 0.2], [-0.35, 3.34, 0.03], undefined, { background: '#f4c542' }, rack);

  // Where the load must go
  const { x, z } = getRobotPose(ROUTE_SECONDS).load;
  for (const [sideX, sideZ] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) {
    panel([0.7, 0.1], materials.hazard, [x + sideX * 0.65, 0.01, z + sideZ * 1.1], [-HALF_TURN, 0, 0]);
    panel([0.1, 0.7], materials.hazard, [x + sideX * 0.95, 0.01, z + sideZ * 0.8], [-HALF_TURN, 0, 0]);
  }

  // These are on walls that turn, so the obstacle of each one is a line: the table, the batteries, the tools and the arms.
  for (const [wall, from, to, distance, radius] of [[leftWall, -2.1, 1.1, 0.42, 0.4], [rightWall, -2.1, 1.5, 0.15, 0.25], [rack, -0.85, 1, 0.2, 0.3]]) {
    const [start, end] = [from, to].map((along) => wall.localToWorld(new THREE.Vector3(along, 0, distance)));
    colliders.push({ x: start.x, z: start.z, toX: end.x, toZ: end.z, radius });
  }
}

// Two posts with a beam, where the chains hold the robot, and the charger of its battery.
// Returns the parts that move: the chains and the two clamps that hold the arms.
function addDock(builder, group, energy, block) {
  const { add, box, pipe, lamp, panel, materials } = builder;
  pipe(1.75, 0.05, materials.dark, [0, 0.025, DOCK_Z]);
  add(new THREE.RingGeometry(1.5, 1.72, 64), materials.hazard, [0, 0.054, DOCK_Z], [-HALF_TURN, 0, 0]);
  lamp(new THREE.TorusGeometry(1.42, 0.025, 8, 64), COLORS.amber, [0, 0.055, DOCK_Z], [HALF_TURN, 0, 0]);

  for (const side of [-1, 1]) {
    box([0.34, HEIGHT - 0.5, 0.46], materials.petrol, [side * POST, (HEIGHT - 0.5) / 2, DOCK_Z]);
    box([0.5, 0.3, 0.7], materials.dark, [side * POST, 0.15, DOCK_Z]);
    panel([0.32, 0.9], materials.hazard, [side * POST, 0.8, DOCK_Z + 0.235]);
    lamp(new THREE.BoxGeometry(0.05, 1.6, 0.02), COLORS.amber, [side * POST, 2.6, DOCK_Z + 0.235]);
    block(side * POST, DOCK_Z, 0.5, 0.7);
    // Rails of the crane, from the dock to the exit
    box([0.16, 0.24, WORKSHOP_LENGTH - 5], materials.orange, [side * 0.6, HEIGHT - 0.46, -(WORKSHOP_LENGTH + 5) / 2]);
  }
  box([POST * 2 + 0.5, 0.4, 0.5], materials.petrol, [0, HEIGHT - 0.5, DOCK_Z]);
  box([1.2, 0.36, 0.7], materials.orange, [0, HEIGHT - 0.86, DOCK_Z]);

  // The upper end goes into the crane, so there is always enough chain when the body goes down.
  const chains = new THREE.Group();
  group.add(chains);
  for (const x of [-0.32, 0.32]) addChain(builder, chains, [x, 2.3, 0], 2.3);

  const clamps = [-1, 1].map((side) => {
    const clamp = new THREE.Group();
    clamp.position.set(side * (POST - 0.1), 0, DOCK_Z);
    group.add(clamp);
    const bar = box([1, 0.12, 0.12], materials.steel, [0, 0, 0], undefined, clamp);
    const claw = box([0.12, 0.3, 0.34], materials.orange, [0, 0, 0], undefined, clamp);
    // The length goes to the middle of the room.
    return (length, y) => {
      clamp.position.y = y;
      bar.scale.x = length;
      bar.position.x = (-side * length) / 2;
      claw.position.x = -side * length;
    };
  });

  // The crane broke above the exit, and that is why the load fell.
  box([1.3, 0.34, 0.6], materials.orange, [0.1, HEIGHT - 0.8, -WORKSHOP_LENGTH + 1.4], [0.1, 0.12, -0.22]);
  addChain(builder, group, [-0.35, HEIGHT - 0.8, -WORKSHOP_LENGTH + 1.4], 1.1, [0, 0, 0.06]);
  addChain(builder, group, [0.5, HEIGHT - 1, -WORKSHOP_LENGTH + 1.4], 0.5, [0, 0, -0.1]);

  // Charger, with a line of energy to the dock
  const [x, z] = [CHARGER.x, DOCK_Z + CHARGER.z];
  pipe(0.26, 0.1, materials.dark, [x, 0.05, z]);
  pipe(0.13, 0.9, materials.petrol, [x, 0.5, z]);
  pipe(0.19, 0.08, materials.orange, [x, CHARGER.y - 0.22, z]);
  lamp(new THREE.TorusGeometry(0.19, 0.018, 8, 32), COLORS.blue, [x, CHARGER.y - 0.17, z], [HALF_TURN, 0, 0]);
  block(x, z, 0.4, 0.4);
  return { chains, clamps };
}

export function createWorkshop(scene, colliders, materials, startZ, titles, play) {
  const group = new THREE.Group();
  group.position.z = startZ;
  scene.add(group);
  const parts = createBuilder(group, colliders, materials);
  const builder = { ...parts, block: (x, z, width, depth) => parts.block(x, startZ + z, width, depth) };
  const energy = createEnergy();

  const diagonals = addHull(builder, group, colliders, startZ);
  group.updateMatrixWorld(true);
  addProps(builder, group, colliders, startZ, energy, diagonals);
  const { chains, clamps } = addDock(builder, group, energy, builder.block);
  const breach = createBreach(builder, group, energy, BREACH, play);
  colliders.push(...breach.obstacles.map(({ z, toZ = z, ...obstacle }) => ({ ...obstacle, z: startZ + z, toZ: startZ + toZ })));

  // In the order the player repairs them: in front of the robot, left and right.
  const terminals = [
    { x: 2.9, z: -3.9, turn: 0 },
    { x: -SIDE + 0.6, z: -10.6, turn: HALF_TURN },
    { x: SIDE - 0.6, z: -9.4, turn: -HALF_TURN },
  ];
  const benches = terminals.map((position, i) => {
    const bench = createWorkbench(builder, group, position, ['battery', 'arms', 'route'][i], titles[i]);
    bench.setState('off');
    return bench;
  });
  for (const [text, i] of [['Brazos del robot', 1], ['Ruta del robot', 2]]) {
    const { z, turn } = terminals[i];
    builder.label(text, [1.5, 0.22], [Math.sign(terminals[i].x) * (SIDE - 0.02), 2.4, z], [0, turn, 0], { background: '#f4c542' });
  }

  const robot = createRobot(builder, group, energy, CHARGER);
  const load = createLoad(builder, group);
  addBrokenFloor(builder, [0, getRobotPose(0).load.z]);

  // The player cannot walk through them, also while they move.
  const getCircles = ({ robot: { x, z }, load: { x: loadX, z: loadZ } }) => [
    { x, z: startZ + z, radius: ROBOT_RADIUS },
    { x: loadX, z: startZ + loadZ, radius: LOAD_RADIUS },
  ];
  const circles = getCircles(getRobotPose(0));
  colliders.push(...circles);

  function showArms(value) {
    const apart = robot.setArms(value);
    // The clamps push the arms to the shoulders, and then they go back.
    const back = THREE.MathUtils.smoothstep(value, 0.42, 0.55);
    for (const setClamp of clamps) setClamp((POST - 0.1 - 1.1 - apart) * (1 - back) + 0.15, 2.95);
  }

  let last = getRobotPose(0);
  function showRoute(progress) {
    const pose = getRobotPose(progress * ROUTE_SECONDS);
    robot.setPose(pose.robot);
    chains.position.set(0, 0.95 - 0.75 * pose.robot.dock + 1.9 * pose.robot.free, DOCK_Z);
    load.position.set(pose.load.x, pose.load.y, pose.load.z);
    load.rotation.y = pose.load.turn - Math.PI;
    getCircles(pose).forEach((circle, i) => Object.assign(circles[i], circle));

    if (pose.step !== last.step && pose.sound) play(pose.sound);
    if (pose.step === last.step && pose.footsteps > last.footsteps) play('robotStep');
    last = pose;
  }

  // Four lights and one with shadow, like the other levels (reactor.js explains why). The red one is in the broken wall.
  const lamps = [
    [0xfff1dc, 34, [0.9, 4.3, DOCK_Z + 3]],
    [0xcfe6ff, 16, [-4.6, 3.6, -9.6]],
    [0xffd9a8, 14, [1.6, 3.8, -10]],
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
  group.add(new THREE.HemisphereLight(0xcfe3ff, 0x3a3428, 0.65));

  const repairs = createRepairs(
    [
      { show: robot.setCharge, duration: 3.2, sound: 'battery' },
      { show: showArms, duration: 3.4, sound: 'arms' },
      {
        show: showRoute,
        duration: ROUTE_SECONDS,
        // The robot waits, so it never pushes the player or closes the way.
        isBlocked: (progress, player) => isInTheWay(player, getCircles(getRobotPose(progress * ROUTE_SECONDS))),
      },
    ],
    play,
  );
  robot.setCharge(0);
  showArms(0);
  showRoute(0);

  return {
    group,
    terminals: terminals.map(({ x, z }) => ({ x, z: startZ + z })),
    setTerminal: (index, state) => benches[index].setState(state),
    repair: repairs.start,
    animate(time) {
      energy.setTime(time);
      robot.animate(time);
      breach.animate(time);
    },
    update(seconds, player) {
      breach.update(seconds);
      return repairs.update(seconds, player);
    },
  };
}
