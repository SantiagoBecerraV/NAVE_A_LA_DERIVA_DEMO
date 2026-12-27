import * as THREE from 'three';
import { addDoorWall } from './airlock.js';
import { CABINETS, CHAIR, FIRST_SKYLIGHT, FIRST_WINDOW, RIBS, SEATS, TABLE } from './bridgePlan.js';
import { COLORS } from './builder.js';
import { addBeam } from './shaft.js';
import { createGaugeTexture } from './textures.js';

// The body of the bridge: floor, ribs, windows, seats and the wall of the entrance.
const HALF_TURN = Math.PI / 2;
const INSIDE = new THREE.Vector3(0, 2, -7);
const LAST = RIBS.length - 1;
const mirror = ([x, y, z]) => [-x, y, z];

// A flat piece between four points. It looks to the inside of the room, and its texture is measured in meters.
export function addFace({ add }, material, points, inside = INSIDE) {
  let corners = points.map((point) => new THREE.Vector3(...point));
  const getNormal = ([a, b, , d]) => b.clone().sub(a).cross(d.clone().sub(a)).normalize();
  if (getNormal(corners).dot(inside.clone().sub(corners[0])) < 0) corners = corners.reverse();
  const [a, b, c, d] = corners;
  const normal = getNormal(corners);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute([a, b, c, d].flatMap((point) => point.toArray()), 3));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute([normal, normal, normal, normal].flatMap((point) => point.toArray()), 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, a.distanceTo(b), 0, d.distanceTo(c), b.distanceTo(c), 0, a.distanceTo(d)], 2));
  geometry.setIndex([0, 1, 2, 0, 2, 3]);
  return add(geometry, material, [0, 0, 0]);
}

function addShell(builder) {
  const { materials } = builder;
  const beam = (material, from, to, size) => addBeam(builder, material, from, to, size);

  for (const side of [(point) => point, mirror]) {
    RIBS.forEach((rib, i) => {
      const [floor, sill, top, middle] = [rib.floor, rib.sill, rib.top, rib.middle].map(side);
      beam(materials.enamel, floor, top, 0.26);
      beam(materials.enamel, top, middle, 0.26);
      if (i === LAST) return;
      const next = RIBS[i + 1];
      const [nextFloor, nextSill, nextTop, nextMiddle] = [next.floor, next.sill, next.top, next.middle].map(side);
      const isWindow = i >= FIRST_WINDOW;
      const isSkylight = i >= FIRST_SKYLIGHT;
      addFace(builder, materials.quilt, [floor, nextFloor, nextSill, sill]);
      addFace(builder, isWindow ? materials.glass : materials.quilt, [sill, nextSill, nextTop, top]);
      addFace(builder, isSkylight ? materials.glass : materials.navy, [top, nextTop, nextMiddle, middle]);
      if (isWindow) beam(materials.brass, sill, nextSill, 0.09);
      beam(materials.enamel, top, nextTop, 0.2);
      // Not between the windows, because it would hide the station
      if (!isSkylight && side !== mirror) beam(materials.enamel, middle, nextMiddle, 0.24);
    });
  }

  // The nose
  const { floor, sill, top, middle } = RIBS[LAST];
  addFace(builder, materials.quilt, [floor, mirror(floor), mirror(sill), sill]);
  addFace(builder, materials.glass, [sill, mirror(sill), mirror(top), top]);
  addFace(builder, materials.glass, [top, mirror(top), middle, middle]);
  beam(materials.brass, sill, mirror(sill), 0.09);
  beam(materials.enamel, top, mirror(top), 0.2);
}

function addFloor({ add, materials }) {
  const outline = [...RIBS.map(({ floor }) => floor), ...RIBS.map(({ floor }) => mirror(floor)).reverse()];
  const flat = [-HALF_TURN, 0, 0];
  add(new THREE.ShapeGeometry(new THREE.Shape(outline.map(([x, , z]) => new THREE.Vector2(x, -z)))), materials.deck, [0, 0, 0], flat);
  // A blue carpet with a brass edge, from the door to the pilot
  const carpet = (width, from, to) => {
    add(new THREE.PlaneGeometry(width + 0.1, from - to), materials.brass, [0, 0.006, (from + to) / 2], flat);
    add(new THREE.PlaneGeometry(width, from - to), materials.navy, [0, 0.01, (from + to) / 2], flat);
  };
  carpet(1.7, 0, TABLE.z + 2);
  carpet(1.7, TABLE.z - 2, CHAIR.z - 1.2);
  add(new THREE.RingGeometry(TABLE.radius, 2.35, 64), materials.brass, [0, 0.014, TABLE.z], flat);
  add(new THREE.RingGeometry(TABLE.radius, 2.3, 64), materials.navy, [0, 0.018, TABLE.z], flat);
  add(new THREE.CircleGeometry(1.95, 64), materials.brass, [0, 0.014, -9.7], flat);
  add(new THREE.CircleGeometry(1.9, 64), materials.navy, [0, 0.018, -9.7], flat);
}

// The seat of the pilot, in front of the computer
function addChair({ add, box, pipe, materials }) {
  const { x, z } = CHAIR;
  pipe(0.36, 0.06, materials.brass, [x, 0.05, z]);
  pipe(0.08, 0.4, materials.steel, [x, 0.25, z]);
  box([0.62, 0.16, 0.6], materials.quilt, [x, 0.5, z]);
  box([0.5, 0.62, 0.14], materials.quilt, [x, 0.88, z + 0.3], [0.14, 0, 0]);
  box([0.56, 0.68, 0.07], materials.navy, [x, 0.88, z + 0.38], [0.14, 0, 0]);
  for (const side of [-1, 1]) box([0.03, 0.6, 0.03], materials.brass, [x + side * 0.16, 0.88, z + 0.425], [0.14, 0, 0]);
  for (const side of [-1, 1]) {
    box([0.1, 0.07, 0.5], materials.navy, [side * 0.37, 0.76, z]);
    box([0.05, 0.28, 0.08], materials.brass, [side * 0.37, 0.6, z + 0.12]);
    add(new THREE.SphereGeometry(0.035, 12, 10), materials.orange, [side * 0.37, 0.83, z - 0.18]);
  }
}

// Two cabinets with instruments at the sides of the entrance, and seats under the first windows
function addFurniture({ add, box, materials }, group) {
  const place = ({ x, z, turn }) => {
    const parent = new THREE.Group();
    parent.position.set(x, 0, z);
    parent.rotation.y = turn;
    group.add(parent);
    return parent;
  };
  for (const cabinet of CABINETS) {
    const parent = place(cabinet);
    box([1.9, 2.3, 0.36], materials.navy, [0, 1.15, 0], undefined, parent);
    for (const y of [0.06, 2.3]) box([1.98, 0.08, 0.42], materials.brass, [0, y, 0], undefined, parent);
    for (let i = 0; i < 6; i++) {
      const map = createGaugeTexture(i * 3 + cabinet.side + 2);
      const position = [-0.58 + (i % 3) * 0.58, 1.95 - Math.floor(i / 3) * 0.56, 0.19];
      add(new THREE.CircleGeometry(0.22, 32), new THREE.MeshBasicMaterial({ map }), position, undefined, parent);
      add(new THREE.TorusGeometry(0.23, 0.025, 8, 32), materials.brass, position, undefined, parent);
    }
    const lights = [COLORS.green, COLORS.amber, COLORS.blue, 0x274350].map((color) => new THREE.MeshBasicMaterial({ color }));
    for (let i = 0; i < 24; i++) {
      add(new THREE.BoxGeometry(0.07, 0.05, 0.03), lights[(i * 7 + 1) % 4], [-0.76 + (i % 12) * 0.138, 0.98 - Math.floor(i / 12) * 0.14, 0.19], undefined, parent);
    }
    for (let i = 0; i < 5; i++) box([1.5, 0.03, 0.03], materials.steel, [0, 0.25 + i * 0.09, 0.19], undefined, parent);
  }
  for (const seat of SEATS) {
    const parent = place(seat);
    box([2.4, 0.34, 0.5], materials.navy, [0, 0.17, 0], undefined, parent);
    box([2.4, 0.14, 0.54], materials.quilt, [0, 0.41, 0], undefined, parent);
    box([2.44, 0.03, 0.03], materials.brass, [0, 0.32, 0.26], undefined, parent);
  }
}

// Adds everything to the group. Returns "setLight", for the lines of light: from 0 (off) to 1.
export function addHull(builder, group) {
  const { materials } = builder;
  // Between the door and the corners of the room, the same soft panels
  addDoorWall({ ...builder, materials: { ...materials, hull: materials.quilt } }, 4.6, 4.5, 0.15);
  addShell(builder);
  addFloor(builder);
  addChair(builder);
  addFurniture(builder, group);

  const light = new THREE.MeshBasicMaterial();
  for (const side of [(point) => point, mirror]) {
    for (let i = 0; i < LAST; i++) {
      const lift = ([x, , z], y, part) => side([x * part, y, z * part - 7 * (1 - part)]);
      addBeam(builder, light, lift(RIBS[i].floor, 0.05, 0.965), lift(RIBS[i + 1].floor, 0.05, 0.965), 0.04);
      const under = ([x, y, z]) => side([x * 0.95, y - 0.12, z]);
      addBeam(builder, light, under(RIBS[i].top), under(RIBS[i + 1].top), 0.05);
    }
  }
  const [off, on] = [new THREE.Color(0x182530), new THREE.Color(0xffe2b4)];
  return { setLight: (value) => light.color.lerpColors(off, on, value) };
}
