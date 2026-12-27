import * as THREE from 'three';
import { addDoorWall } from './airlock.js';
import { CABINETS, CHAIR, FIRST_SKYLIGHT, FIRST_WINDOW, RIBS, SEATS, TABLE } from './bridgePlan.js';
import { COLORS } from './builder.js';
import { addBeam } from './shaft.js';
import { createGaugeTexture } from './surfaces.js';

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
  const normal = getNormal(corners);
  // For somebody who looks at it from the inside, the drawing goes to the right and up.
  const right = new THREE.Vector3(0, 1, 0).cross(normal);
  if (right.length() < 0.1) right.set(1, 0, 0);
  right.normalize();
  const up = normal.clone().cross(right);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(corners.flatMap((point) => point.toArray()), 3));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(corners.flatMap(() => normal.toArray()), 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(corners.flatMap((point) => [point.dot(right), point.dot(up)]), 2));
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
      addFace(builder, materials.panels, [floor, nextFloor, nextSill, sill]);
      addFace(builder, isWindow ? materials.glass : materials.panels, [sill, nextSill, nextTop, top]);
      addFace(builder, isSkylight ? materials.glass : materials.navy, [top, nextTop, nextMiddle, middle]);
      if (isWindow) beam(materials.brass, sill, nextSill, 0.09);
      beam(materials.enamel, top, nextTop, 0.2);
      // Not between the windows, because it would hide the station
      if (!isSkylight && side !== mirror) beam(materials.enamel, middle, nextMiddle, 0.24);
    });
  }

  // The nose
  const { floor, sill, top, middle } = RIBS[LAST];
  addFace(builder, materials.panels, [floor, mirror(floor), mirror(sill), sill]);
  addFace(builder, materials.glass, [sill, mirror(sill), mirror(top), top]);
  addFace(builder, materials.glass, [top, mirror(top), middle, middle]);
  beam(materials.brass, sill, mirror(sill), 0.09);
  beam(materials.enamel, top, mirror(top), 0.2);
}

function addFloor({ add, materials }) {
  const outline = [...RIBS.map(({ floor }) => floor), ...RIBS.map(({ floor }) => mirror(floor)).reverse()];
  const flat = [-HALF_TURN, 0, 0];
  add(new THREE.ShapeGeometry(new THREE.Shape(outline.map(([x, , z]) => new THREE.Vector2(x, -z)))), materials.deck, [0, 0, 0], flat);
  // A blue carpet with a metal edge, from the door to the pilot. The drawing of a shape is measured in meters.
  const lay = (shape, material, y, z = 0) => add(new THREE.ShapeGeometry(shape, 48), material, [0, y, z], flat);
  const carpet = (width, from, to) => {
    for (const [half, material, y] of [[width / 2 + 0.05, materials.brass, 0.006], [width / 2, materials.carpet, 0.01]]) {
      lay(new THREE.Shape([[-half, -from], [half, -from], [half, -to], [-half, -to]].map((point) => new THREE.Vector2(...point))), material, y);
    }
  };
  const circle = (radius, material, y, z) => lay(new THREE.Shape().absarc(0, 0, radius, 0, Math.PI * 2), material, y, z);
  carpet(1.7, 0, TABLE.z + 2);
  carpet(1.7, TABLE.z - 2, CHAIR.z - 1.2);
  circle(2.35, materials.brass, 0.014, TABLE.z);
  circle(2.3, materials.carpet, 0.018, TABLE.z);
  circle(1.95, materials.brass, 0.014, -9.7);
  circle(1.9, materials.carpet, 0.018, -9.7);
}

// The seat of the pilot: a hard shell, cushions of cloth, belts and a stick at each arm
function addChair({ add, box, pipe, cover, materials }, group) {
  const { x, z } = CHAIR;
  const chair = new THREE.Group();
  chair.position.set(x, 0, z);
  group.add(chair);
  // It moves on two rails, over a thick foot.
  for (const side of [-1, 1]) box([0.05, 0.04, 0.95], materials.steel, [side * 0.2, 0.035, 0.06], undefined, chair);
  box([0.52, 0.07, 0.5], materials.dark, [0, 0.085, 0.06], undefined, chair);
  add(new THREE.CylinderGeometry(0.17, 0.24, 0.24, 28), materials.rubber, [0, 0.23, 0.06], undefined, chair);
  for (let i = 0; i < 4; i++) add(new THREE.TorusGeometry(0.235 - i * 0.017, 0.013, 8, 32), materials.rubber, [0, 0.14 + i * 0.06, 0.06], [HALF_TURN, 0, 0], chair);
  box([0.66, 0.1, 0.62], materials.shell, [0, 0.385, 0.03], undefined, chair);
  cover([0.46, 0.13, 0.54], materials.fabric, [0, 0.475, -0.01], [0.06, 0, 0], chair, 0.055);
  for (const side of [-1, 1]) cover([0.13, 0.18, 0.56], materials.fabric, [side * 0.27, 0.49, -0.01], [0.06, 0, side * -0.3], chair, 0.055);

  // Everything of the back leans together.
  const back = new THREE.Group();
  back.position.set(0, 0.44, 0.3);
  back.rotation.x = 0.18;
  chair.add(back);
  const right = [[0.3, 0], [0.37, 0.3], [0.36, 0.55], [0.25, 0.74], [0.19, 0.84], [0.17, 0.99], [0.1, 1.05]];
  const shell = new THREE.Shape().moveTo(-0.3, 0).lineTo(0.3, 0);
  shell.splineThru([...right.slice(1), ...right.map(([x, y]) => [-x, y]).reverse()].map((point) => new THREE.Vector2(...point)));
  const hard = new THREE.ExtrudeGeometry(shell, { depth: 0.06, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 3, curveSegments: 40 });
  add(hard, materials.shell, [0, 0, 0.05], undefined, back);
  box([0.34, 0.5, 0.03], materials.dark, [0, 0.38, 0.135], undefined, back);
  for (let i = 0; i < 6; i++) box([0.26, 0.018, 0.012], materials.rubber, [0, 0.24 + i * 0.045, 0.153], undefined, back);
  for (const y of [0.17, 0.32, 0.47, 0.62]) cover([0.4, 0.145, 0.11], materials.fabric, [0, y, 0.015], undefined, back, 0.045);
  for (const side of [-1, 1]) cover([0.13, 0.58, 0.17], materials.fabric, [side * 0.26, 0.36, -0.005], [0, side * 0.4, 0], back, 0.055);
  cover([0.3, 0.19, 0.11], materials.fabric, [0, 0.89, 0.015], undefined, back, 0.045);
  const belt = new THREE.MeshStandardMaterial({ color: 0xb4511c, roughness: 0.9 });
  for (const side of [-1, 1]) {
    box([0.05, 0.6, 0.008], belt, [side * 0.1, 0.4, -0.044], [0, 0, side * 0.09], back);
    box([0.064, 0.034, 0.014], materials.steel, [side * 0.106, 0.45, -0.049], [0, 0, side * 0.09], back);
  }
  pipe(0.036, 0.024, materials.steel, [0, 0.11, -0.05], [HALF_TURN, 0, 0], back);
  for (const side of [-1, 1]) {
    box([0.06, 0.3, 0.09], materials.dark, [side * 0.39, 0.52, 0.16], undefined, chair);
    box([0.085, 0.05, 0.46], materials.dark, [side * 0.42, 0.65, -0.03], undefined, chair);
    cover([0.075, 0.03, 0.26], materials.rubber, [side * 0.42, 0.685, 0.05], undefined, chair, 0.012);
    pipe(0.024, 0.02, materials.rubber, [side * 0.42, 0.685, -0.17], undefined, chair);
    add(new THREE.CapsuleGeometry(0.017, 0.07, 6, 12), materials.rubber, [side * 0.42, 0.745, -0.175], [-0.2, 0, 0], chair);
    pipe(0.006, 0.01, belt, [side * 0.42, 0.795, -0.187], [-0.2, 0, 0], chair);
  }
}

// Two cabinets with instruments at the sides of the entrance, and seats under the first windows
function addFurniture({ add, box, pipe, cover, label, materials }, group) {
  const place = ({ x, z, turn }) => {
    const parent = new THREE.Group();
    parent.position.set(x, 0, z);
    parent.rotation.y = turn;
    group.add(parent);
    return parent;
  };
  const screw = (x, y, z, parent) => pipe(0.0095, 0.006, materials.steel, [x, y, z], [HALF_TURN, 0, 0], parent);
  for (const cabinet of CABINETS) {
    const parent = place(cabinet);
    box([1.8, 0.1, 0.3], materials.dark, [0, 0.05, 0], undefined, parent);
    box([1.92, 2.2, 0.34], materials.navy, [0, 1.19, 0], undefined, parent);
    // Four drawers of instruments between two rails
    for (const x of [-0.92, 0.92]) box([0.05, 2.12, 0.02], materials.steel, [x, 1.19, 0.175], undefined, parent);
    for (const [y, height] of [[1.86, 0.74], [1.27, 0.4], [0.85, 0.4], [0.38, 0.5]]) {
      cover([1.76, height - 0.012, 0.02], materials.shell, [0, y, 0.18], undefined, parent);
      for (const x of [-0.85, 0.85]) for (const side of [-1, 1]) screw(x, y + side * (height / 2 - 0.045), 0.192, parent);
    }
    for (let i = 0; i < 8; i++) {
      const map = createGaugeTexture(i * 3 + cabinet.side + 2);
      const position = [-0.6 + (i % 4) * 0.4, 2.04 - Math.floor(i / 4) * 0.34, 0.194];
      add(new THREE.CircleGeometry(0.125, 40), new THREE.MeshBasicMaterial({ map }), position, undefined, parent);
      add(new THREE.TorusGeometry(0.131, 0.013, 10, 40), materials.dark, position, undefined, parent);
    }
    // Fuses: the ones with a white ring are out
    const names = ['LUCES', 'AIRE', 'AGUA', 'CALOR', 'RADIO', 'PUERTAS', 'BOMBAS', 'MAPA', 'RADAR', 'PANTALLA', 'MOTOR', 'RESERVA'];
    names.forEach((name, i) => {
      const x = -0.77 + i * 0.14;
      label(name, [0.105, 0.021], [x, 1.42, 0.1925], undefined, { background: '#232a2e', color: '#dfe3dd' }, parent);
      for (const row of [0, 1, 2]) {
        const isOut = (i * 5 + row * 3) % 11 === 0;
        const y = 1.36 - row * 0.09;
        pipe(0.021, 0.008, materials.steel, [x, y, 0.194], [HALF_TURN, 0, 0], parent);
        if (isOut) pipe(0.0145, 0.02, materials.enamel, [x, y, 0.203], [HALF_TURN, 0, 0], parent);
        pipe(0.0145, 0.018, materials.rubber, [x, y, isOut ? 0.221 : 0.204], [HALF_TURN, 0, 0], parent);
      }
    });
    // A computer with its lights, and the air vent
    const lights = [COLORS.green, COLORS.amber, COLORS.blue, 0x274350].map((color) => new THREE.MeshBasicMaterial({ color }));
    for (let i = 0; i < 6; i++) {
      const x = -0.7 + i * 0.28;
      box([0.25, 0.3, 0.012], materials.dark, [x, 0.85, 0.194], undefined, parent);
      for (let line = 0; line < 6; line++) box([0.16, 0.008, 0.006], materials.steel, [x - 0.02, 0.76 + line * 0.022, 0.202], undefined, parent);
      for (let light = 0; light < 4; light++) box([0.014, 0.008, 0.006], lights[(i * 7 + light * 3) % 4], [x - 0.08 + light * 0.03, 0.95, 0.202], undefined, parent);
      pipe(0.005, 0.18, materials.steel, [x + 0.1, 0.85, 0.224], undefined, parent);
      for (const y of [0.765, 0.935]) pipe(0.0045, 0.03, materials.steel, [x + 0.1, y, 0.212], [HALF_TURN, 0, 0], parent);
    }
    box([1.5, 0.34, 0.01], materials.rubber, [0, 0.38, 0.19], undefined, parent);
    for (let i = 0; i < 11; i++) box([1.48, 0.024, 0.006], materials.steel, [0, 0.235 + i * 0.029, 0.198], [0.7, 0, 0], parent);
  }
  for (const seat of SEATS) {
    const parent = place(seat);
    box([2.36, 0.1, 0.4], materials.dark, [0, 0.05, -0.02], undefined, parent);
    box([2.4, 0.26, 0.48], materials.navy, [0, 0.23, 0], undefined, parent);
    for (const side of [-1, 0, 1]) {
      cover([0.77, 0.2, 0.02], materials.shell, [side * 0.79, 0.23, 0.245], undefined, parent);
      pipe(0.007, 0.14, materials.steel, [side * 0.79, 0.27, 0.285], [0, 0, HALF_TURN], parent);
      for (const x of [-0.06, 0.06]) pipe(0.006, 0.03, materials.steel, [side * 0.79 + x, 0.27, 0.27], [HALF_TURN, 0, 0], parent);
      cover([0.775, 0.11, 0.52], materials.fabric, [side * 0.79, 0.415, 0.01], undefined, parent, 0.045);
    }
  }
}

// Bars to hold on when there is no gravity, under the windows and beside the door
function addRails(builder) {
  const { pipe, materials } = builder;
  const up = new THREE.Vector3(0, 1, 0);
  const inward = (point) => new THREE.Vector3(...point).lerp(new THREE.Vector3(0, point[1], INSIDE.z), 0.022);
  const addRail = (from, to) => {
    const way = to.clone().sub(from);
    pipe(0.016, way.length(), materials.rail, from.clone().lerp(to, 0.5).toArray()).quaternion.setFromUnitVectors(up, way.clone().normalize());
    for (const part of [0.04, 0.5, 0.96]) {
      const foot = from.clone().lerp(to, part);
      const out = new THREE.Vector3(foot.x, 0, foot.z - INSIDE.z).normalize();
      pipe(0.011, 0.12, materials.steel, foot.addScaledVector(out, 0.06).toArray()).quaternion.setFromUnitVectors(up, out);
    }
  };
  for (const side of [(point) => point, mirror]) {
    for (let i = FIRST_WINDOW + 1; i < LAST; i++) {
      const [from, to] = [RIBS[i], RIBS[i + 1]].map(({ floor: [x, , z] }) => inward(side([x, 0.5, z])));
      addRail(from.clone().lerp(to, 0.12), from.clone().lerp(to, 0.88));
    }
    addRail(new THREE.Vector3(...side([1.5, 0.8, -0.1])), new THREE.Vector3(...side([1.5, 1.7, -0.1])));
  }
}

// Adds everything to the group. Returns "setLight", for the lines of light: from 0 (off) to 1.
export function addHull(builder, group) {
  const { materials } = builder;
  // Between the door and the corners of the room, the same panels
  addDoorWall({ ...builder, materials: { ...materials, hull: materials.panels } }, 4.6, 4.5, 0.15);
  addShell(builder);
  addFloor(builder);
  addChair(builder, group);
  addRails(builder);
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
