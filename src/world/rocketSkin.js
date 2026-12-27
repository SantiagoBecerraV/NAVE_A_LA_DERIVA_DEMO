import { addWear, createRandom } from './surfaces.js';
import { FONT, makeTexture } from './textures.js';

// The paint of the ship, seen from outside. A real rocket is not one color: there is white paint, metal without paint,
// black tiles for the heat, joints, letters, and the smoke of its own engines.
// Up in the drawing is the nose. From left to right it goes around the body: 0 is its top and 0.5 is its belly.

// A soft spot of dirt
function addSmudge(context, x, y, width, height, color, alpha) {
  const spot = context.createRadialGradient(0, 0, 0, 0, 0, 1);
  spot.addColorStop(0, `rgba(${color}, ${alpha})`);
  spot.addColorStop(1, `rgba(${color}, 0)`);
  context.save();
  context.translate(x, y);
  context.scale(width, height);
  context.fillStyle = spot;
  context.fillRect(-1, -1, 2, 2);
  context.restore();
}

// Black tiles, one by one. "isInside" says if there is a tile in a place, from 0 to 1.
function drawTiles(context, width, height, size, isInside, random) {
  for (let row = 0; row * size < height; row++) {
    for (let x = (row % 2) * size * 0.5 - size; x < width; x += size) {
      if (!isInside((x + size / 2) / width, (row + 0.5) * size / height)) continue;
      const tone = 24 + random() * 17 + (random() > 0.965 ? 30 : 0); // some tiles are new
      context.fillStyle = '#0b0c0d';
      context.fillRect(x, row * size, size + 1, size + 1);
      context.fillStyle = `rgb(${tone}, ${tone + 1}, ${tone + 3})`;
      context.fillRect(x + 1, row * size + 1, size - 1.5, size - 1.5);
    }
  }
}

function drawSmoke(context, width, from, to, strength) {
  const smoke = context.createLinearGradient(0, from, 0, to);
  smoke.addColorStop(0, 'rgba(38, 31, 26, 0)');
  smoke.addColorStop(1, `rgba(38, 31, 26, ${strength})`);
  context.fillStyle = smoke;
  context.fillRect(0, from, width, to - from);
}

// A line around the body where two pieces are welded: a dark line, a light one and the color of the heat
function drawJoint(context, width, y) {
  context.fillStyle = 'rgba(96, 84, 70, 0.1)';
  context.fillRect(0, y - 9, width, 18);
  context.fillStyle = 'rgba(28, 32, 36, 0.72)';
  context.fillRect(0, y, width, 2.5);
  context.fillStyle = 'rgba(255, 255, 255, 0.55)';
  context.fillRect(0, y + 2.5, width, 1.5);
}

// Metal with many small folds, that makes it stronger
function drawFolds(context, width, y, height, color) {
  context.fillStyle = color;
  context.fillRect(0, y, width, height);
  for (let x = 0; x < width; x += 12) {
    context.fillStyle = 'rgba(20, 24, 28, 0.42)';
    context.fillRect(x, y + 6, 4, height - 12);
    context.fillStyle = 'rgba(255, 255, 255, 0.38)';
    context.fillRect(x + 5, y + 6, 2.5, height - 12);
  }
  drawJoint(context, width, y);
  drawJoint(context, width, y + height);
}

// "from" and "to" are the ends of the body along the ship: the drawing uses the same units as the model.
export function createRocketTexture(from, to) {
  return makeTexture(1536, 2880, (context, width, height) => {
    const random = createRandom(41);
    const scale = height / (to - from);
    const toY = (place) => (to - place) * scale;
    context.fillStyle = '#e4e5e1';
    context.fillRect(0, 0, width, height);

    // The sheets of metal under the paint: each one has a slightly different white.
    const rows = [4.5, 3.95, 3.4, 2.6, 1.9, 1.0, 0.35, -0.35, -1.1, -1.8, -2.5, -3.2, -3.9];
    rows.slice(1).forEach((place, i) => {
      const count = i < 3 ? 8 : 12;
      for (let j = 0; j < count; j++) {
        const x = ((j + (i % 2) * 0.5) * width) / count;
        context.fillStyle = `rgba(${random() > 0.5 ? '255, 255, 255' : '92, 98, 104'}, ${random() * 0.13})`;
        context.fillRect(x, toY(rows[i]), width / count, toY(place) - toY(rows[i]));
        context.fillStyle = 'rgba(28, 32, 36, 0.5)';
        context.fillRect(x, toY(rows[i]), 1.6, toY(place) - toY(rows[i]));
      }
    });
    rows.forEach((place) => drawJoint(context, width, toY(place)));
    drawFolds(context, width, toY(-0.35), 0.75 * scale, '#aab0b3');
    drawFolds(context, width, toY(-3.9), toY(from) - toY(-3.9), '#7f868b');
    // Lines of tiny screws beside the joints
    context.fillStyle = 'rgba(40, 46, 50, 0.45)';
    for (const place of rows) for (let x = 4; x < width; x += 13) context.fillRect(x, toY(place) - 9, 2.4, 2.4);

    // Small doors, with the letters for the people who work on it
    context.textBaseline = 'middle';
    for (const [x, place, w, h, text] of [[0.05, 1.55, 0.36, 0.5, 'ENTRADA'], [0.2, 0.75, 0.24, 0.22, 'AIRE'], [0.8, 0.75, 0.24, 0.22, 'AGUA'], [0.1, -1.5, 0.22, 0.22, 'VÁLVULA'], [0.93, -2.9, 0.26, 0.2, 'BOMBA'], [0.9, 2.3, 0.2, 0.2, 'RADIO']]) {
      const [left, top] = [x * width - (w * scale) / 2, toY(place) - (h * scale) / 2];
      context.strokeStyle = 'rgba(30, 35, 39, 0.8)';
      context.lineWidth = 2.5;
      context.beginPath();
      context.roundRect(left, top, w * scale, h * scale, 12);
      context.stroke();
      context.textAlign = 'center';
      context.font = `600 13px ${FONT}`;
      context.fillStyle = '#b8431a';
      context.fillText(text, x * width, top + h * scale + 13);
    }

    // Two thin lines of color and the name, that can be read from both sides
    context.fillStyle = '#c4501f';
    context.fillRect(0, toY(1.0) + 14, width, 12);
    context.fillStyle = '#22364f';
    context.fillRect(0, toY(1.0) + 31, width, 34);
    context.font = `700 104px ${FONT}`;
    context.textAlign = 'center';
    for (const [x, turn] of [[0.135, -1], [0.865, 1]]) {
      context.save();
      context.translate(x * width, toY(-2.35));
      context.rotate((turn * Math.PI) / 2);
      context.fillText('DERIVA 07', 0, 0);
      context.restore();
    }

    // Black tiles on the belly and around the nose. Their edge is irregular, like the real one.
    const getHalf = (y) => {
      const place = to - y * (to - from);
      return place > 4.3 ? 1 : 0.17 + Math.max(0, place - 2.2) * 0.022;
    };
    drawTiles(context, width, height, 15, (x, y) => Math.abs(x - 0.5) < getHalf(y), random);

    // Smoke and dust. The air moves them to the back.
    drawSmoke(context, width, toY(-2.2), height, 0.55);
    for (let i = 0; i < 190; i++) {
      const [x, y] = [random() * width, random() * height];
      const length = 40 + random() * 260;
      const line = context.createLinearGradient(0, y, 0, y + length);
      line.addColorStop(0, `rgba(66, 56, 46, ${0.05 + random() * 0.14})`);
      line.addColorStop(1, 'rgba(66, 56, 46, 0)');
      context.fillStyle = line;
      context.fillRect(x, y, 1.5 + random() * 7, length);
    }
    for (let i = 0; i < 60; i++) addSmudge(context, random() * width, random() * height, 40 + random() * 150, 30 + random() * 190, random() > 0.35 ? '80, 74, 66' : '255, 255, 255', 0.05 + random() * 0.09);
    addWear(context, width, height, random, 3);
  });
}

// The two rockets at the sides: joints, one dark band and a lot of smoke
export function createBoosterTexture() {
  return makeTexture(512, 2048, (context, width, height) => {
    const random = createRandom(53);
    context.fillStyle = '#dcded9';
    context.fillRect(0, 0, width, height);
    drawTiles(context, width, 250, 14, () => true, random);
    for (const y of [250, 560, 900, 1240, 1580, 1800]) drawJoint(context, width, y);
    drawFolds(context, width, 1800, 248, '#82898d');
    context.fillStyle = '#c4501f';
    context.fillRect(0, 262, width, 12);
    context.fillStyle = 'rgba(28, 32, 36, 0.5)';
    for (const x of [0, 256]) context.fillRect(x, 250, 1.6, 1550);
    drawSmoke(context, width, 900, height, 0.62);
    for (let i = 0; i < 40; i++) addSmudge(context, random() * width, random() * height, 20 + random() * 60, 60 + random() * 240, '80, 74, 66', 0.06 + random() * 0.1);
    addWear(context, width, height, random, 1.4);
  });
}

// The engines get so hot that the metal changes its color.
export function createNozzleTexture() {
  return makeTexture(64, 256, (context, width, height) => {
    const heat = context.createLinearGradient(0, 0, 0, height);
    [[0, '#8b9195'], [0.25, '#a08f78'], [0.45, '#7d6a78'], [0.62, '#56647c'], [0.8, '#4a4d50'], [1, '#26282a']].forEach(([place, color]) => heat.addColorStop(place, color));
    context.fillStyle = heat;
    context.fillRect(0, 0, width, height);
    for (let y = 4; y < height; y += 16) {
      context.fillStyle = 'rgba(10, 12, 14, 0.55)';
      context.fillRect(0, y, width, 3);
      context.fillStyle = 'rgba(255, 255, 255, 0.25)';
      context.fillRect(0, y + 3, width, 2);
    }
  });
}

// What is visible through the big windows of the bridge: the warm light of the lamps, near the floor
export function createPaneTexture() {
  return makeTexture(64, 64, (context, width, height) => {
    const light = context.createLinearGradient(0, 0, 0, height);
    light.addColorStop(0, '#04070a');
    light.addColorStop(0.55, '#1a150e');
    light.addColorStop(1, '#6b4a22');
    context.fillStyle = light;
    context.fillRect(0, 0, width, height);
  });
}

// Sheets of metal of many sizes, for the station and the shuttle
export function createPlatesTexture() {
  return makeTexture(1024, 1024, (context, width, height) => {
    const random = createRandom(67);
    for (let row = 0; row < 8; row++) {
      const y = row * 128;
      for (let x = 0; x < width; ) {
        const length = 128 * (1 + ((row * 5 + x / 128) % 3));
        const tone = 208 + random() * 24;
        context.fillStyle = `rgb(${tone}, ${tone + 1}, ${tone - 2})`;
        context.fillRect(x, y, length, 128);
        context.fillStyle = 'rgba(28, 32, 36, 0.7)';
        context.fillRect(x, y, 2.5, 128);
        context.fillStyle = 'rgba(28, 32, 36, 0.4)';
        for (let i = 12; i < length - 6; i += 14) for (const side of [9, 117]) context.fillRect(x + i, y + side, 2.5, 2.5);
        if (random() > 0.62) {
          context.strokeStyle = 'rgba(28, 32, 36, 0.5)';
          context.lineWidth = 2;
          context.strokeRect(x + 26, y + 32, length * 0.42, 62);
        }
        x += length;
      }
      drawJoint(context, width, y);
    }
    for (let i = 0; i < 46; i++) addSmudge(context, random() * width, random() * height, 30 + random() * 130, 20 + random() * 90, random() > 0.35 ? '80, 74, 66' : '255, 255, 255', 0.06 + random() * 0.1);
    addWear(context, width, height, random, 1.4);
  });
}
