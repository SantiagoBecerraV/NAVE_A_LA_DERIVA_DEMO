import * as THREE from 'three';
import { addWear, createRandom, drawScrew } from './surfaces.js';
import { FONT, makeTexture } from './textures.js';

// The walls of each level. All of them are materials of real ships and factories: metal with holes that takes out
// the noise, welded steel, galvanized sheets with ribs, and the triangles that make the body of a rocket light.
// Each one has two drawings: its color, and its relief (white is out and black is in).
const SIZE = 1024; // pixels
const METERS = 2; // that a drawing covers, but the triangles are bigger

// The relief becomes a "normal map": for each point, the direction where the surface looks. The light uses it.
function createNormals(relief, width, height, strength) {
  const { data } = relief.getImageData(0, 0, width, height);
  const at = (x, y) => data[(((y + height) % height) * width + ((x + width) % width)) * 4] / 255;
  // The average with its neighbors makes the edges a little round, like in real metal.
  const soft = new Float32Array(width * height);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) soft[y * width + x] = (at(x, y) * 2 + at(x - 1, y) + at(x + 1, y) + at(x, y - 1) + at(x, y + 1)) / 6;
  }
  const texture = makeTexture(width, height, (context) => {
    const image = context.createImageData(width, height);
    for (let y = 0; y < height; y++) {
      const [up, row, down] = [(y + height - 1) % height, y, (y + 1) % height].map((line) => line * width);
      for (let x = 0; x < width; x++) {
        const [left, right] = [(x + width - 1) % width, (x + 1) % width];
        const slopeX = (soft[row + left] - soft[row + right]) * strength;
        const slopeY = (soft[down + x] - soft[up + x]) * strength;
        const length = Math.hypot(slopeX, slopeY, 1);
        const i = (row + x) * 4;
        image.data[i] = (slopeX / length) * 127 + 128;
        image.data[i + 1] = (slopeY / length) * 127 + 128;
        image.data[i + 2] = (1 / length) * 127 + 128;
        image.data[i + 3] = 255;
      }
    }
    context.putImageData(image, 0, 0);
  });
  texture.colorSpace = THREE.NoColorSpace; // these are directions, not colors
  return texture;
}

// "draw" receives the color and the relief. Returns the material of the walls and a darker one for the ceiling.
function createWall({ draw, height = SIZE, meters = METERS, strength, color, ceiling, ...options }) {
  let relief = null;
  const map = makeTexture(SIZE, height, (context) => {
    relief = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
    relief.canvas.width = SIZE;
    relief.canvas.height = height;
    draw(context, relief, SIZE, height);
  });
  const normalMap = createNormals(relief, SIZE, height, strength);
  for (const texture of [map, normalMap]) texture.repeat.set(1 / meters, SIZE / height / meters);
  const hull = new THREE.MeshStandardMaterial({ color, map, normalMap, ...options });
  const dark = hull.clone();
  dark.color.set(ceiling);
  return { hull, ceiling: dark };
}

const fill = (context, color, x, y, width, height) => {
  context.fillStyle = color;
  context.fillRect(x, y, width, height);
};

// Level 1, where people sleep: painted sheets with thousands of small holes, that take out the noise
function drawQuiet(context, relief, width, height) {
  const random = createRandom(41);
  fill(context, '#2a3130', 0, 0, width, height);
  fill(relief, '#303030', 0, 0, width, height);
  const sheet = (x, y, w, h, tone, hasHoles) => {
    const [left, top, wide, tall] = [x + 3, y + 3, w - 6, h - 6];
    for (const [target, color] of [[context, tone], [relief, '#c8c8c8']]) {
      target.fillStyle = color;
      target.beginPath();
      target.roundRect(left, top, wide, tall, 14);
      target.fill();
    }
    const dust = context.createLinearGradient(0, top, 0, top + tall);
    dust.addColorStop(0, 'rgba(255, 255, 255, 0.12)');
    dust.addColorStop(1, 'rgba(66, 58, 40, 0.14)');
    fill(context, dust, left, top, wide, tall);
    if (hasHoles) {
      const step = 11;
      for (let row = 0; row * step * 0.87 < tall - 84; row++) {
        for (let column = 0; column * step < wide - 84 - (row % 2) * 5.5; column++) {
          const [holeX, holeY] = [left + 42 + column * step + (row % 2) * 5.5, top + 42 + row * step * 0.87];
          fill(context, '#3a4341', holeX, holeY, 4.4, 4.4);
          fill(relief, '#5a5a5a', holeX, holeY, 4.4, 4.4);
        }
      }
    }
    const [columns, rows] = [2, tall > 400 ? 3 : 1];
    for (let i = 0; i <= columns; i++) {
      for (let j = 0; j <= rows; j++) {
        if (i > 0 && i < columns && j > 0 && j < rows) continue;
        const [screwX, screwY] = [left + 20 + ((wide - 40) * i) / columns, top + 20 + ((tall - 40) * j) / rows];
        drawScrew(context, screwX, screwY, 6, random() * 3);
      }
    }
  };
  sheet(0, 0, 512, 664, '#d8d8cd', true);
  sheet(512, 0, 512, 664, '#d3d5ca', true);
  sheet(0, 664, 512, 360, '#dcdbd1', false);
  sheet(512, 664, 512, 360, '#c9cec5', false);
  // A door for the pipes, with its two locks, and the names of the sheets
  for (const [target, color, line] of [[context, '#59625f', 4], [relief, '#707070', 5]]) {
    target.strokeStyle = color;
    target.lineWidth = line;
    target.beginPath();
    target.roundRect(600, 724, 330, 236, 22);
    target.stroke();
  }
  for (const x of [660, 850]) {
    fill(context, '#7b8583', x, 738, 30, 14);
    fill(relief, '#ffffff', x, 738, 30, 14);
  }
  context.textBaseline = 'middle';
  context.fillStyle = '#3f4a48';
  context.font = `600 18px ${FONT}`;
  context.fillText('AGUA Y AIRE', 628, 800);
  context.fillText('DORMITORIO 1', 48, 716);
  fill(context, '#4f8f86', 48, 734, 56, 6);
  addWear(context, width, height, random, 1.1);
}

// Level 2, around the reactor: thick plates of steel. The welder left a line of drops, and the heat its colors.
function drawWelded(context, relief, width, height) {
  const random = createRandom(57);
  fill(relief, '#808080', 0, 0, width, height);
  const plates = [[0, 0, 512, '#aab0b3'], [512, 0, 512, '#a2a9ad'], [0, 512, 512, '#a5abaf'], [512, 512, 512, '#adb2b4']];
  for (const [x, y, size, tone] of plates) {
    fill(context, tone, x, y, size, size);
    // Brushed: very thin lines, all in the same direction
    for (let i = 0; i < 2400; i++) {
      const light = random() > 0.5 ? 255 : 20;
      const from = x + random() * size;
      fill(context, `rgba(${light}, ${light}, ${light}, ${random() * 0.075})`, from, y + random() * size, Math.min(60 + random() * 260, x + size - from), 1);
    }
  }
  const joints = [[0, true], [512, true], [0, false], [512, false]];
  for (const [place, isVertical] of joints) {
    // The colors that the heat leaves in steel: blue close to the drops, then purple and straw
    for (const [far, color] of [[46, 'rgba(176, 132, 62, 0.2)'], [30, 'rgba(120, 62, 92, 0.2)'], [19, 'rgba(48, 72, 128, 0.32)']]) {
      for (const middle of [place, place + SIZE]) {
        const shade = isVertical ? context.createLinearGradient(middle - far, 0, middle + far, 0) : context.createLinearGradient(0, middle - far, 0, middle + far);
        shade.addColorStop(0, 'rgba(0, 0, 0, 0)');
        shade.addColorStop(0.5, color);
        shade.addColorStop(1, 'rgba(0, 0, 0, 0)');
        if (isVertical) fill(context, shade, middle - far, 0, far * 2, height);
        else fill(context, shade, 0, middle - far, width, far * 2);
      }
    }
    for (let i = 0; i < SIZE; i += 8) {
      for (const middle of [place, place + SIZE]) {
        const [x, y] = isVertical ? [middle, i] : [i, middle];
        for (const [target, color, radius] of [[context, '#5d6468', 9], [context, '#b9c0c3', 7], [relief, '#b4b4b4', 9], [relief, '#ffffff', 6]]) {
          target.fillStyle = color;
          target.beginPath();
          target.ellipse(x, y, isVertical ? radius : 5, isVertical ? 5 : radius, 0, 0, Math.PI * 2);
          target.fill();
        }
      }
    }
  }
  // Big bolts that hold each plate, and what is written on it
  for (const [x, y] of plates) {
    for (const [boltX, boltY] of [[64, 64], [448, 64], [64, 448], [448, 448]]) {
      for (const [target, washer, head] of [[context, '#6d7579', '#c3c9cb'], [relief, '#a8a8a8', '#ffffff']]) {
        target.fillStyle = washer;
        target.beginPath();
        target.arc(x + boltX, y + boltY, 21, 0, Math.PI * 2);
        target.fill();
        target.fillStyle = head;
        target.beginPath();
        for (let i = 0; i < 6; i++) target.lineTo(x + boltX + Math.cos(i * 1.047 + boltX) * 14, y + boltY + Math.sin(i * 1.047 + boltX) * 14);
        target.fill();
      }
    }
  }
  context.fillStyle = 'rgba(28, 33, 36, 0.5)';
  context.font = `700 24px ${FONT}`;
  context.fillText('BLINDAJE 40 mm', 116, 76);
  context.font = `600 20px ${FONT}`;
  context.fillText('PLACA R-22', 630, 966);
  addWear(context, width, height, random, 1.4);
}

// Level 3, the workshop: galvanized sheets with ribs, like the walls of a factory
function drawRibbed(context, relief, width, height) {
  const random = createRandom(73);
  fill(context, '#c3c9ca', 0, 0, width, height);
  // Zinc makes crystals: pieces of slightly different grays
  for (let i = 0; i < 9000; i++) {
    const [x, y, size, turn] = [random() * width, random() * height, 5 + random() * 15, random() * 6];
    const light = random() > 0.5 ? 255 : 40;
    context.fillStyle = `rgba(${light}, ${light + 4}, ${light + 8}, ${0.02 + random() * 0.05})`;
    context.beginPath();
    for (let corner = 0; corner < 5; corner++) context.lineTo(x + Math.cos(turn + corner * 1.26) * size * (0.6 + random() * 0.4), y + Math.sin(turn + corner * 1.26) * size * (0.6 + random() * 0.4));
    context.fill();
  }
  const rib = SIZE / 8; // a quarter of a meter
  for (let i = 0; i < 8; i++) {
    const x = i * rib;
    const shape = relief.createLinearGradient(x, 0, x + rib, 0);
    for (const [part, tone] of [[0, 20], [0.3, 20], [0.42, 230], [0.88, 230], [1, 20]]) shape.addColorStop(part, `rgb(${tone}, ${tone}, ${tone})`);
    fill(relief, shape, x, 0, rib + 1, height);
    // Dirt stays in the low part.
    const dirt = context.createLinearGradient(x, 0, x + rib, 0);
    for (const [part, dark] of [[0, 0.34], [0.3, 0.34], [0.43, 0], [0.87, 0], [1, 0.34]]) dirt.addColorStop(part, `rgba(42, 46, 44, ${dark})`);
    fill(context, dirt, x, 0, rib + 1, height);
    const middle = x + rib * 0.15;
    for (const y of [150, 662]) {
      const rust = context.createLinearGradient(0, y, 0, y + 150);
      rust.addColorStop(0, 'rgba(122, 66, 28, 0.42)');
      rust.addColorStop(1, 'rgba(122, 66, 28, 0)');
      fill(context, rust, middle - 4 - random() * 3, y, 7 + random() * 5, 60 + random() * 90);
      drawScrew(context, middle, y, 9, random() * 3);
      relief.fillStyle = '#8c8c8c';
      relief.beginPath();
      relief.arc(middle, y, 10, 0, Math.PI * 2);
      relief.fill();
    }
  }
  // Where one sheet goes over the next one
  fill(context, 'rgba(24, 28, 28, 0.6)', 0, 1018, width, 5);
  fill(context, 'rgba(255, 255, 255, 0.3)', 0, 1012, width, 4);
  context.fillStyle = 'rgba(34, 50, 56, 0.8)';
  context.font = `700 26px ${FONT}`;
  context.fillText('T-3', rib * 0.5, 420);
  context.fillText('T-4', rib * 4.5, 420);
  addWear(context, width, height, random, 1.5);
}

// Level 4, the cargo bay: the body of the ship without a cover. Its triangles are cut in one piece of aluminum, and the
// green paint stops the rust. Rockets are made like this.
const ROWS = 8;
const SIDE = SIZE / 8; // of a triangle: 70 centimeters
const ROW = Math.round((SIDE * Math.sqrt(3)) / 2);
function drawTriangles(context, relief, width, height) {
  const random = createRandom(91);
  fill(context, '#a9b0a2', 0, 0, width, height);
  // The tool that cut it left thin lines at the bottom of each triangle.
  for (let y = 0; y < height; y += 3) fill(context, `rgba(255, 255, 255, ${random() * 0.07})`, 0, y, width, 1);
  fill(relief, '#1c1c1c', 0, 0, width, height);
  const lines = [];
  for (let row = 0; row <= ROWS; row++) lines.push([-SIDE, row * ROW, width + SIDE, row * ROW]);
  for (let i = -ROWS; i <= 16; i++) {
    lines.push([i * SIDE, 0, i * SIDE + (ROWS * SIDE) / 2, height], [i * SIDE, 0, i * SIDE - (ROWS * SIDE) / 2, height]);
  }
  const trace = (target, color, line) => {
    target.strokeStyle = color;
    target.lineWidth = line;
    target.beginPath();
    for (const [fromX, fromY, toX, toY] of lines) {
      target.moveTo(fromX, fromY);
      target.lineTo(toX, toY);
    }
    target.stroke();
  };
  // The shadow of each rib, the rib, and its edge without paint
  for (const [color, line] of [['rgba(24, 28, 24, 0.45)', 13], ['#b4bbae', 9], ['#d3d7d0', 4]]) trace(context, color, line);
  for (const [color, line] of [['#8c8c8c', 11], ['#ffffff', 8]]) trace(relief, color, line);
  for (let row = 0; row <= ROWS; row++) {
    for (let i = 0; i <= 8; i++) {
      const [x, y] = [(i + (row % 2) / 2) * SIDE, row * ROW];
      for (const [target, color, radius] of [[context, '#6f766c', 13], [context, '#c6cbc2', 11], [context, '#2f3530', 4], [relief, '#ffffff', 12], [relief, '#202020', 4]]) {
        target.fillStyle = color;
        target.beginPath();
        target.arc(x, y, radius, 0, Math.PI * 2);
        target.fill();
      }
    }
  }
  addWear(context, width, height, random, 1.3);
}

// The material of the walls and the ceiling of each level. The bridge has its own white panels.
export function createWalls() {
  return [
    { draw: drawQuiet, strength: 3, color: 0xa3b1aa, ceiling: 0x65736f, roughness: 0.62, metalness: 0.12 },
    { draw: drawWelded, strength: 2.6, color: 0x929ba1, ceiling: 0x596167, roughness: 0.42, metalness: 0.55 },
    { draw: drawRibbed, strength: 9, color: 0x9ba7ab, ceiling: 0x59666a, roughness: 0.5, metalness: 0.4 },
    { draw: drawTriangles, height: ROWS * ROW, meters: 5.6, strength: 4, color: 0x9fada4, ceiling: 0x5c6962, roughness: 0.5, metalness: 0.4 },
  ].map(createWall);
}
