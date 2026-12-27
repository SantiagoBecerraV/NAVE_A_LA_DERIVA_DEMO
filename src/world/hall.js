import * as THREE from 'three';
import { bridgeDoor } from './bridgeDoor.js';
import { createDoor } from './airlock.js';
import { addFace } from './bridgeHull.js';
import { COLORS, createBuilder } from './builder.js';
import { joinMeshes } from './join.js';
import { createRepairs } from './repairs.js';
import { createRocket, createRocketMaterials } from './rocket.js';
import { createScoreTexture } from './textures.js';

// The last room: inside the space station. The player comes out of the tube of the ship, sees the time of the game
// and presses one of two buttons. Inside this file, z = 0 is the closed end of the tube.
const HALF_TURN = Math.PI / 2;
const TUBE = 5; // meters
const ROOM_Z = -TUBE - 0.3; // where the room starts
const HEIGHT = 4.4;
// The right half of the floor, from the door to the front: x, and z from the start of the room
const SIDE = [[1.3, 0], [5.4, -2.2], [6.4, -6], [5.4, -9.6], [2.7, -12]].map(([x, z]) => ({ x, z: ROOM_Z + z }));
const FIRST_WINDOW = 2; // the walls before this corner are not windows
const CENTER_Z = ROOM_Z - 6;
const SHIP = { x: 27, y: -5, z: ROOM_Z - 34, scale: 3.6 }; // the ship of the player, outside
const GREEN = 0x4f9d58;
const SCORE_Y = 2.72; // height of the sign with the time

export const HALL_START = { x: 0, z: ROOM_Z - 2.2 }; // where the player can move again
export const HALL_BUTTONS = [
  { x: -1.25, z: ROOM_Z - 8.1, text: 'Jugar de nuevo', color: 0x37c871 },
  { x: 1.25, z: ROOM_Z - 8.1, text: 'Terminar juego', color: 0xff5a36 },
];
const PLANTS = [[-4.9, -3.4], [-5.5, -4.7], [4.9, -3.4]].map(([x, z]) => ({ x, z: ROOM_Z + z, radius: 0.5 }));
const SOFAS = [-1, 1].map((side) => ({ x: side * 5.2, z: ROOM_Z - 6.6, toX: side * 4.75, toZ: ROOM_Z - 8.6, radius: 0.42 }));

const corners = [...SIDE, ...SIDE.map(({ x, z }) => ({ x: -x, z })).reverse()];
export const HALL_WALLS = corners.slice(1).map(({ x, z }, i) => ({ x: corners[i].x, z: corners[i].z, toX: x, toZ: z, radius: 0.12 }));

function addTube({ add, box, lamp, materials }) {
  const glow = new THREE.MeshBasicMaterial({ color: 0xffe2b4 });
  add(new THREE.CylinderGeometry(1.7, 1.7, TUBE, 40, 1, true).scale(-1, 1, 1), materials.quilt, [0, 1.25, -TUBE / 2], [HALF_TURN, 0, 0]);
  box([2.6, 0.08, TUBE], materials.navy, [0, -0.04, -TUBE / 2]);
  for (let z = -0.4; z > -TUBE; z -= 0.7) {
    add(new THREE.TorusGeometry(1.68, 0.09, 12, 48), materials.enamel, [0, 1.25, z]);
    add(new THREE.TorusGeometry(1.6, 0.02, 8, 48), glow, [0, 1.25, z - 0.35]);
  }
  for (const x of [-1.15, 1.15]) lamp(new THREE.BoxGeometry(0.05, 0.03, TUBE), 0x9fe4ff, [x, 0.02, -TUBE / 2]);
  // The wall at the end of the tube, around the door
  const wall = new THREE.Shape().absarc(0, 1.25, 1.7, 0, Math.PI * 2);
  wall.holes.push(new THREE.Path([[-1, 0], [1, 0], [1, 2.4], [-1, 2.4]].map(([x, y]) => new THREE.Vector2(x, y))));
  add(new THREE.ShapeGeometry(wall, 40), materials.enamel, [0, 0, -TUBE + 0.01]);
  // The door of the ship, closed behind the player
  add(new THREE.CircleGeometry(1.7, 40), materials.navy, [0, 1.25, -0.02], [0, Math.PI, 0]);
  add(new THREE.TorusGeometry(1.1, 0.07, 10, 48), materials.brass, [0, 1.25, -0.06]);
  for (let i = 0; i < 8; i++) {
    const angle = (i / 8) * Math.PI * 2;
    box([0.12, 0.5, 0.1], materials.brass, [Math.sin(angle) * 1.35, 1.25 + Math.cos(angle) * 1.35, -0.06], [0, 0, -angle]);
  }
}

function addShell(builder, group) {
  const { add, box, materials } = builder;
  const top = ({ x, z }) => [x, HEIGHT, z];
  const floor = ({ x, z }) => [x, 0, z];
  const inside = new THREE.Vector3(0, 2, CENTER_Z);
  const outline = new THREE.Shape(corners.map(({ x, z }) => new THREE.Vector2(x, -z)));
  add(new THREE.ShapeGeometry(outline), materials.wood, [0, 0, 0], [-HALF_TURN, 0, 0]);
  const ceiling = new THREE.Shape(corners.map(({ x, z }) => new THREE.Vector2(x, z)));
  add(new THREE.ShapeGeometry(ceiling), materials.enamel, [0, HEIGHT, 0], [HALF_TURN, 0, 0]);

  // The wall of the door, over and beside it
  const half = SIDE[0].x;
  addFace(builder, materials.enamel, [[-half, 2.4, ROOM_Z], [half, 2.4, ROOM_Z], [half, HEIGHT, ROOM_Z], [-half, HEIGHT, ROOM_Z]], inside);
  for (const side of [-1, 1]) addFace(builder, materials.enamel, [[side, 0, ROOM_Z], [side * half, 0, ROOM_Z], [side * half, 2.4, ROOM_Z], [side, 2.4, ROOM_Z]], inside);

  corners.slice(1).forEach((to, i) => {
    const from = corners[i];
    const isWindow = i >= FIRST_WINDOW && i < corners.length - 2 - FIRST_WINDOW;
    const at = (corner, y) => [corner.x, y, corner.z];
    const angle = Math.atan2(-(to.z - from.z), to.x - from.x);
    const length = Math.hypot(to.x - from.x, to.z - from.z);
    const middle = (y) => [(from.x + to.x) / 2, y, (from.z + to.z) / 2];
    if (isWindow) {
      addFace(builder, materials.quilt, [floor(from), floor(to), at(to, 0.45), at(from, 0.45)], inside);
      addFace(builder, materials.glass, [at(from, 0.45), at(to, 0.45), at(to, 3.9), at(from, 3.9)], inside);
      addFace(builder, materials.enamel, [at(from, 3.9), at(to, 3.9), top(to), top(from)], inside);
      box([length, 0.08, 0.34], materials.wood, middle(0.47), [0, angle, 0]);
      box([length, 0.1, 0.1], materials.brass, middle(3.88), [0, angle, 0]);
    } else {
      addFace(builder, materials.enamel, [floor(from), floor(to), top(to), top(from)], inside);
      box([length, 1, 0.08], materials.wood, middle(0.5), [0, angle, 0]);
      box([length, 0.04, 0.12], materials.brass, middle(1.02), [0, angle, 0]);
    }
    box([0.2, HEIGHT, 0.2], materials.enamel, [from.x, HEIGHT / 2, from.z], [0, angle, 0]);
  });

  // Two rings of light on the ceiling, and a round carpet
  const light = new THREE.MeshBasicMaterial({ color: 0xfff0d6 });
  for (const [radius, size] of [[3.7, 0.07], [2.2, 0.05]]) {
    add(new THREE.TorusGeometry(radius, size, 10, 80), light, [0, HEIGHT - 0.04, CENTER_Z], [HALF_TURN, 0, 0]).castShadow = false;
  }
  add(new THREE.CircleGeometry(3.05, 64), materials.brass, [0, 0.008, CENTER_Z], [-HALF_TURN, 0, 0]);
  add(new THREE.CircleGeometry(3, 64), materials.navy, [0, 0.012, CENTER_Z], [-HALF_TURN, 0, 0]);
  add(new THREE.RingGeometry(2.1, 2.14, 64), materials.brass, [0, 0.016, CENTER_Z], [-HALF_TURN, 0, 0]);

  // Green things, because this place is full of life
  const leaf = new THREE.MeshStandardMaterial({ color: GREEN, roughness: 0.7, side: THREE.DoubleSide });
  for (const { x, z } of PLANTS) {
    add(new THREE.CylinderGeometry(0.42, 0.3, 0.62, 28), materials.enamel, [x, 0.31, z]);
    add(new THREE.TorusGeometry(0.42, 0.03, 8, 32), materials.brass, [x, 0.62, z], [HALF_TURN, 0, 0]);
    add(new THREE.CylinderGeometry(0.39, 0.39, 0.02, 24), materials.dark, [x, 0.6, z]);
    for (let i = 0; i < 16; i++) {
      const lean = 0.25 + (i % 4) * 0.24;
      const size = 1.45 - (i % 4) * 0.2;
      const blade = new THREE.SphereGeometry(0.5, 10, 8).scale(0.16, 1, 0.025).translate(0, 0.5, 0).rotateX(lean).scale(size, size, size);
      add(blade, leaf, [x, 0.55, z], [0, i * 2.4, 0]);
    }
  }
  for (const { x, z, toX, toZ } of SOFAS) {
    const sofa = new THREE.Group();
    sofa.position.set((x + toX) / 2, 0, (z + toZ) / 2);
    sofa.rotation.y = Math.atan2(toX - x, toZ - z);
    group.add(sofa);
    const back = Math.sign(x) * 0.33;
    box([0.8, 0.3, 2.3], materials.navy, [0, 0.2, 0], undefined, sofa);
    box([0.76, 0.16, 2.24], materials.quilt, [0, 0.42, 0], undefined, sofa);
    box([0.16, 0.5, 2.3], materials.quilt, [back, 0.68, 0], undefined, sofa);
  }
}

// The two big buttons. Returns the parts that go down.
function addButtons({ add, box, pipe, label, materials }, group) {
  return HALL_BUTTONS.map(({ x, z, text, color }) => {
    add(new THREE.CylinderGeometry(0.26, 0.42, 0.84, 36), materials.navy, [x, 0.42, z]);
    pipe(0.46, 0.06, materials.brass, [x, 0.03, z]);
    add(new THREE.CylinderGeometry(0.43, 0.28, 0.14, 40), materials.enamel, [x, 0.9, z]);
    add(new THREE.TorusGeometry(0.42, 0.035, 10, 48), materials.brass, [x, 0.97, z], [HALF_TURN, 0, 0]);
    add(new THREE.TorusGeometry(0.3, 0.025, 10, 48), new THREE.MeshBasicMaterial({ color }), [x, 0.98, z], [HALF_TURN, 0, 0]);
    box([1.24, 0.34, 0.05], materials.brass, [x, 0.62, z + 0.42], [-0.12, 0, 0]);
    label(text, [1.18, 0.28], [x, 0.623, z + 0.448], [-0.12, 0, 0], { background: '#16293f', color: '#f6efdf' });
    const button = new THREE.Group();
    button.userData.moves = true;
    button.position.set(x, 0.98, z);
    group.add(button);
    const paint = new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.45, roughness: 0.35 });
    pipe(0.25, 0.16, paint, [0, 0.05, 0], undefined, button);
    add(new THREE.SphereGeometry(0.25, 32, 12, 0, Math.PI * 2, 0, HALF_TURN).scale(1, 0.34, 1), paint, [0, 0.13, 0], undefined, button);
    return button;
  });
}

// A small robot that flies beside the door and looks at the player
function addHelper({ add, materials }, group) {
  const robot = new THREE.Group();
  robot.userData.moves = true;
  group.add(robot);
  const light = new THREE.MeshBasicMaterial({ color: 0x8ff0ff });
  add(new THREE.SphereGeometry(0.24, 32, 24), materials.enamel, [0, 0, 0], undefined, robot);
  add(new THREE.SphereGeometry(0.2, 32, 20).scale(1, 0.72, 0.6), materials.navy, [0, 0.02, 0.135], undefined, robot);
  add(new THREE.TorusGeometry(0.245, 0.016, 8, 40), materials.brass, [0, -0.02, 0], [HALF_TURN, 0, 0], robot);
  add(new THREE.CylinderGeometry(0.012, 0.012, 0.16, 8), materials.steel, [0, 0.3, 0], undefined, robot);
  add(new THREE.SphereGeometry(0.035, 14, 10), materials.orange, [0, 0.39, 0], undefined, robot);
  for (const side of [-1, 1]) add(new THREE.SphereGeometry(0.1, 18, 12).scale(0.45, 1.25, 0.8), materials.orange, [side * 0.3, -0.06, 0], [0, 0, side * 0.35], robot);
  const eyes = new THREE.Group();
  eyes.userData.moves = true;
  eyes.position.set(0, 0.03, 0.25);
  robot.add(eyes);
  for (const side of [-1, 1]) add(new THREE.CapsuleGeometry(0.022, 0.045, 6, 12), light, [side * 0.07, 0, 0], undefined, eyes);
  return (time, player) => {
    robot.position.set(2.7, 1.62 + Math.sin(time * 1.6) * 0.06, ROOM_Z - 4.9);
    // It looks at the player, wherever the player goes.
    robot.rotation.set(0, Math.atan2(player.x - robot.position.x, player.z - group.position.z - robot.position.z), Math.sin(time * 1.1) * 0.08);
    eyes.scale.y = time % 3.7 < 0.13 ? 0.1 : 1;
  };
}

export function createHall(scene, colliders, materials, startZ, play) {
  const group = new THREE.Group();
  group.position.z = startZ;
  scene.add(group);
  const parts = createBuilder(group, colliders, materials);
  const builder = { ...parts, block: (x, z, width, depth) => parts.block(x, startZ + z, width, depth) };

  addTube(builder);
  addShell(builder, group);
  const door = createDoor(builder, group, colliders, -TUBE - 0.15, -1, play, { ...bridgeDoor, isDouble: true });
  const buttons = addButtons(builder, group);
  const updateHelper = addHelper(builder, group);
  const ship = createRocket(builder, createRocketMaterials());
  const dock = new THREE.Group();
  dock.userData.moves = true;
  dock.position.set(SHIP.x, SHIP.y, SHIP.z);
  dock.rotation.set(0.12, 1.15, 0);
  dock.scale.setScalar(SHIP.scale);
  dock.add(ship.group);
  joinMeshes(dock); // without shadows: it is outside
  group.add(dock);

  // The time of the game, made of light in front of the window
  const score = new THREE.Mesh(
    new THREE.PlaneGeometry(5.1, 2.55),
    new THREE.MeshBasicMaterial({ transparent: true, toneMapped: false, depthWrite: false, side: THREE.DoubleSide }),
  );
  score.position.set(0, SCORE_Y, ROOM_Z - 10.4);

  const lamps = [
    [0xffecd0, 52, [0, 3.9, CENTER_Z]],
    [0xffdcb0, 14, [-4, 3, ROOM_Z - 3]],
    [0xffdcb0, 14, [4, 3, ROOM_Z - 3]],
    [0xffe2b4, 9, [0, 1.9, -TUBE / 2]],
  ].map(([color, strength, position]) => {
    const light = new THREE.PointLight(color, strength);
    light.position.set(...position);
    group.add(light);
    return light;
  });
  const [main] = lamps;
  main.castShadow = true;
  main.shadow.mapSize.set(1024, 1024);
  main.shadow.bias = -0.002;
  main.shadow.normalBias = 0.03;
  group.add(new THREE.HemisphereLight(0xe6f1ff, 0x8a6a48, 1.1));
  for (const x of [-1.05, 1.05]) builder.lamp(new THREE.CapsuleGeometry(0.03, 1.4, 6, 12), COLORS.blue, [x * 2.55, 2, ROOM_Z - 0.95], [0, 0, 0]);
  joinMeshes(group, true);
  group.add(score); // after joining, because its picture changes

  for (const wall of [...HALL_WALLS, ...PLANTS, ...SOFAS, ...HALL_BUTTONS.map(({ x, z }) => ({ x, z, radius: 0.45 }))]) {
    const { x, z, toX = x, toZ = z, radius } = wall;
    colliders.push({ x, z: startZ + z, toX, toZ: startZ + toZ, radius });
  }

  let choice = null;
  const repairs = createRepairs(
    buttons.map((button, i) => ({
      duration: 0.8,
      sound: 'press',
      show(progress) {
        button.position.y = 0.98 - Math.sin(Math.min(1, progress * 1.6) * Math.PI) * 0.09;
        if (progress === 1) choice = i;
      },
    })),
    play,
  );

  return {
    group,
    door,
    terminals: HALL_BUTTONS.map(({ x, z }) => ({ x, z: startZ + z })),
    // The other names are the same as in the rooms of the levels.
    repair: repairs.start,
    update: repairs.update,
    // Nothing until the player presses a button. Then, its number.
    getChoice: () => choice,
    setScore(rows, total) {
      score.material.map?.dispose();
      score.material.map = createScoreTexture(rows, total);
      score.material.needsUpdate = true;
    },
    animate(time, player) {
      updateHelper(time, player);
      score.position.y = SCORE_Y + Math.sin(time * 0.8) * 0.02;
    },
  };
}
