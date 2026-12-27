import * as THREE from 'three';
import { bridgeDoor } from './bridgeDoor.js';
import { createDoor } from './airlock.js';
import { addFace } from './bridgeHull.js';
import { createBuilder } from './builder.js';
import { addHallDesk, DESK } from './hallDesk.js';
import { createPlanTexture, createTripsTexture } from './hallTextures.js';
import { addHelper } from './helper.js';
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
  { x: -0.86, z: ROOM_Z - 8.1, text: 'Jugar de nuevo', detail: 'Empieza otra vez', color: 0x2fb866 },
  { x: 0.86, z: ROOM_Z - 8.1, text: 'Terminar juego', detail: 'Viaja a la Tierra', color: 0xe8552f },
];
// Both of them are in one desk.
export const HALL_DESK = { x: -DESK.width / 2 + 0.3, z: ROOM_Z - 8.1, toX: DESK.width / 2 - 0.3, toZ: ROOM_Z - 8.1, radius: 0.36 };
const PLANTS = [[-4.85, -3.1], [-4.1, -2.5], [4.85, -3.1]].map(([x, z]) => ({ x, z: ROOM_Z + z, radius: 0.76 })); // with their leaves
const SOFAS = [-1, 1].map((side) => ({ x: side * 5.2, z: ROOM_Z - 6.6, toX: side * 4.75, toZ: ROOM_Z - 8.6, radius: 0.42 }));

// Small tables beside the sofas, and a telescope to look at the planet
const TABLES = [-1, 1].map((side) => ({ x: side * 4.62, z: ROOM_Z - 9.15, radius: 0.27 }));
const TELESCOPE = { x: -3.75, z: ROOM_Z - 10.1, radius: 0.36 };
const HELPER = { x: 2.7, z: ROOM_Z - 4.9, radius: 0.42 }; // the robot
const SCREEN = { x: -2.6, z: ROOM_Z - 10.4, toX: 2.6, toZ: ROOM_Z - 10.4, radius: 0.14 }; // the big one, with the time

const corners = [...SIDE, ...SIDE.map(({ x, z }) => ({ x: -x, z })).reverse()];
const WALLS = corners.map(({ x, z }, i) => {
  const { x: toX, z: toZ } = corners[(i + 1) % corners.length];
  return { x, z, toX, toZ, radius: 0.18 };
});
// Everything that the player cannot walk through
export const HALL_OBSTACLES = [...WALLS, ...PLANTS, ...SOFAS, ...TABLES, TELESCOPE, HELPER, SCREEN, HALL_DESK];

function addTube({ add, box, pipe, lamp, materials }) {
  const glow = new THREE.MeshBasicMaterial({ color: 0xffe2b4 });
  const skin = new THREE.CylinderGeometry(1.7, 1.7, TUBE, 40, 1, true).scale(-1, 1, 1);
  const { uv } = skin.attributes;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 10, uv.getY(i) * TUBE); // in meters
  add(skin, materials.panels, [0, 1.25, -TUBE / 2], [HALF_TURN, 0, 0]);
  box([2.6, 0.08, TUBE], materials.rubber, [0, -0.04, -TUBE / 2]);
  for (let z = -0.5; z > -TUBE; z -= 0.5) box([2.1, 0.012, 0.04], materials.steel, [0, 0.004, z]); // so nobody slips
  for (const side of [-1, 1]) {
    pipe(0.018, TUBE - 0.7, materials.rail, [side * 1.5, 1, -TUBE / 2], [HALF_TURN, 0, 0]);
    for (let z = -0.6; z > -TUBE; z -= 0.95) pipe(0.012, 0.14, materials.steel, [side * 1.56, 1, z], [0, 0, HALF_TURN]);
    pipe(0.035, TUBE, materials.rubber, [side * 1.1, 2.42, -TUBE / 2], [HALF_TURN, 0, 0]); // cables and air
    pipe(0.022, TUBE, materials.orange, [side * 1.2, 2.33, -TUBE / 2], [HALF_TURN, 0, 0]);
  }
  for (let z = -0.4; z > -TUBE; z -= 0.7) {
    add(new THREE.TorusGeometry(1.69, 0.05, 10, 48), materials.shell, [0, 1.25, z]);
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

// Vertical pieces of wood with a dark space between them. "length" is the size of the wall that they cover.
function addSlats({ cover, box, materials }, parent, length, height, middle) {
  box([length, height, 0.03], materials.rubber, [0, middle, 0.015], undefined, parent);
  const count = Math.round(length / 0.088);
  for (let i = 0; i < count; i++) {
    const x = -length / 2 + ((i + 0.5) * length) / count;
    cover([height, 0.052, 0.032], materials.wood, [x, middle, 0.044], [0, 0, HALF_TURN], parent, 0.004);
  }
}

function addShell(builder, group) {
  const { add, box, pipe, cover, label, materials } = builder;
  const top = ({ x, z }) => [x, HEIGHT, z];
  const floor = ({ x, z }) => [x, 0, z];
  const inside = new THREE.Vector3(0, 2, CENTER_Z);
  const outline = new THREE.Shape(corners.map(({ x, z }) => new THREE.Vector2(x, -z)));
  add(new THREE.ShapeGeometry(outline), materials.wood, [0, 0, 0], [-HALF_TURN, 0, 0]);
  const ceiling = new THREE.Shape(corners.map(({ x, z }) => new THREE.Vector2(x, z)));
  add(new THREE.ShapeGeometry(ceiling), materials.panels, [0, HEIGHT, 0], [HALF_TURN, 0, 0]);
  const warm = new THREE.MeshBasicMaterial({ color: 0xffdcae });

  // The wall of the door, over and beside it
  const half = SIDE[0].x;
  addFace(builder, materials.panels, [[-half, 2.4, ROOM_Z], [half, 2.4, ROOM_Z], [half, HEIGHT, ROOM_Z], [-half, HEIGHT, ROOM_Z]], inside);
  for (const side of [-1, 1]) addFace(builder, materials.panels, [[side, 0, ROOM_Z], [side * half, 0, ROOM_Z], [side * half, 2.4, ROOM_Z], [side, 2.4, ROOM_Z]], inside);
  label('Puerta 1     Nave Deriva 07', [1.9, 0.2], [0, 3.86, ROOM_Z - 0.06], [0, Math.PI, 0], { background: '#10202b', color: '#e9f3f2' });
  box([1.98, 0.28, 0.05], materials.shell, [0, 3.86, ROOM_Z - 0.03]);

  corners.slice(1).forEach((to, i) => {
    const from = corners[i];
    const isWindow = i >= FIRST_WINDOW && i < corners.length - 2 - FIRST_WINDOW;
    const at = (corner, y) => [corner.x, y, corner.z];
    const length = Math.hypot(to.x - from.x, to.z - from.z);
    // The things of this wall: x along it, y up, and z to the inside of the room
    const wall = new THREE.Group();
    wall.position.set((from.x + to.x) / 2, 0, (from.z + to.z) / 2);
    wall.rotation.y = Math.atan2(to.z - from.z, -(to.x - from.x));
    group.add(wall);

    if (isWindow) {
      addFace(builder, materials.panels, [floor(from), floor(to), at(to, 0.45), at(from, 0.45)], inside);
      addFace(builder, materials.glass, [at(from, 0.45), at(to, 0.45), at(to, 3.9), at(from, 3.9)], inside);
      addFace(builder, materials.panels, [at(from, 3.9), at(to, 3.9), top(to), top(from)], inside);
      cover([length, 0.05, 0.36], materials.wood, [0, 0.475, 0.06], undefined, wall, 0.012);
      box([length, 0.014, 0.014], warm, [0, 0.436, 0.21], undefined, wall);
      for (const [y, size] of [[0.53, 0.07], [3.88, 0.12]]) box([length, size, 0.1], materials.shell, [0, y, 0], undefined, wall);
      for (const x of [-length / 6, length / 6]) box([0.045, 3.35, 0.07], materials.shell, [x, 2.2, 0], undefined, wall);
      pipe(0.017, length - 0.5, materials.steel, [0, 1.02, 0.1], [0, 0, HALF_TURN], wall); // to hold on
      for (const x of [-length / 6, length / 6]) pipe(0.011, 0.1, materials.steel, [x, 1.02, 0.05], [HALF_TURN, 0, 0], wall);
    } else {
      addFace(builder, materials.panels, [floor(from), floor(to), top(to), top(from)], inside);
      const isLong = i === 1 || i === corners.length - 3; // the two walls with a screen
      addSlats(builder, wall, length - 0.3, isLong ? 3.7 : 1.05, isLong ? 2 : 0.65);
      if (!isLong) cover([length - 0.28, 0.035, 0.1], materials.wood, [0, 1.19, 0.05], undefined, wall, 0.008);
      box([length - 0.28, 0.1, 0.07], materials.dark, [0, 0.05, 0.035], undefined, wall);
      box([length - 0.3, 0.012, 0.012], warm, [0, 0.107, 0.066], undefined, wall);
      if (isLong) {
        const map = to.x > 0 ? createTripsTexture() : createPlanTexture();
        box([2.12, 1.22, 0.07], materials.dark, [0, 1.95, 0.095], undefined, wall);
        for (const side of [-1, 1]) box([2.12, 0.014, 0.016], materials.steel, [0, 1.95 + side * 0.603, 0.128], undefined, wall);
        add(new THREE.PlaneGeometry(2.04, 1.1475), new THREE.MeshBasicMaterial({ map, toneMapped: false }), [0, 1.95, 0.1315], undefined, wall).castShadow = false;
      }
    }
    // A column at each corner, with its screws
    box([0.17, HEIGHT, 0.17], materials.shell, [from.x, HEIGHT / 2, from.z], [0, wall.rotation.y, 0]);
    for (const y of [0.3, 1.5, 2.7, 3.9]) for (const x of [-0.05, 0.05]) pipe(0.009, 0.01, materials.steel, [length / 2 + x, y, 0.09], [HALF_TURN, 0, 0], wall);
  });

  // Rings of light in a metal frame, small lamps around them, and a round carpet
  const light = new THREE.MeshBasicMaterial({ color: 0xfff0d6 });
  for (const [radius, size] of [[3.7, 0.16], [2.2, 0.12]]) {
    add(new THREE.RingGeometry(radius - size, radius + size, 80), materials.shell, [0, HEIGHT - 0.045, CENTER_Z], [HALF_TURN, 0, 0]);
    for (const side of [-1, 1]) add(new THREE.CylinderGeometry(radius + side * size, radius + side * size, 0.045, 80, 1, true).scale(side, 1, 1), materials.shell, [0, HEIGHT - 0.022, CENTER_Z]);
    add(new THREE.RingGeometry(radius - size * 0.5, radius + size * 0.5, 80), light, [0, HEIGHT - 0.048, CENTER_Z], [HALF_TURN, 0, 0]).castShadow = false;
  }
  for (let i = 0; i < 12; i++) {
    const [x, z] = [Math.sin((i * Math.PI) / 6) * 4.6, CENTER_Z + Math.cos((i * Math.PI) / 6) * 4.6];
    add(new THREE.CylinderGeometry(0.1, 0.11, 0.03, 28), materials.shell, [x, HEIGHT - 0.015, z]);
    add(new THREE.CircleGeometry(0.075, 28), light, [x, HEIGHT - 0.032, z], [HALF_TURN, 0, 0]).castShadow = false;
  }
  const circle = (radius) => new THREE.ShapeGeometry(new THREE.Shape().absarc(0, 0, radius, 0, Math.PI * 2), 48);
  add(circle(3.05), materials.brass, [0, 0.006, CENTER_Z], [-HALF_TURN, 0, 0]);
  add(circle(3.02), materials.carpet, [0, 0.01, CENTER_Z], [-HALF_TURN, 0, 0]);
  add(new THREE.RingGeometry(2.1, 2.12, 64), materials.brass, [0, 0.014, CENTER_Z], [-HALF_TURN, 0, 0]);
}

function addPlants({ add, pipe, materials }) {
  const leaves = [GREEN, 0x3c8048, 0x6aa85c].map((color) => new THREE.MeshStandardMaterial({ color, roughness: 0.6, side: THREE.DoubleSide }));
  const earth = new THREE.MeshStandardMaterial({ color: 0x35281d, roughness: 1 });
  // A leaf is a flat sheet with a point. It bends down at its end.
  const createLeaf = (length, wide, lean) => {
    const leaf = new THREE.PlaneGeometry(1, 1, 4, 10);
    const { position } = leaf.attributes;
    for (let i = 0; i < position.count; i++) {
      const along = position.getY(i) + 0.5;
      const across = position.getX(i) * 2;
      const width = Math.sin(Math.min(1, along * 1.04) ** 0.75 * Math.PI) * wide + 0.006 * (1 - along);
      const bend = lean + along * 0.7;
      position.setXYZ(i, across * width, Math.cos(bend * 0.62) * along * length, Math.sin(bend * 0.62) * along * length + Math.abs(across) * width * 0.35);
    }
    leaf.computeVertexNormals();
    return leaf;
  };
  PLANTS.forEach(({ x, z }, plant) => {
    add(new THREE.CylinderGeometry(0.36, 0.27, 0.56, 40), materials.enamel, [x, 0.31, z]);
    add(new THREE.CylinderGeometry(0.29, 0.29, 0.05, 32), materials.rubber, [x, 0.025, z]);
    add(new THREE.TorusGeometry(0.355, 0.018, 10, 40), materials.enamel, [x, 0.59, z], [HALF_TURN, 0, 0]);
    add(new THREE.CylinderGeometry(0.335, 0.335, 0.02, 32), earth, [x, 0.565, z]);
    for (let i = 0; i < 26; i++) {
      const part = i / 26; // the first ones are the tall ones of the middle
      const length = 1.35 - part * 0.6 + ((i * 7) % 5) * 0.05;
      add(createLeaf(length, 0.062 + ((i * 3) % 4) * 0.012, part * 0.9), leaves[(i + plant) % 3], [x + Math.sin(i * 2.4) * 0.07, 0.56, z + Math.cos(i * 2.4) * 0.07], [0, i * 2.4 + plant, 0]);
    }
    for (let i = 0; i < 5; i++) pipe(0.012, 0.3, materials.wood, [x + Math.sin(i * 1.3) * 0.05, 0.68, z + Math.cos(i * 1.3) * 0.05]);
  });
}

function addFurniture({ add, box, pipe, cover, materials }, group) {
  const cloth = materials.fabric.clone();
  cloth.color.set(0x9a9384);
  const pillow = materials.fabric.clone();
  pillow.color.set(0xb4552a);
  for (const { x, z, toX, toZ } of SOFAS) {
    const sofa = new THREE.Group();
    sofa.position.set((x + toX) / 2, 0, (z + toZ) / 2);
    // Its back is behind it, at the side of the window.
    sofa.rotation.y = Math.atan2(toX - x, toZ - z) + (x > 0 ? 0 : Math.PI);
    group.add(sofa);
    for (const end of [-0.95, 0.95]) for (const side of [-0.28, 0.28]) pipe(0.018, 0.13, materials.steel, [side, 0.065, end], undefined, sofa);
    cover([0.8, 0.09, 2.3], materials.wood, [0, 0.165, 0], undefined, sofa, 0.01);
    for (const part of [-0.72, 0, 0.72]) {
      cover([0.66, 0.17, 0.71], cloth, [-0.05, 0.3, part], undefined, sofa, 0.06);
      cover([0.18, 0.42, 0.7], cloth, [0.27, 0.56, part], [0, 0, -0.16], sofa, 0.075);
    }
    for (const end of [-1.12, 1.12]) cover([0.74, 0.34, 0.1], cloth, [0, 0.38, end], undefined, sofa, 0.045);
    cover([0.13, 0.34, 0.34], pillow, [0.13, 0.55, -0.82], [0.2, 0, -0.35], sofa, 0.06);
  }

  // A table with a cup and a book
  for (const { x, z } of TABLES) {
    pipe(0.16, 0.02, materials.dark, [x, 0.01, z]);
    pipe(0.02, 0.46, materials.steel, [x, 0.24, z]);
    add(new THREE.CylinderGeometry(0.26, 0.25, 0.03, 48), materials.wood, [x, 0.485, z]);
    const cup = [[0.001, 0], [0.032, 0], [0.036, 0.01], [0.038, 0.085], [0.034, 0.085], [0.032, 0.012], [0.001, 0.012]].map((point) => new THREE.Vector2(...point));
    add(new THREE.LatheGeometry(cup, 28), materials.enamel, [x + 0.09, 0.5, z + 0.07]);
    add(new THREE.TorusGeometry(0.022, 0.005, 8, 20), materials.enamel, [x + 0.135, 0.545, z + 0.07]);
    add(new THREE.CircleGeometry(0.034, 24), materials.rubber, [x + 0.09, 0.572, z + 0.07], [-HALF_TURN, 0, 0]);
    box([0.17, 0.022, 0.23], pillow, [x - 0.08, 0.512, z - 0.03], [0, 0.4, 0]);
    box([0.162, 0.016, 0.236], materials.enamel, [x - 0.077, 0.512, z - 0.03], [0, 0.4, 0]);
  }

  const telescope = new THREE.Group();
  telescope.position.set(TELESCOPE.x, 0, TELESCOPE.z);
  telescope.rotation.y = 0.5;
  group.add(telescope);
  for (let i = 0; i < 3; i++) {
    const leg = new THREE.Group();
    leg.rotation.y = (i / 3) * Math.PI * 2;
    telescope.add(leg);
    cover([1.2, 0.036, 0.022], materials.wood, [0, 0.57, 0.17], [0, HALF_TURN, HALF_TURN - 0.27], leg, 0.005);
    pipe(0.018, 0.04, materials.rubber, [0, 0.02, 0.33], undefined, leg);
  }
  pipe(0.05, 0.1, materials.dark, [0, 1.16, 0], undefined, telescope);
  const tube = new THREE.Group();
  tube.position.y = 1.3;
  tube.rotation.x = 0.3 - HALF_TURN; // it looks up, through the window
  telescope.add(tube);
  pipe(0.075, 0.8, materials.enamel, [0, 0.1, 0], undefined, tube);
  for (const [y, radius] of [[0.46, 0.086], [-0.28, 0.08], [0.1, 0.08]]) pipe(radius, 0.05, materials.dark, [0, y, 0], undefined, tube);
  pipe(0.035, 0.16, materials.steel, [0, -0.38, 0], undefined, tube);
  pipe(0.026, 0.07, materials.rubber, [0, -0.47, 0], undefined, tube);
  pipe(0.018, 0.24, materials.dark, [0, -0.05, 0.11], undefined, tube);
}

// The big screen hangs from the ceiling. Returns the glass: its picture changes with every game.
function addScore({ box, pipe, materials }) {
  const { z } = SCREEN;
  for (const side of [-1, 1]) {
    box([0.06, 2.67, 0.06], materials.dark, [side * 2.58, SCORE_Y, z]);
    box([5.22, 0.06, 0.06], materials.dark, [0, SCORE_Y + side * 1.305, z]);
    pipe(0.016, HEIGHT - SCORE_Y - 1.3, materials.steel, [side * 1.9, (HEIGHT + SCORE_Y + 1.3) / 2, z]);
    pipe(0.05, 0.02, materials.steel, [side * 1.9, HEIGHT - 0.01, z]);
  }
  // The back of the screen, with its air vents
  box([5.14, 2.58, 0.03], materials.dark, [0, SCORE_Y, z - 0.02]);
  for (const x of [-1.5, 1.5]) for (let i = 0; i < 14; i++) box([1.3, 0.014, 0.01], materials.steel, [x, SCORE_Y - 0.4 + i * 0.06, z - 0.038]);
  const score = new THREE.Mesh(
    new THREE.PlaneGeometry(5.1, 2.55),
    new THREE.MeshBasicMaterial({ transparent: true, toneMapped: false, depthWrite: false }),
  );
  score.position.set(0, SCORE_Y, z);
  return score;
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
  addPlants(builder);
  addFurniture(builder, group);
  const buttons = addHallDesk(builder, group, HALL_BUTTONS);
  const updateHelper = addHelper(builder, group, [HELPER.x, 1.6, HELPER.z]);
  const score = addScore(builder);
  const ship = createRocket(builder, createRocketMaterials());
  const dock = new THREE.Group();
  dock.userData.moves = true;
  dock.position.set(SHIP.x, SHIP.y, SHIP.z);
  dock.rotation.set(0.12, 1.15, 0);
  dock.scale.setScalar(SHIP.scale);
  dock.add(ship.group);
  joinMeshes(dock); // without shadows: it is outside
  group.add(dock);

  const lamps = [
    [0xffecd0, 50, [0, 3.6, CENTER_Z]],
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
  joinMeshes(group, true);
  group.add(score); // after joining, because its picture changes

  for (const { x, z, toX = x, toZ = z, radius } of HALL_OBSTACLES) {
    colliders.push({ x, z: startZ + z, toX, toZ: startZ + toZ, radius });
  }

  let choice = null;
  const repairs = createRepairs(
    buttons.map((button, i) => ({
      duration: 0.8,
      sound: 'press',
      show(progress) {
        button.position.z = 0.03 - Math.sin(Math.min(1, progress * 1.6) * Math.PI) * 0.016;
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
    animate: updateHelper,
  };
}
