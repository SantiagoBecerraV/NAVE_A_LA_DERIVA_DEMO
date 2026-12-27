import * as THREE from 'three';
import { addCable, addHandle, addScrew, createStand } from './parts.js';
import { createCanTexture, createCartonTexture, createFirstAidTexture, createPouchTexture } from './propTextures.js';

// What the crew needs to live: food, water, tools, spare parts and medicine.
const HALF_TURN = Math.PI / 2;
const RACK = { width: 1.9, height: 2.06, depth: 0.5 };
const SHELVES = [0.16, 0.66, 1.14, 1.6];

const paint = (color, options) => new THREE.MeshStandardMaterial({ color, roughness: 0.5, metalness: 0.05, ...options });

// A box without lid, with a low front to put the hand in
function addBin({ box }, material, [x, y, z], parent) {
  const [width, height, depth] = [0.27, 0.2, 0.36];
  box([width, 0.012, depth], material, [x, y + 0.006, z], undefined, parent);
  for (const side of [-1, 1]) box([0.01, height, depth], material, [x + side * (width / 2 - 0.005), y + height / 2, z], undefined, parent);
  box([width, height, 0.01], material, [x, y + height / 2, z - depth / 2], undefined, parent);
  box([width, height * 0.55, 0.012], material, [x, y + height * 0.275, z + depth / 2], undefined, parent);
  box([width + 0.012, 0.014, 0.026], material, [x, y + height * 0.55, z + depth / 2], undefined, parent);
}

// What is in each bin. "at" gives a place that looks random, but it is always the same.
const at = (i, size) => (((i * 0.618) % 1) - 0.5) * size;
const CONTENTS = [
  ['Tornillos', ({ pipe, materials }, x, y, z, parent) => {
    for (let i = 0; i < 26; i++) {
      const place = [x + at(i, 0.2), y + 0.05 + (i % 4) * 0.012, z + at(i * 3 + 1, 0.28)];
      pipe(0.007, 0.06, materials.steel, place, [HALF_TURN + at(i, 0.8), i, 0], parent);
      pipe(0.013, 0.012, materials.steel, [place[0], place[1] + 0.012, place[2]], [at(i, 1), i, 0], parent);
    }
  }],
  ['Fusibles', ({ pipe, materials }, x, y, z, parent) => {
    const glass = paint(0xd8c58a, { roughness: 0.15 });
    for (let i = 0; i < 12; i++) {
      const place = [x + ((i % 4) - 1.5) * 0.058, y + 0.05 + Math.floor(i / 4) * 0.028, z + 0.09 - Math.floor(i / 4) * 0.1];
      pipe(0.018, 0.1, glass, place, [HALF_TURN, 0, 0], parent);
      for (const side of [-1, 1]) pipe(0.02, 0.024, materials.brass, [place[0], place[1], place[2] + side * 0.05], [HALF_TURN, 0, 0], parent);
    }
  }],
  ['Filtros', ({ pipe, materials }, x, y, z, parent) => {
    for (let i = 0; i < 4; i++) {
      const place = [x + ((i % 2) - 0.5) * 0.125, y + 0.1, z + 0.08 - Math.floor(i / 2) * 0.15];
      pipe(0.055, 0.17, materials.enamel, place, undefined, parent);
      for (const side of [-1, 1]) pipe(0.059, 0.022, materials.cloth, [place[0], place[1] + side * 0.082, place[2]], undefined, parent);
      pipe(0.026, 0.004, materials.rubber, [place[0], place[1] + 0.0945, place[2]], undefined, parent);
    }
  }],
  ['Engranajes', ({ add, pipe, materials }, x, y, z, parent) => {
    for (let i = 0; i < 4; i++) {
      const gear = new THREE.Group();
      gear.position.set(x + at(i, 0.1), y + 0.08 + i * 0.026, z + 0.1 - i * 0.07);
      gear.rotation.set(-0.5, i, 0);
      parent.add(gear);
      add(new THREE.TorusGeometry(0.055, 0.014, 8, 28).rotateX(HALF_TURN), materials.brass, [0, 0, 0], undefined, gear);
      pipe(0.02, 0.03, materials.brass, [0, 0, 0], undefined, gear);
      for (let tooth = 0; tooth < 14; tooth++) {
        const angle = (tooth / 14) * Math.PI * 2;
        add(new THREE.BoxGeometry(0.018, 0.022, 0.014), materials.brass, [Math.cos(angle) * 0.071, 0, Math.sin(angle) * 0.071], [0, -angle, 0], gear);
      }
      for (const turn of [0, HALF_TURN]) add(new THREE.BoxGeometry(0.1, 0.012, 0.012), materials.brass, [0, 0, 0], [0, turn, 0], gear);
    }
  }],
  ['Cables', ({ add }, x, y, z, parent) => {
    [0xb3392a, 0x2b6a9c, 0x3a3f42].forEach((color, i) => {
      const cable = paint(color, { roughness: 0.7 });
      for (let loop = 0; loop < 4; loop++) {
        add(new THREE.TorusGeometry(0.078 + (loop % 2) * 0.012, 0.009, 7, 30), cable, [x + (i - 1) * 0.035, y + 0.125, z + 0.1 - i * 0.1 - loop * 0.014], [-0.35, 0, at(loop, 0.3)], parent);
      }
    });
  }],
  ['Válvulas', ({ add, pipe, materials }, x, y, z, parent) => {
    for (let i = 0; i < 4; i++) {
      const place = [x + ((i % 2) - 0.5) * 0.12, y + 0.07, z + 0.09 - Math.floor(i / 2) * 0.15];
      pipe(0.024, 0.11, materials.brass, place, [HALF_TURN, 0, 0.3], parent);
      pipe(0.012, 0.07, materials.steel, [place[0], place[1] + 0.045, place[2]], undefined, parent);
      add(new THREE.TorusGeometry(0.036, 0.008, 8, 24).rotateX(HALF_TURN), materials.orange, [place[0], place[1] + 0.08, place[2]], undefined, parent);
    }
  }],
];

function addToolbox(builder, [x, y, z], parent) {
  const { box, pipe, materials } = builder;
  const red = paint(0xa8261c, { metalness: 0.3, roughness: 0.4 });
  box([0.5, 0.17, 0.25], red, [x, y + 0.085, z], undefined, parent);
  box([0.505, 0.014, 0.256], materials.dark, [x, y + 0.175, z], undefined, parent);
  box([0.49, 0.075, 0.23], red, [x, y + 0.215, z], undefined, parent);
  for (const side of [-1, 1]) {
    box([0.045, 0.07, 0.012], materials.steel, [x + side * 0.15, y + 0.175, z + 0.128], undefined, parent);
    box([0.02, 0.055, 0.02], materials.steel, [x + side * 0.12, y + 0.275, z], undefined, parent);
  }
  pipe(0.014, 0.26, materials.rubber, [x, y + 0.305, z], [0, 0, HALF_TURN], parent);
}

// A strong plastic box, with ribs, a lid and two locks
function addCase({ box, label, materials }, material, text, [x, y, z], [width, height, depth], parent) {
  box([width, height, depth], material, [x, y + height / 2, z], undefined, parent);
  box([width + 0.02, 0.05, depth + 0.02], material, [x, y + height - 0.025, z], undefined, parent);
  for (let i = 0; i < 6; i++) box([0.016, height - 0.08, 0.014], material, [x + ((i - 2.5) * (width - 0.06)) / 5, y + (height - 0.05) / 2, z + depth / 2 + 0.005], undefined, parent);
  for (const side of [-1, 1]) box([0.05, 0.08, 0.02], materials.steel, [x + side * width * 0.3, y + height - 0.05, z + depth / 2 + 0.014], undefined, parent);
  label(text, [width * 0.5, 0.07], [x, y + height * 0.42, z + depth / 2 + 0.0135], undefined, undefined, parent);
}

// Shelves with everything in its place. A bar holds the things of each one, because the ship moves.
export function addSupplyRack(builder, group, place) {
  const { add, box, pipe, label, block, materials } = builder;
  const { width, height, depth } = RACK;
  const rack = createStand(group, place);
  block(place.x, place.z, depth + 0.06, width);
  for (const side of [-1, 1]) {
    for (const z of [-1, 1]) {
      const [x, postZ] = [side * (width / 2 - 0.02), (z * (depth - 0.04)) / 2];
      box([0.04, height, 0.04], materials.steel, [x, height / 2, postZ], undefined, rack);
      box([0.07, 0.012, 0.07], materials.dark, [x, 0.006, postZ], undefined, rack);
      if (z > 0) for (let i = 0; i < 22; i++) pipe(0.006, 0.004, materials.rubber, [x, 0.1 + i * 0.09, postZ + 0.0205], [HALF_TURN, 0, 0], rack);
    }
    for (const y of [0.4, 1.4]) box([0.012, 0.03, depth - 0.06], materials.steel, [side * (width / 2 - 0.02), y, 0], [0.6, 0, 0], rack);
  }
  for (const turn of [-1, 1]) box([0.025, 2.55, 0.006], materials.steel, [0, height / 2, -depth / 2 + 0.02], [0, 0, turn * 0.78], rack);
  const front = depth / 2;
  SHELVES.forEach((y, i) => {
    box([width - 0.05, 0.02, depth - 0.03], materials.shell, [0, y, 0], undefined, rack);
    box([width - 0.08, 0.05, 0.012], materials.orange, [0, y - 0.012, front], undefined, rack);
    label(['Herramientas', 'Repuestos', 'Comida', 'Agua y despensa'][i], [0.36, 0.04], [-0.68, y - 0.012, front + 0.0065], undefined, { background: '#f3ead6' }, rack);
    if (i > 1) pipe(0.007, width - 0.06, materials.steel, [0, y + 0.075, front - 0.005], [0, 0, HALF_TURN], rack);
  });

  // The heavy things go down.
  const floor = SHELVES[0] + 0.01;
  addToolbox(builder, [-0.62, floor, 0.02], rack);
  addCase(builder, materials.petrol, 'Soldadura', [0.04, floor, 0], [0.62, 0.34, 0.38], rack);
  addCase(builder, materials.cloth, 'Taladro', [0.64, floor, 0.01], [0.46, 0.28, 0.34], rack);

  CONTENTS.forEach(([name, fill], i) => {
    const x = (i - 2.5) * 0.3;
    const y = SHELVES[1] + 0.01;
    addBin(builder, [materials.orange, materials.petrol][i % 2], [x, y, 0.02], rack);
    fill(builder, x, y, 0.02, rack);
    label(name, [0.19, 0.042], [x, y + 0.056, 0.2075], undefined, undefined, rack);
  });

  // Cans, and a tray with bags of dry food
  const cans = [['TOMATE', '#a8321f'], ['MAÍZ', '#d39a1c'], ['FRIJOLES', '#6d3423'], ['SOPA', '#35704a']].map(([name, color]) => paint(0xffffff, { map: createCanTexture(name, color), roughness: 0.4, metalness: 0.2 }));
  const food = SHELVES[2] + 0.01;
  for (let i = 0; i < 20; i++) {
    const [column, row, level] = [i % 5, Math.floor(i / 5) % 2, Math.floor(i / 10)];
    const [x, y, z] = [-0.82 + column * 0.115, food + 0.06 + level * 0.122, 0.13 - row * 0.13];
    pipe(0.05, 0.118, cans[(column + level) % 4], [x, y, z], [0, Math.PI / 2 + at(i, 0.7), 0], rack);
    for (const side of [-1, 1]) add(new THREE.TorusGeometry(0.049, 0.003, 6, 24).rotateX(HALF_TURN), materials.steel, [x, y + side * 0.059, z], undefined, rack);
    pipe(0.047, 0.002, materials.steel, [x, y + 0.0585, z], undefined, rack);
  }
  const bags = [['ARROZ', '#a8501f'], ['PASTA', '#8c2a1c'], ['PURÉ', '#a67a1c'], ['HUEVOS', '#2d6d8c']].map(([name, color]) => paint(0xffffff, { map: createPouchTexture(name, color), roughness: 0.32, metalness: 0.45 }));
  const silver = paint(0xc3c8c8, { roughness: 0.32, metalness: 0.45 });
  for (let i = 0; i < 4; i++) {
    const x = -0.13 + i * 0.27;
    for (let layer = 0; layer < 3; layer++) {
      const bag = new THREE.Group();
      bag.position.set(x + at(i + layer, 0.02), food + 0.135, 0.11 - layer * 0.07);
      bag.rotation.set(-0.16, at(i * 3 + layer, 0.12), 0);
      rack.add(bag);
      add(new THREE.SphereGeometry(1, 20, 14).scale(0.108, 0.118, 0.026), silver, [0, 0, 0], undefined, bag);
      box([0.23, 0.27, 0.004], silver, [0, 0, 0], undefined, bag);
      if (layer === 0) {
        // The print follows the shape of the full bag.
        const print = new THREE.PlaneGeometry(0.228, 0.268, 14, 14);
        const { position: points } = print.attributes;
        for (let point = 0; point < points.count; point++) {
          const part = (points.getX(point) / 0.108) ** 2 + (points.getY(point) / 0.118) ** 2;
          points.setZ(point, 0.003 + 0.026 * Math.sqrt(Math.max(0, 1 - part)));
        }
        print.computeVertexNormals();
        add(print, bags[i], [0, 0, 0], undefined, bag);
      }
    }
  }

  // Water and boxes
  const top = SHELVES[3] + 0.01;
  const blue = paint(0x3d7fa6, { roughness: 0.25 });
  for (let i = 0; i < 6; i++) {
    const [x, z] = [-0.82 + (i % 3) * 0.14, 0.12 - Math.floor(i / 3) * 0.15];
    pipe(0.06, 0.2, blue, [x, top + 0.1, z], undefined, rack);
    for (const y of [0.06, 0.1, 0.14]) add(new THREE.TorusGeometry(0.06, 0.004, 6, 24).rotateX(HALF_TURN), blue, [x, top + y, z], undefined, rack);
    add(new THREE.ConeGeometry(0.06, 0.07, 24), blue, [x, top + 0.235, z], undefined, rack);
    pipe(0.02, 0.035, materials.enamel, [x, top + 0.265, z], undefined, rack);
  }
  label('AGUA', [0.3, 0.05], [-0.68, top + 0.1, 0.1825], undefined, { background: '#f4f6f2', color: '#1f4e6b' }, rack);
  [['Galletas', -0.13, 0.34, 0.25], ['Café', 0.24, 0.32, 0.22], ['Leche', 0.62, 0.38, 0.27]].forEach(([name, x, wide, tall]) => {
    const carton = paint(0xffffff, { map: createCartonTexture(name), roughness: 0.9 });
    box([wide, tall, 0.33], materials.wood, [x, top + tall / 2, 0], undefined, rack);
    add(new THREE.PlaneGeometry(wide - 0.004, tall - 0.004), carton, [x, top + tall / 2, 0.1665], undefined, rack);
    add(new THREE.PlaneGeometry(0.326, tall - 0.004), carton, [x - wide / 2 - 0.0015, top + tall / 2, 0], [0, -HALF_TURN, 0], rack);
  });
}

// The medicine of the ship, behind a glass
export function addFirstAid(builder, group, { x, y, z }) {
  const { add, box, pipe, label, panel, materials } = builder;
  const cabinet = createStand(group, { x, z });
  cabinet.position.y = y;
  const green = paint(0x0d7a4d);
  const [width, height, depth] = [0.72, 0.8, 0.2];
  const sign = paint(0xffffff, { map: createFirstAidTexture() });

  box([width, height, 0.02], materials.enamel, [0, 0, 0.01], undefined, cabinet);
  for (const side of [-1, 1]) {
    box([0.02, height, depth], materials.enamel, [side * (width / 2 - 0.01), 0, depth / 2], undefined, cabinet);
    box([width, 0.02, depth], materials.enamel, [0, side * (height / 2 - 0.01), depth / 2], undefined, cabinet);
    // The frame of the door
    box([0.05, height, 0.025], green, [side * (width / 2 - 0.025), 0, depth + 0.013], undefined, cabinet);
    box([width - 0.1, 0.05, 0.025], green, [0, side * (height / 2 - 0.025), depth + 0.013], undefined, cabinet);
    pipe(0.01, 0.08, materials.steel, [-width / 2, side * 0.25, depth + 0.014], undefined, cabinet);
  }
  panel([width - 0.1, height - 0.1], materials.glass, [0, 0, depth + 0.012], undefined, cabinet);
  box([0.03, 0.13, 0.03], materials.steel, [width / 2 - 0.025, 0, depth + 0.04], undefined, cabinet);

  for (const shelf of [-0.13, 0.12]) box([width - 0.04, 0.012, depth - 0.04], materials.shell, [0, shelf, depth / 2], undefined, cabinet);
  // Up: bottles. In the middle: bandages. Down: boxes and a bag.
  const colors = [0x8a4a1c, 0x8a4a1c, 0xe8e6dd, 0x2d6d8c, 0xe8e6dd, 0x8a4a1c, 0x3f8a5a];
  colors.forEach((color, i) => {
    const [bottleX, tall] = [-0.27 + i * 0.09, 0.11 + (i % 3) * 0.022];
    pipe(0.03, tall, paint(color, { roughness: 0.25 }), [bottleX, 0.126 + tall / 2, 0.1], undefined, cabinet);
    pipe(0.0305, tall * 0.45, materials.enamel, [bottleX, 0.126 + tall * 0.42, 0.1], undefined, cabinet);
    pipe(0.017, 0.03, i % 2 ? materials.dark : materials.enamel, [bottleX, 0.14 + tall, 0.1], undefined, cabinet);
  });
  for (let i = 0; i < 7; i++) {
    const [rollX, rollY] = [-0.27 + (i % 4) * 0.082 + (i > 3 ? 0.041 : 0), -0.084 + (i > 3 ? 0.069 : 0)];
    pipe(0.039, 0.12, materials.enamel, [rollX, rollY, 0.1], [HALF_TURN, 0, 0], cabinet);
    add(new THREE.TorusGeometry(0.022, 0.003, 6, 20), materials.shell, [rollX, rollY, 0.161], undefined, cabinet);
    pipe(0.009, 0.004, materials.rubber, [rollX, rollY, 0.161], [HALF_TURN, 0, 0], cabinet);
  }
  for (const [boxX, tall, text] of [[0.13, 0.16, 'Gasas'], [0.255, 0.12, 'Guantes']]) {
    box([0.115, tall, 0.11], materials.enamel, [boxX, -0.124 + tall / 2, 0.1], undefined, cabinet);
    box([0.116, 0.025, 0.111], green, [boxX, -0.115, 0.1], undefined, cabinet);
    label(text, [0.1, 0.03], [boxX, -0.12 + tall * 0.6, 0.156], undefined, { background: '#f4f6f2', color: '#0d7a4d' }, cabinet);
  }
  // The bag to take away
  const red = paint(0xa8261c, { roughness: 0.8 });
  box([0.42, 0.18, 0.13], red, [-0.09, -0.28, 0.1], undefined, cabinet);
  box([0.425, 0.012, 0.134], materials.dark, [-0.09, -0.225, 0.1], undefined, cabinet);
  addHandle(builder, materials.rubber, [-0.09, -0.21, 0.165], 0.13, cabinet, 0.012);
  add(new THREE.PlaneGeometry(0.09, 0.09), sign, [-0.09, -0.3, 0.1665], undefined, cabinet);
  addCable(builder, materials.rubber, [[0.17, -0.2, 0.12], [0.24, -0.24, 0.13], [0.27, -0.32, 0.12], [0.2, -0.36, 0.12]], 0.008, cabinet);

  box([0.32, 0.32, 0.012], materials.dark, [0, height / 2 + 0.22, 0.007], undefined, cabinet);
  add(new THREE.PlaneGeometry(0.3, 0.3), sign, [0, height / 2 + 0.22, 0.014], undefined, cabinet);
  label('Botiquín', [0.32, 0.055], [0, -height / 2 - 0.05, 0.004], undefined, { background: '#0d7a4d', color: '#f4f6f2' }, cabinet);
  for (const side of [-1, 1]) for (const screwY of [0.09, 0.35]) addScrew(builder, [side * 0.135, height / 2 + screwY, 0.016], cabinet, 0.006);
}
