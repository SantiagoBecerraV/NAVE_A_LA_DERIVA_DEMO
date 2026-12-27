import { FONT, makeTexture } from './textures.js';

// Drawings of real materials for the bridge and the station: metal panels, cloth, wood and instruments.

// Always the same "random" numbers, so the ship looks the same in every game.
export function createRandom(seed) {
  return () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
}

// Many tiny spots and some long scratches: clean metal does not exist.
export function addWear(context, width, height, random, amount = 1) {
  for (let i = 0; i < 5200 * amount; i++) {
    const tone = random() > 0.45 ? 0 : 255;
    context.fillStyle = `rgba(${tone}, ${tone}, ${tone}, ${random() * 0.07})`;
    context.fillRect(random() * width, random() * height, 1 + random() * 2.4, 1 + random() * 2.4);
  }
  for (let i = 0; i < 46 * amount; i++) {
    const [x, y, angle, length] = [random() * width, random() * height, random() * 3.2, 14 + random() * 90];
    context.strokeStyle = `rgba(${random() > 0.5 ? '255, 255, 255' : '30, 34, 36'}, ${0.05 + random() * 0.13})`;
    context.lineWidth = 0.6 + random();
    context.beginPath();
    context.moveTo(x, y);
    context.lineTo(x + Math.cos(angle) * length, y + Math.sin(angle) * length);
    context.stroke();
  }
}

// The head of a screw, seen from the front
export function drawScrew(context, x, y, radius, angle) {
  const shine = context.createLinearGradient(x - radius, y - radius, x + radius, y + radius);
  shine.addColorStop(0, '#e3e6e5');
  shine.addColorStop(1, '#767d7f');
  context.fillStyle = 'rgba(20, 24, 26, 0.55)';
  context.beginPath();
  context.arc(x, y, radius * 1.32, 0, Math.PI * 2);
  context.fill();
  context.fillStyle = shine;
  context.beginPath();
  context.arc(x, y, radius, 0, Math.PI * 2);
  context.fill();
  context.strokeStyle = '#2b3134';
  context.lineWidth = radius * 0.34;
  context.beginPath();
  context.moveTo(x - Math.cos(angle) * radius * 0.7, y - Math.sin(angle) * radius * 0.7);
  context.lineTo(x + Math.cos(angle) * radius * 0.7, y + Math.sin(angle) * radius * 0.7);
  context.stroke();
}

// A sheet of painted metal: light at the top edge, shadow at the bottom one, and screws around
function drawSheet(context, [x, y, width, height], color, random) {
  const gap = 2.5;
  [x, y, width, height] = [x + gap, y + gap, width - gap * 2, height - gap * 2];
  context.fillStyle = color;
  context.fillRect(x, y, width, height);
  const dust = context.createLinearGradient(0, y, 0, y + height);
  dust.addColorStop(0, 'rgba(255, 255, 255, 0.1)');
  dust.addColorStop(0.7, 'rgba(255, 255, 255, 0)');
  dust.addColorStop(1, 'rgba(70, 60, 44, 0.16)');
  context.fillStyle = dust;
  context.fillRect(x, y, width, height);
  context.fillStyle = 'rgba(255, 255, 255, 0.6)';
  context.fillRect(x, y, width, 2);
  context.fillRect(x, y, 2, height);
  context.fillStyle = 'rgba(30, 34, 36, 0.4)';
  context.fillRect(x, y + height - 2, width, 2);
  context.fillRect(x + width - 2, y, 2, height);
  const [columns, rows] = [Math.max(1, Math.round(width / 210)), Math.max(1, Math.round(height / 210))];
  for (let i = 0; i <= columns; i++) {
    for (let j = 0; j <= rows; j++) {
      if (i > 0 && i < columns && j > 0 && j < rows) continue; // only around
      drawScrew(context, x + 17 + ((width - 34) * i) / columns, y + 17 + ((height - 34) * j) / rows, 6.5, random() * 3);
    }
  }
}

function drawVent(context, x, y, width, height) {
  context.fillStyle = '#14191b';
  context.fillRect(x, y, width, height);
  for (let i = 0; i < height; i += 17) {
    context.fillStyle = '#aeb4b3';
    context.fillRect(x + 5, y + i + 3, width - 10, 8);
    context.fillStyle = '#e4e7e5';
    context.fillRect(x + 5, y + i + 3, width - 10, 2);
  }
}

function drawPlateText(context, x, y, text, color = '#2f3a40') {
  context.font = `600 17px ${FONT}`;
  context.textBaseline = 'middle';
  context.fillStyle = color;
  context.fillText(text, x, y);
}

// The inside of a real spaceship: panels that can be removed, with vents, doors and labels. It is 2 x 2 meters.
export function createPanelsTexture() {
  return makeTexture(1280, 1280, (context, width, height) => {
    const random = createRandom(11);
    const cell = 160;
    context.fillStyle = '#22282b'; // the space between two panels
    context.fillRect(0, 0, width, height);
    const sheet = (x, y, w, h, color) => drawSheet(context, [x * cell, y * cell, w * cell, h * cell], color, random);
    // All the joints are in line. If not, it looks like a wall of bricks.
    sheet(0, 0, 3, 2.5, '#cdd0cc');
    sheet(3, 0, 2, 2.5, '#c8ccc9');
    sheet(5, 0, 3, 2.5, '#d1d3ce');
    sheet(0, 2.5, 3, 3, '#cfd2cd');
    sheet(3, 2.5, 2, 3, '#cbcfcb');
    sheet(5, 2.5, 3, 3, '#cdd0cc');
    sheet(0, 5.5, 3, 2.5, '#d0d2ce');
    sheet(3, 5.5, 2, 2.5, '#a9b1b2');
    sheet(5, 5.5, 3, 2.5, '#cccfcb');

    drawVent(context, 3.25 * cell, 6.05 * cell, 1.5 * cell, 1.3 * cell);
    drawVent(context, 5.9 * cell, 2.95 * cell, 1.7 * cell, 0.75 * cell);
    // Two small doors with their locks
    for (const [x, y, w, h] of [[0.45, 0.5, 1.7, 1.45], [5.5, 6.05, 2, 1.35]]) {
      context.strokeStyle = '#4b5558';
      context.lineWidth = 4;
      context.beginPath();
      context.roundRect(x * cell, y * cell, w * cell, h * cell, 26);
      context.stroke();
      context.strokeStyle = 'rgba(255, 255, 255, 0.55)';
      context.lineWidth = 2;
      context.beginPath();
      context.roundRect(x * cell + 4, y * cell + 4, w * cell - 8, h * cell - 8, 23);
      context.stroke();
      for (const lock of [0.28, 0.72]) {
        context.fillStyle = '#5f696b';
        context.fillRect((x + w) * cell - 34, (y + h * lock) * cell - 17, 18, 34);
        context.fillStyle = '#e8eae7';
        context.fillRect((x + w) * cell - 29, (y + h * lock) * cell - 13, 8, 26);
      }
    }
    drawPlateText(context, 0.62 * cell, 0.78 * cell, 'ACCESO 04');
    drawPlateText(context, 0.62 * cell, 0.94 * cell, 'CABLES 28 V');
    drawPlateText(context, 5.68 * cell, 6.32 * cell, 'FILTRO DE AIRE');
    drawPlateText(context, 5.68 * cell, 6.48 * cell, 'CAMBIAR CADA 90 DÍAS');
    drawPlateText(context, 5.95 * cell, 3.95 * cell, 'SALIDA DE AIRE');
    drawPlateText(context, 0.35 * cell, 5.1 * cell, 'PANEL B-12');
    drawPlateText(context, 0.35 * cell, 7.55 * cell, 'PANEL B-07');
    context.fillStyle = '#d9601f';
    context.fillRect(0.35 * cell, 4.88 * cell, 44, 6);
    addWear(context, width, height, random, 1.6);
  });
}

// Threads that go over and under each other. The color comes from the material.
export function createClothTexture() {
  return makeTexture(256, 256, (context) => {
    const random = createRandom(5);
    for (let y = 0; y < 64; y++) {
      for (let x = 0; x < 64; x++) {
        const tone = ((x + y) % 2 ? 176 : 224) + random() * 30;
        context.fillStyle = `rgb(${tone}, ${tone}, ${tone})`;
        context.fillRect(x * 4, y * 4, 4, 4);
        context.fillStyle = 'rgba(0, 0, 0, 0.26)';
        if ((x + y) % 2) context.fillRect(x * 4, y * 4 + 3, 4, 1);
        else context.fillRect(x * 4 + 3, y * 4, 1, 4);
      }
    }
  });
}

// Soft random hills, from 0 to 1
function createNoise(seed) {
  const random = createRandom(seed);
  const values = Float32Array.from({ length: 4096 }, random);
  const at = (x, y) => values[(((x * 73) ^ (y * 179)) & 4095) >>> 0];
  return (x, y) => {
    const [cellX, cellY] = [Math.floor(x), Math.floor(y)];
    const [partX, partY] = [x - cellX, y - cellY];
    const [softX, softY] = [partX * partX * (3 - 2 * partX), partY * partY * (3 - 2 * partY)];
    const top = at(cellX, cellY) + (at(cellX + 1, cellY) - at(cellX, cellY)) * softX;
    const bottom = at(cellX, cellY + 1) + (at(cellX + 1, cellY + 1) - at(cellX, cellY + 1)) * softX;
    return top + (bottom - top) * softY;
  };
}

// Boards of oak, 4 x 2 meters. The lines are the rings of the tree: each board is a cut of a trunk, so its rings
// are long and curved. That is what makes it look real.
const BOARDS = 11;
export function createWoodTexture() {
  return makeTexture(1024, 1024, (context, width, height) => {
    const random = createRandom(23);
    const noise = createNoise(7);
    const image = context.createImageData(width, height);
    const [light, dark] = [[178, 138, 95], [96, 63, 37]];
    const wide = 2 / BOARDS; // meters
    for (let row = 0; row < BOARDS; row++) {
      const joint = random() * 2;
      const boards = [0, 1].map(() => ({
        middle: (random() * 1.6 - 0.3) * wide, // of the trunk, from the side of the board
        depth: 0.012 + random() * 0.05,
        slope: (random() - 0.5) * 0.05,
        ring: 0.007 + random() * 0.006,
        tone: random() * 0.26 - 0.1,
        seed: random() * 900,
      }));
      const from = Math.round((row * height) / BOARDS);
      const to = Math.round(((row + 1) * height) / BOARDS);
      for (let y = from; y < to; y++) {
        const across = ((y - from) / (to - from)) * wide;
        const side = Math.min(y - from, to - 1 - y);
        for (let x = 0; x < width; x++) {
          const long = ((x / width) * 4 - joint + 4) % 4;
          const { middle, depth, slope, ring, tone, seed } = boards[long < 2 ? 0 : 1];
          const place = long % 2;
          const wave = (noise(place * 2.2 + seed, across * 14) - 0.5) * 0.03;
          const distance = Math.hypot(across - middle + wave, depth + slope * place + (noise(place * 1.3, seed) - 0.5) * 0.03);
          const part = (distance / ring) % 1;
          let shade = part ** 2.6 * 0.5 + tone;
          shade += (noise(place * 16 + seed, across * 1100) - 0.5) * 0.34; // fibers
          if (noise(place * 34 + seed, across * 1500) > 0.83) shade += 0.17; // pores
          const end = Math.min(place, 2 - place) * (width / 4);
          if (side < 1 || end < 0.9) shade += 0.95; // the joint between two boards
          else if (side < 2) shade += 0.2;
          shade = Math.max(0, Math.min(1.25, shade));
          const i = (y * width + x) * 4;
          for (let channel = 0; channel < 3; channel++) image.data[i + channel] = light[channel] + (dark[channel] - light[channel]) * shade;
          image.data[i + 3] = 255;
        }
      }
    }
    context.putImageData(image, 0, 0);
  });
}

// A round instrument with its scale, like the ones of an airplane
const UNITS = ['BAR', '°C', 'V', 'A', 'kPa', 'RPM', '%'];
export function createGaugeTexture(number) {
  return makeTexture(256, 256, (context) => {
    const face = context.createRadialGradient(128, 110, 10, 128, 128, 128);
    face.addColorStop(0, '#1c2226');
    face.addColorStop(1, '#090c0e');
    context.fillStyle = face;
    context.fillRect(0, 0, 256, 256);
    const [start, turn] = [Math.PI * 0.78, Math.PI * 1.44];
    const arc = (color, from, to) => {
      context.strokeStyle = color;
      context.lineWidth = 7;
      context.beginPath();
      context.arc(128, 128, 99, start + turn * from, start + turn * to);
      context.stroke();
    };
    arc('#4fae63', 0.15, 0.68);
    arc('#e0a33a', 0.68, 0.85);
    arc('#cf4330', 0.85, 1);
    context.fillStyle = context.strokeStyle = '#eceee8';
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    context.font = `600 21px ${FONT}`;
    for (let i = 0; i <= 40; i++) {
      const angle = start + (turn * i) / 40;
      const [x, y] = [Math.cos(angle), Math.sin(angle)];
      const isBig = i % 5 === 0;
      context.lineWidth = isBig ? 3.4 : 1.6;
      context.beginPath();
      context.moveTo(128 + x * 94, 128 + y * 94);
      context.lineTo(128 + x * (isBig ? 78 : 85), 128 + y * (isBig ? 78 : 85));
      context.stroke();
      if (i % 10 === 0) context.fillText(String(i * 2.5), 128 + x * 60, 128 + y * 60);
    }
    context.font = `600 18px ${FONT}`;
    context.fillText(UNITS[number % UNITS.length], 128, 176);
    context.translate(128, 128);
    context.rotate(start + turn * (0.25 + ((number * 37) % 45) / 100));
    context.fillStyle = '#f4f1e6';
    context.beginPath();
    context.moveTo(-22, -5);
    context.lineTo(88, -1);
    context.lineTo(88, 1);
    context.lineTo(-22, 5);
    context.fill();
    context.fillStyle = '#3a4246';
    context.beginPath();
    context.arc(0, 0, 13, 0, Math.PI * 2);
    context.fill();
  });
}

// The ball that says where the ship looks: light over the horizon and dark under it, with a line every 15 degrees
export function createBallTexture() {
  return makeTexture(1024, 512, (context, width, height) => {
    context.fillStyle = '#b9c6cc';
    context.fillRect(0, 0, width, height / 2);
    context.fillStyle = '#20262a';
    context.fillRect(0, height / 2, width, height / 2);
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    context.font = `700 26px ${FONT}`;
    for (let i = 0; i < 24; i++) {
      const x = (i * width) / 24;
      for (const [color, y] of [['#20262a', 0], ['#dfe5e6', height / 2]]) {
        context.fillStyle = color;
        context.fillRect(x - 1.5, y, 3, height / 2);
      }
    }
    for (let i = 1; i < 12; i++) {
      const y = (i * height) / 12;
      context.fillStyle = i === 6 ? '#d9601f' : i < 6 ? '#20262a' : '#dfe5e6';
      context.fillRect(0, y - (i === 6 ? 4 : 1.5), width, i === 6 ? 8 : 3);
      if (i === 6 || i % 2) continue;
      for (let j = 0; j < 8; j++) {
        const x = ((j + 0.25) * width) / 8;
        context.fillStyle = i < 6 ? '#b9c6cc' : '#20262a';
        context.fillRect(x - 22, y - 16, 44, 32);
        context.fillStyle = i < 6 ? '#20262a' : '#dfe5e6';
        context.fillText(String(Math.abs(90 - i * 15)), x, y + 1);
      }
    }
  });
}

// The top of a battery, with what a technician needs to know
export function createBatteryTexture(number) {
  return makeTexture(256, 448, (context, width, height) => {
    context.fillStyle = '#d6d8d3';
    context.fillRect(0, 0, width, height);
    context.fillStyle = '#e0a020';
    context.fillRect(0, 0, width, 74);
    context.fillStyle = '#1d2326';
    context.font = `700 46px ${FONT}`;
    context.textBaseline = 'middle';
    context.fillText(`BATERÍA ${number}`, 18, 40, width - 36);
    context.font = `600 24px ${FONT}`;
    ['28 V   45 Ah', 'Litio, 3 celdas', 'Máx. 55 °C'].forEach((text, i) => context.fillText(text, 18, 108 + i * 32));
    for (let x = 18, i = 0; x < 150; i++) { // bar code
      const line = 2 + ((i * 7) % 5);
      context.fillRect(x, 214, line, 44);
      x += line + 3 + (i % 3);
    }
    context.fillStyle = '#e0a020'; // the sign of danger
    context.beginPath();
    context.moveTo(205, 208);
    context.lineTo(236, 260);
    context.lineTo(174, 260);
    context.fill();
    context.strokeStyle = '#1d2326';
    context.lineWidth = 5;
    context.stroke();
    context.beginPath();
    context.moveTo(208, 222);
    context.lineTo(199, 239);
    context.lineTo(211, 239);
    context.lineTo(203, 254);
    context.stroke();
    addWear(context, width, height, createRandom(number + 3), 0.3);
  });
}

// How strong the engines push, from 0 to 100. It goes around the levers.
export function createPushTexture() {
  return makeTexture(256, 512, (context, width, height) => {
    context.fillStyle = '#23292d';
    context.fillRect(0, 0, width, height);
    context.fillStyle = '#ecefe9';
    context.textBaseline = 'middle';
    context.textAlign = 'center';
    context.font = `700 30px ${FONT}`;
    for (let i = 0; i <= 20; i++) {
      const y = 36 + (i * (height - 72)) / 20;
      const isBig = i % 5 === 0;
      context.fillRect(0, y - (isBig ? 3 : 1.5), isBig ? 62 : 34, isBig ? 6 : 3);
      context.fillRect(width - (isBig ? 62 : 34), y - (isBig ? 3 : 1.5), isBig ? 62 : 34, isBig ? 6 : 3);
      if (isBig) context.fillText(String(100 - i * 5), width / 2, y + 2);
    }
    context.fillStyle = '#cf4330';
    context.fillRect(0, 0, width, 14);
    addWear(context, width, height, createRandom(9), 0.4);
  });
}
