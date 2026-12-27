// Every image of the ship is drawn here with code, so there are no files to download.
import * as THREE from 'three';

const FONT = 'Bahnschrift, "DIN Alternate", "Roboto Condensed", sans-serif';

function makeTexture(width, height, draw) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  draw(canvas.getContext('2d'), width, height);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.anisotropy = 8;
  return texture;
}

// Small random spots make a flat color look like used metal.
function addDirt(context, width, height, amount) {
  for (let i = 0; i < amount; i++) {
    const light = Math.random() > 0.5 ? 255 : 0;
    context.fillStyle = `rgba(${light}, ${light}, ${light}, ${Math.random() * 0.06})`;
    context.fillRect(Math.random() * width, Math.random() * height, 1 + Math.random() * 14, 1 + Math.random() * 3);
  }
}

// A metal plate: dark joint, light edge and a rivet in each corner.
function drawPlate(context, x, y, width, height, color) {
  context.fillStyle = color;
  context.fillRect(x, y, width, height);
  context.strokeStyle = '#4a5557';
  context.lineWidth = 5;
  context.strokeRect(x, y, width, height);
  context.strokeStyle = 'rgba(255, 255, 255, 0.45)';
  context.lineWidth = 2;
  context.strokeRect(x + 5, y + 5, width - 10, height - 10);
  for (const [rivetX, rivetY] of [[18, 18], [width - 18, 18], [18, height - 18], [width - 18, height - 18]]) {
    context.fillStyle = '#5d696b';
    context.beginPath();
    context.arc(x + rivetX, y + rivetY, 5, 0, Math.PI * 2);
    context.fill();
  }
}

export function createHullTexture() {
  return makeTexture(1024, 1024, (context, width, height) => {
    drawPlate(context, 0, 0, 1024, 260, '#b4bebe');
    drawPlate(context, 0, 260, 640, 480, '#d3dada');
    drawPlate(context, 640, 260, 384, 480, '#c6cfcf');
    drawPlate(context, 0, 740, 384, 284, '#c0c9c9');
    drawPlate(context, 384, 740, 640, 284, '#ccd4d4');
    context.fillStyle = '#55615f'; // ventilation slots
    for (let i = 0; i < 7; i++) context.fillRect(720, 800 + i * 24, 230, 10);
    addDirt(context, width, height, 2600);
  });
}

export function createFloorTexture() {
  return makeTexture(512, 512, (context, width, height) => {
    drawPlate(context, 0, 0, width, height, '#aab4b4');
    context.strokeStyle = 'rgba(60, 72, 74, 0.55)';
    context.lineWidth = 5;
    // Raised marks, so boots do not slip.
    for (let y = 48; y < height - 24; y += 32) {
      for (let x = 48; x < width - 24; x += 32) {
        const side = ((x + y) / 32) % 2 ? 7 : -7;
        context.beginPath();
        context.moveTo(x - 7, y - side);
        context.lineTo(x + 7, y + side);
        context.stroke();
      }
    }
    addDirt(context, width, height, 1400);
  });
}

export function createHazardTexture() {
  return makeTexture(128, 128, (context, width, height) => {
    context.fillStyle = '#f2762e';
    context.fillRect(0, 0, width, height);
    context.fillStyle = '#1b2325';
    for (const x of [-64, 64]) {
      context.beginPath();
      context.moveTo(x, height);
      context.lineTo(x + 64, height);
      context.lineTo(x + 192, 0);
      context.lineTo(x + 128, 0);
      context.fill();
    }
  });
}

export function createLabelTexture(text, { background, color, ratio }) {
  return makeTexture(Math.round(160 * ratio), 160, (context, width, height) => {
    context.fillStyle = background;
    context.fillRect(0, 0, width, height);
    context.fillStyle = color;
    context.font = `700 112px ${FONT}`;
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    context.fillText(text, width / 2, height / 2 + 6, width - 48);
  });
}

// A person who runs, inside a red circle with a line across it
export function createNoRunningTexture() {
  return makeTexture(1024, 320, (context, width, height) => {
    const drawLines = (color, lineWidth, ...lines) => {
      context.strokeStyle = color;
      context.lineWidth = lineWidth;
      context.beginPath();
      for (const [first, ...rest] of lines) {
        context.moveTo(...first);
        for (const point of rest) context.lineTo(...point);
      }
      context.stroke();
    };
    context.fillStyle = '#f4c542';
    context.fillRect(0, 0, width, height);
    context.fillStyle = '#fff8ea';
    context.beginPath();
    context.arc(166, 160, 122, 0, Math.PI * 2);
    context.fill();

    context.lineCap = 'round';
    context.lineJoin = 'round';
    context.fillStyle = '#17272b';
    context.beginPath();
    context.arc(196, 88, 19, 0, Math.PI * 2);
    context.fill();
    drawLines('#17272b', 27, [[178, 124], [160, 176]]); // body
    drawLines('#17272b', 16, [[178, 122], [214, 146], [238, 128]], [[176, 120], [134, 122], [116, 152]]); // arms
    drawLines('#17272b', 19, [[162, 178], [200, 196], [190, 242]], [[158, 178], [138, 216], [96, 218]]); // legs

    context.strokeStyle = '#c8321f';
    context.lineWidth = 24;
    context.beginPath();
    context.arc(166, 160, 122, 0, Math.PI * 2);
    context.stroke();
    drawLines('#c8321f', 20, [[84, 78], [248, 242]]);

    context.fillStyle = '#17272b';
    context.textBaseline = 'middle';
    context.font = `700 132px ${FONT}`;
    context.fillText('No correr', 336, 118, 650);
    context.font = `700 84px ${FONT}`;
    context.fillText('en este pasillo', 340, 232, 650);
  });
}

// The way out of the ship. Each sector is one level of the game.
export function createMapTexture() {
  return makeTexture(1024, 768, (context, width, height) => {
    context.fillStyle = '#e9e4d2';
    context.fillRect(0, 0, width, height);
    context.fillStyle = '#17393f';
    context.fillRect(0, 0, width, 130);
    context.fillStyle = '#e9e4d2';
    context.textBaseline = 'middle';
    context.font = `700 74px ${FONT}`;
    context.fillText('Mapa de la nave', 44, 70);
    // Outline of the ship, with the bridge at the front
    context.fillStyle = '#c4cbbd';
    context.beginPath();
    context.moveTo(60, 270);
    context.lineTo(770, 235);
    context.lineTo(975, 385);
    context.lineTo(770, 535);
    context.lineTo(60, 500);
    context.fill();
    const sectors = ['Despertar', 'Reactor', 'Taller', 'Carga', 'Puente'];
    context.textAlign = 'center';
    sectors.forEach((name, i) => {
      const x = 90 + i * 168;
      context.fillStyle = i === 0 ? '#f2762e' : '#2b5560';
      context.fillRect(x, 310, 146, 150);
      context.fillStyle = i === 0 ? '#14201f' : '#e9e4d2';
      context.font = `700 64px ${FONT}`;
      context.fillText(i + 1, x + 73, 365);
      context.font = `700 32px ${FONT}`;
      context.fillText(name, x + 73, 428);
    });
    context.fillStyle = '#c4500f';
    context.beginPath();
    context.moveTo(163, 480);
    context.lineTo(135, 535);
    context.lineTo(191, 535);
    context.fill();
    context.textAlign = 'left';
    context.font = `700 60px ${FONT}`;
    context.fillText('Estás aquí', 90, 580);
    context.fillStyle = '#17393f';
    context.font = `700 52px ${FONT}`;
    context.fillText('Cápsulas de escape: en el puente', 90, 680);
  });
}

export function createEmergencyTexture() {
  return makeTexture(1024, 768, (context, width, height) => {
    context.fillStyle = '#f4c542';
    context.fillRect(0, 0, width, height);
    context.fillStyle = '#14201f';
    context.fillRect(0, 0, width, 130);
    context.textBaseline = 'middle';
    context.fillStyle = '#f4c542';
    context.font = `700 74px ${FONT}`;
    context.fillText('En una emergencia', 44, 70);
    ['Enciende las luces', 'Revisa la alarma de presión', 'Abre la salida', 'Vigila tu oxígeno'].forEach((step, i) => {
      const y = 220 + i * 142;
      context.fillStyle = '#14201f';
      context.beginPath();
      context.arc(100, y, 50, 0, Math.PI * 2);
      context.fill();
      context.font = `700 66px ${FONT}`;
      context.fillText(step, 184, y + 4, 800);
      context.fillStyle = '#f4c542';
      context.font = `700 62px ${FONT}`;
      context.textAlign = 'center';
      context.fillText(i + 1, 100, y + 5);
      context.textAlign = 'left';
    });
  });
}

export function createKeyboardTexture() {
  return makeTexture(512, 192, (context, width, height) => {
    context.fillStyle = '#1a2224';
    context.fillRect(0, 0, width, height);
    for (let row = 0; row < 4; row++) {
      for (let column = 0; column < 12; column++) {
        context.fillStyle = row === 0 && column > 9 ? '#f2762e' : '#cfd3c8';
        context.fillRect(14 + column * 41, 12 + row * 43, 33, 34);
      }
    }
  });
}

// Soft circle used as the shine around lamps.
export function createGlowTexture() {
  return makeTexture(128, 128, (context) => {
    const gradient = context.createRadialGradient(64, 64, 0, 64, 64, 64);
    gradient.addColorStop(0, 'rgba(255, 255, 255, 0.9)');
    gradient.addColorStop(0.3, 'rgba(255, 255, 255, 0.28)');
    gradient.addColorStop(1, 'rgba(255, 255, 255, 0)');
    context.fillStyle = gradient;
    context.fillRect(0, 0, 128, 128);
  });
}

// The door of the capsule, with a round window. The hole is transparent.
function drawCapsuleDoor(context, color, frame) {
  context.fillStyle = color;
  context.fillRect(0, 0, 1024, 1024);
  addDirt(context, 1024, 1024, 900);
  context.strokeStyle = 'rgba(0, 0, 0, 0.35)';
  context.lineWidth = 6;
  context.strokeRect(40, 40, 944, 944);
  context.beginPath();
  context.roundRect(300, 85, 424, 510, 150);
  context.lineWidth = 46;
  context.strokeStyle = frame;
  context.stroke();
  context.globalCompositeOperation = 'destination-out';
  context.fillStyle = '#000'; // It erases only as much as the color is solid.
  context.fill();
  context.globalCompositeOperation = 'source-over';
}

// A cloud: many soft spots, with more of them in the middle.
export function createSmokeTexture() {
  return makeTexture(256, 256, (context) => {
    for (let i = 0; i < 80; i++) {
      const angle = Math.random() * Math.PI * 2;
      const distance = Math.random() * 78;
      const radius = 26 + Math.random() * (100 - distance) * 0.5;
      const x = 128 + Math.cos(angle) * distance;
      const y = 128 + Math.sin(angle) * distance;
      const gradient = context.createRadialGradient(x, y, 0, x, y, radius);
      gradient.addColorStop(0, 'rgba(255, 255, 255, 0.12)');
      gradient.addColorStop(1, 'rgba(255, 255, 255, 0)');
      context.fillStyle = gradient;
      context.fillRect(0, 0, 256, 256);
    }
  });
}

export function createCapsuleOutsideTexture() {
  return makeTexture(1024, 1024, (context) => {
    drawCapsuleDoor(context, '#d9d5c5', '#d9601f');
    context.fillStyle = '#17272b';
    for (let i = 0; i < 5; i++) context.fillRect(260, 730 + i * 32, 504, 12);
  });
}

// What the player sees when waking up: small screens at both sides of the window.
export function createCapsuleInsideTexture() {
  const texture = makeTexture(1024, 1024, (context) => {
    drawCapsuleDoor(context, '#16323a', '#2f6472');
    for (const [x, title, value] of [[140, 'Pulso', '58'], [764, 'Aire', '97']]) {
      context.fillStyle = '#07161b';
      context.beginPath();
      context.roundRect(x, 230, 120, 230, 12);
      context.fill();
      context.fillStyle = '#7cc6e8';
      context.font = `600 30px ${FONT}`;
      context.fillText(title, x + 16, 272);
      context.font = `700 58px ${FONT}`;
      context.fillText(value, x + 16, 335);
      context.strokeStyle = '#6fcf7a';
      context.lineWidth = 4;
      context.beginPath();
      const heights = title === 'Pulso' ? [0, 0, -8, 0, 34, -38, 14, 0, 0] : [0, 12, 20, 12, 0, 12, 20, 12, 0];
      heights.forEach((height, i) => context.lineTo(x + 12 + i * 12, 405 - height));
      context.stroke();
    }
    context.fillStyle = '#7cc6e8';
    for (const x of [70, 946]) context.fillRect(x, 90, 8, 840);
  });
  // The inside of a curve shows its image the other way round.
  texture.repeat.x = -1;
  return texture;
}

// Ice on the glass: thick near the edge, clean in the middle.
export function createFrostTexture() {
  return makeTexture(1024, 1024, (context) => {
    for (let i = 0; i < 1500; i++) {
      const angle = Math.random() * Math.PI * 2;
      const distance = 1.05 - Math.random() ** 1.9 * 0.62;
      const x = 512 + Math.cos(angle) * distance * 270;
      const y = 340 + Math.sin(angle) * distance * 275;
      const size = 8 + Math.random() * 46;
      const spot = context.createRadialGradient(x, y, 0, x, y, size);
      spot.addColorStop(0, `rgba(222, 241, 247, ${0.05 + distance * 0.13})`);
      spot.addColorStop(1, 'rgba(222, 241, 247, 0)');
      context.fillStyle = spot;
      context.fillRect(x - size, y - size, size * 2, size * 2);
    }
  });
}

// Broken glass: lines that go out from the hit, joined by short ones.
export function createCrackTexture() {
  return makeTexture(1024, 668, (context) => {
    const rays = Array.from({ length: 17 }, (_, i) => {
      const angle = (i / 17) * Math.PI * 2 + Math.random() * 0.25;
      let distance = 0;
      return Array.from({ length: 7 }, () => {
        distance += 25 + Math.random() * 75;
        const bend = angle + (Math.random() - 0.5) * 0.16;
        return [560 + Math.cos(bend) * distance, 300 + Math.sin(bend) * distance];
      });
    });
    context.strokeStyle = '#ffffff';
    rays.forEach((ray, i) => {
      let from = [560, 300];
      ray.forEach((point, step) => {
        context.lineWidth = 5 - step * 0.6;
        context.beginPath();
        context.moveTo(...from);
        context.lineTo(...point);
        if (step < 4 && Math.random() > 0.3) context.lineTo(...rays[(i + 1) % rays.length][step]);
        context.stroke();
        from = point;
      });
    });
    const hit = context.createRadialGradient(560, 300, 0, 560, 300, 90);
    hit.addColorStop(0, 'rgba(255, 255, 255, 0.95)');
    hit.addColorStop(1, 'rgba(255, 255, 255, 0)');
    context.fillStyle = hit;
    context.fillRect(470, 210, 180, 180);
  });
}

export function createPlanetTexture() {
  return makeTexture(1024, 512, (context, width, height) => {
    const colors = ['#e8c9a0', '#c98b5e', '#f0dcb8', '#a8623f', '#dba877', '#f3e6cc', '#b97850'];
    for (let y = 0; y < height; y++) {
      const band = Math.sin(y * 0.045) + Math.sin(y * 0.021 + 2) + Math.sin(y * 0.11) * 0.35;
      context.fillStyle = colors[Math.floor(((band + 2.35) / 4.7) * (colors.length - 0.01))];
      context.fillRect(0, y, width, 1);
    }
    // Long clouds soften the bands.
    for (let i = 0; i < 900; i++) {
      context.fillStyle = `rgba(255, 240, 215, ${Math.random() * 0.12})`;
      context.beginPath();
      context.ellipse(Math.random() * width, Math.random() * height, 20 + Math.random() * 90, 1 + Math.random() * 4, 0, 0, Math.PI * 2);
      context.fill();
    }
  });
}

export function createRingTexture() {
  return makeTexture(1024, 1024, (context) => {
    for (let radius = 300; radius < 510; radius += 2) {
      const alpha = 0.25 + 0.3 * Math.sin(radius * 0.19) + 0.2 * Math.sin(radius * 0.047);
      context.strokeStyle = `rgba(235, 208, 170, ${Math.max(0, alpha)})`;
      context.lineWidth = 2;
      context.beginPath();
      context.arc(512, 512, radius, 0, Math.PI * 2);
      context.stroke();
    }
  });
}

export function createNebulaTexture() {
  return makeTexture(2048, 1024, (context, width, height) => {
    context.fillStyle = '#03060c';
    context.fillRect(0, 0, width, height);
    context.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 46; i++) {
      const x = Math.random() * width;
      const y = height / 2 + (Math.random() - 0.5) * 420 + Math.sin(x / 260) * 110;
      const radius = 60 + Math.random() * 210;
      const gradient = context.createRadialGradient(x, y, 0, x, y, radius);
      gradient.addColorStop(0, ['#04161d', '#150a1a', '#081226', '#190e06'][i % 4]);
      gradient.addColorStop(1, '#000000');
      context.fillStyle = gradient;
      // Drawn again on the other side, so the image has no visible seam.
      for (const shift of [-width, 0, width]) {
        context.setTransform(1, 0, 0, 1, shift, 0);
        context.fillRect(x - radius, y - radius, radius * 2, radius * 2);
      }
    }
  });
}

const SCREENS = {
  off: { background: '#0a1113', header: '#182326', text: '#3d4c50', status: 'Sin energía', action: '' },
  // Only at the beginning of the opening scene
  online: { background: '#0c2a33', header: '#7cc6e8', text: '#f3ead6', status: 'En línea', action: 'Sin averías', fixedTitle: 'Todo funciona' },
  broken: { background: '#0c2a33', header: '#f2762e', text: '#f3ead6', status: 'Avería', action: 'Pulsa E para reparar' },
  repaired: { background: '#0f3324', header: '#6fcf7a', text: '#e4f6e2', status: 'Reparado', action: 'Funciona' },
};

const CARGO_SCREENS = {
  off: { line: '#3b3323', status: 'Sin energía', action: '' },
  broken: { line: '#ffb02e', status: 'Avería', action: 'Pulsa E para reparar' },
  repaired: { line: '#7ee08a', status: 'Reparado', action: 'Funciona' },
};

// The screen of the crane terminals: only one color, like an old monitor, with a drawing of the claw and its container.
export function createCargoScreenTexture(title, state) {
  const { line, status, action } = CARGO_SCREENS[state];
  return makeTexture(960, 560, (context, width, height) => {
    context.fillStyle = state === 'repaired' ? '#06170c' : '#160e04';
    context.fillRect(0, 0, width, height);
    context.strokeStyle = line;
    context.fillStyle = line;
    context.globalAlpha = 0.16;
    for (let i = 0; i <= width; i += 48) context.fillRect(i, 0, 2, height);
    for (let i = 0; i <= height; i += 48) context.fillRect(0, i, width, 2);
    context.globalAlpha = 1;
    context.lineWidth = 6;
    context.strokeRect(14, 14, width - 28, height - 28);

    // Cable, claw and container
    context.beginPath();
    context.moveTo(165, 17);
    context.lineTo(165, 150);
    for (const side of [-1, 1]) {
      context.moveTo(165, 150);
      context.lineTo(165 + side * 104, 176);
      context.lineTo(165 + side * 104, 262);
      context.lineTo(165 + side * 82, 262);
    }
    context.stroke();
    context.strokeRect(80, 214, 170, 150);
    for (let i = 1; i < 6; i++) context.fillRect(78 + i * 28, 232, 4, 114);
    context.setLineDash([16, 12]);
    context.strokeRect(80, 414, 170, 96);
    context.setLineDash([]);

    context.fillRect(316, 56, width - 372, 92);
    context.textBaseline = 'middle';
    context.fillStyle = '#160e04';
    context.font = `600 62px ${FONT}`;
    context.fillText(status, 342, 106);
    context.fillStyle = line;
    context.font = `600 76px ${FONT}`;
    // One word in each line, so it is easy to read from far.
    title.split(' ').forEach((word, i) => context.fillText(word, 316, 226 + i * 84, width - 356));
    context.font = `400 48px ${FONT}`;
    context.fillText(action, 316, 478, width - 356);
    context.fillStyle = 'rgba(0, 0, 0, 0.22)'; // lines of an old monitor
    for (let y = 0; y < height; y += 6) context.fillRect(0, y, width, 2);
  });
}

// The screen of a ship terminal. State: "off", "broken" or "repaired".
export function createScreenTexture(title, state) {
  const { background, header, text, status, action, fixedTitle = title } = SCREENS[state];
  return makeTexture(768, 480, (context, width, height) => {
    context.fillStyle = background;
    context.fillRect(0, 0, width, height);
    context.fillStyle = header;
    context.fillRect(0, 0, width, 92);
    context.textBaseline = 'middle';
    context.fillStyle = state === 'off' ? text : '#14201f';
    context.font = `600 52px ${FONT}`;
    context.fillText(status, 36, 50);
    context.fillStyle = text;
    context.font = `600 72px ${FONT}`;
    context.fillText(fixedTitle, 36, 172, width - 72);
    if (state !== 'off') {
      // Bars that look like lines of code
      const lines = [[0, 210], [44, 330], [88, 190], [44, 90]];
      lines.forEach(([indent, length], i) => {
        context.fillStyle = i % 2 ? '#7cc6e8' : header;
        context.globalAlpha = 0.75;
        context.fillRect(36 + indent, 238 + i * 32, length, 14);
      });
      context.globalAlpha = 1;
      context.fillStyle = text;
      context.font = `400 46px ${FONT}`;
      context.fillText(action, 36, 424);
    }
    context.fillStyle = 'rgba(0, 0, 0, 0.16)'; // lines of an old monitor
    for (let y = 0; y < height; y += 6) context.fillRect(0, y, width, 2);
  });
}

// Burned metal around a hole. The middle is transparent.
export function createScorchTexture() {
  return makeTexture(512, 512, (context) => {
    for (let i = 0; i < 130; i++) {
      const angle = Math.random() * Math.PI * 2;
      const distance = 105 + Math.random() * 70;
      const x = 256 + Math.cos(angle) * distance;
      const y = 256 + Math.sin(angle) * distance;
      const radius = 24 + Math.random() * 46;
      const gradient = context.createRadialGradient(x, y, 0, x, y, radius);
      gradient.addColorStop(0, 'rgba(8, 10, 11, 0.3)');
      gradient.addColorStop(1, 'rgba(8, 10, 11, 0)');
      context.fillStyle = gradient;
      context.fillRect(0, 0, 512, 512);
    }
  });
}

// The plan of the robot, on the wall of the workshop
export function createBlueprintTexture() {
  return makeTexture(1024, 640, (context, width, height) => {
    context.fillStyle = '#0f3a52';
    context.fillRect(0, 0, width, height);
    context.strokeStyle = 'rgba(160, 215, 240, 0.16)';
    context.lineWidth = 2;
    for (let i = 0; i <= width; i += 40) context.strokeRect(i, -5, 40, height + 10);
    for (let i = 0; i <= height; i += 40) context.strokeRect(-5, i, width + 10, 40);

    context.strokeStyle = '#d8f3ff';
    context.lineWidth = 5;
    const drawShape = (points) => {
      for (const side of [-1, 1]) {
        context.beginPath();
        points.forEach(([x, y], i) => context[i ? 'lineTo' : 'moveTo'](512 + side * x, y));
        context.stroke();
      }
    };
    drawShape([[0, 60], [32, 60], [52, 90], [50, 130], [30, 156], [0, 156]]); // head
    drawShape([[0, 172], [72, 172], [122, 206], [112, 290], [60, 330], [0, 330]]); // body
    drawShape([[142, 180], [196, 196], [204, 250], [150, 256], [138, 200]]); // shoulders
    drawShape([[158, 268], [196, 268], [208, 400], [150, 400], [158, 268]]); // arms
    drawShape([[0, 346], [62, 346], [62, 380], [0, 380]]);
    drawShape([[26, 392], [80, 392], [84, 480], [96, 560], [110, 590], [22, 590], [26, 392]]); // legs
    context.beginPath();
    context.arc(512, 250, 38, 0, Math.PI * 2);
    context.stroke();

    context.fillStyle = '#d8f3ff';
    context.textBaseline = 'middle';
    context.font = `700 58px ${FONT}`;
    context.fillText('Robot de carga', 40, 60);
    // The three repairs, each one with a line to its part
    context.font = `700 40px ${FONT}`;
    context.fillStyle = '#ffd166';
    context.strokeStyle = '#ffd166';
    context.lineWidth = 3;
    for (const [text, x, y, toX, toY] of [['1. Batería', 40, 250, 470, 250], ['2. Brazos', 790, 330, 708, 330], ['3. Ruta', 40, 520, 424, 520]]) {
      context.fillText(text, x, y);
      const from = toX > x ? x + context.measureText(text).width + 14 : x - 14;
      context.beginPath();
      context.moveTo(from, y);
      context.lineTo(toX, toY);
      context.stroke();
    }
  });
}

// Soft panels with seams and buttons, for the walls of the bridge
export function createQuiltTexture() {
  return makeTexture(512, 512, (context, width, height) => {
    context.fillStyle = '#e6dac2';
    context.fillRect(0, 0, width, height);
    const [halfX, halfY] = [64, 128];
    for (let row = -1; row <= 4; row++) {
      for (let column = -1; column <= 8; column++) {
        if ((row + column) % 2) continue;
        const [x, y] = [column * halfX, row * halfY];
        const light = context.createRadialGradient(x, y, 6, x, y, 120);
        light.addColorStop(0, '#fbf3e2');
        light.addColorStop(1, '#b9a888');
        context.fillStyle = light;
        context.beginPath();
        context.moveTo(x, y - halfY);
        context.lineTo(x + halfX, y);
        context.lineTo(x, y + halfY);
        context.lineTo(x - halfX, y);
        context.closePath();
        context.fill();
        context.strokeStyle = '#8d7c5e';
        context.lineWidth = 3;
        context.stroke();
        context.fillStyle = '#a8703f'; // copper button
        for (const [buttonX, buttonY] of [[x + halfX, y], [x, y + halfY]]) {
          context.beginPath();
          context.arc(buttonX, buttonY, 7, 0, Math.PI * 2);
          context.fill();
        }
      }
    }
  });
}

// Floor of the bridge: six-sided tiles
export function createDeckTexture() {
  return makeTexture(512, 887, (context, width, height) => {
    context.fillStyle = '#93a3b8';
    context.fillRect(0, 0, width, height);
    const radius = width / 6;
    const stepY = (radius * Math.sqrt(3)) / 2;
    for (let row = -1; row <= 13; row++) {
      for (let column = -1; column <= 3; column++) {
        const x = column * radius * 3 + (row % 2 ? radius * 1.5 : 0);
        const y = (row * height) / 12;
        const tone = 150 + ((row * 7 + column * 13 + 40) % 5) * 11;
        context.fillStyle = `rgb(${tone - 12}, ${tone}, ${tone + 14})`;
        context.beginPath();
        for (let i = 0; i < 6; i++) context.lineTo(x + Math.cos((i * Math.PI) / 3) * (radius - 3), y + Math.sin((i * Math.PI) / 3) * (stepY - 3));
        context.fill();
      }
    }
    addDirt(context, width, height, 500);
  });
}

// The glass of the map table: circles, directions and marks
export function createTableTexture() {
  return makeTexture(1024, 1024, (context, width) => {
    const middle = width / 2;
    context.fillStyle = '#04121c';
    context.fillRect(0, 0, width, width);
    context.translate(middle, middle);
    context.strokeStyle = '#4fb4d8';
    for (let radius = 90; radius <= 500; radius += 82) {
      context.lineWidth = radius === 500 ? 8 : 2;
      context.beginPath();
      context.arc(0, 0, radius, 0, Math.PI * 2);
      context.stroke();
    }
    context.fillStyle = '#8fdcf5';
    context.font = `600 26px ${FONT}`;
    context.textAlign = 'center';
    for (let i = 0; i < 72; i++) {
      context.save();
      context.rotate((i / 72) * Math.PI * 2);
      const isLong = i % 6 === 0;
      context.fillRect(-1, -498, isLong ? 4 : 2, isLong ? 34 : 16);
      if (isLong) {
        context.fillText(String(i * 5).padStart(3, '0'), 0, -436);
        context.globalAlpha = 0.3;
        context.fillRect(-1, -418, 2, 330);
      }
      context.restore();
    }
  });
}

const CONSOLE_COLORS = {
  energy: { line: '#ffc24a', background: '#1c1304' },
  course: { line: '#74d3f5', background: '#041820' },
  engines: { line: '#ff8a4c', background: '#200b04' },
};

// What each terminal of the bridge draws at the left of its screen: a square of 380 x 380
const CONSOLE_DRAWINGS = {
  energy(context) {
    [0.9, 0.35, 0.75, 0.2, 1].forEach((charge, i) => {
      const x = 14 + i * 74;
      context.strokeRect(x, 40, 54, 300);
      context.fillRect(x + 14, 26, 26, 12);
      context.globalAlpha = charge < 0.5 ? 0.35 : 0.9;
      context.fillRect(x + 8, 332 - 284 * charge, 38, 284 * charge);
      context.globalAlpha = 1;
    });
  },
  course(context) {
    for (const radius of [60, 115, 170]) {
      context.beginPath();
      context.arc(190, 190, radius, 0, Math.PI * 2);
      context.stroke();
    }
    context.fillRect(20, 188, 340, 3);
    context.fillRect(188, 20, 3, 340);
    context.globalAlpha = 0.3;
    context.beginPath();
    context.moveTo(190, 190);
    context.arc(190, 190, 170, -1.3, -0.5);
    context.fill();
    context.globalAlpha = 1;
    for (const [x, y] of [[262, 118], [96, 150], [236, 300]]) {
      context.beginPath();
      context.arc(x, y, 11, 0, Math.PI * 2);
      context.fill();
    }
  },
  engines(context) {
    context.beginPath(); // a rocket
    context.moveTo(190, 14);
    context.bezierCurveTo(262, 90, 252, 190, 244, 262);
    context.lineTo(300, 330);
    context.lineTo(238, 312);
    context.lineTo(142, 312);
    context.lineTo(80, 330);
    context.lineTo(136, 262);
    context.bezierCurveTo(128, 190, 118, 90, 190, 14);
    context.stroke();
    context.beginPath();
    context.arc(190, 142, 26, 0, Math.PI * 2);
    context.stroke();
    for (const x of [158, 190, 222]) context.fillRect(x - 9, 322, 18, 44);
  },
};

export function createBridgeScreenTexture(kind, title, state) {
  const { line, background } = CONSOLE_COLORS[kind];
  const { status, action } = SCREENS[state];
  return makeTexture(1152, 460, (context, width, height) => {
    context.fillStyle = state === 'repaired' ? '#06170c' : background;
    context.fillRect(0, 0, width, height);
    if (state !== 'off') {
      const color = state === 'repaired' ? '#7ee08c' : line;
      context.fillStyle = color;
      context.strokeStyle = color;
      context.globalAlpha = 0.14;
      for (let x = 0; x < width; x += 46) context.fillRect(x, 0, 2, height);
      for (let y = 0; y < height; y += 46) context.fillRect(0, y, width, 2);
      context.globalAlpha = 1;
      context.lineWidth = 6;
      context.save();
      context.translate(40, 40);
      CONSOLE_DRAWINGS[kind](context);
      context.restore();
      context.fillRect(470, 48, 4, height - 96);
      context.textBaseline = 'middle';
      context.fillRect(510, 48, 300, 74);
      context.fillStyle = background;
      context.font = `700 50px ${FONT}`;
      context.fillText(status, 532, 88, 256);
      context.fillStyle = '#f6efdf';
      context.font = `600 88px ${FONT}`;
      context.fillText(title, 510, 220, width - 550);
      context.fillStyle = color;
      context.font = `400 50px ${FONT}`;
      context.fillText(action, 510, 372, width - 550);
    }
    context.fillStyle = 'rgba(0, 0, 0, 0.2)'; // lines of an old monitor
    for (let y = 0; y < height; y += 6) context.fillRect(0, y, width, 2);
  });
}

// A round instrument with a needle, and small texts and bars around it. Each number gives a different one.
export function createGaugeTexture(number) {
  return makeTexture(256, 256, (context) => {
    context.fillStyle = '#06121a';
    context.fillRect(0, 0, 256, 256);
    context.translate(128, 138);
    context.lineCap = 'round';
    context.lineWidth = 12;
    const value = 0.25 + ((number * 37) % 60) / 100;
    for (const [color, to] of [['#1d3a46', 1], [['#74d3f5', '#ffc24a', '#7ee08c'][number % 3], value]]) {
      context.strokeStyle = color;
      context.beginPath();
      context.arc(0, 0, 88, Math.PI * 0.8, Math.PI * (0.8 + 1.4 * to));
      context.stroke();
    }
    context.strokeStyle = '#f6efdf';
    context.lineWidth = 5;
    context.rotate(Math.PI * (0.8 + 1.4 * value));
    context.beginPath();
    context.moveTo(-14, 0);
    context.lineTo(70, 0);
    context.stroke();
  });
}

// Bright letters without background
export function createGlowTextTexture(text, color, ratio = 1) {
  return makeTexture(Math.round(256 * ratio), 256, (context, width, height) => {
    context.font = `700 200px ${FONT}`;
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    context.shadowColor = color;
    context.shadowBlur = 26;
    context.fillStyle = color;
    for (let i = 0; i < 2; i++) context.fillText(text, width / 2, height / 2 + 12, width - 40);
  });
}

// Blue solar cells
export function createSolarTexture() {
  return makeTexture(256, 256, (context, width, height) => {
    context.fillStyle = '#c9d2d8';
    context.fillRect(0, 0, width, height);
    for (let x = 0; x < 4; x++) {
      for (let y = 0; y < 4; y++) {
        context.fillStyle = ['#2c5cb8', '#3568c8', '#254f9f'][(x * 3 + y) % 3];
        context.fillRect(x * 64 + 3, y * 64 + 3, 58, 58);
        context.fillStyle = 'rgba(160, 195, 255, 0.35)';
        context.fillRect(x * 64 + 31, y * 64 + 3, 2, 58);
      }
    }
  });
}

// Wooden floor
export function createWoodTexture() {
  return makeTexture(1024, 1024, (context, width, height) => {
    for (let row = 0; row < 8; row++) {
      for (let board = -1; board < 3; board++) {
        const x = board * 420 + (row % 3) * 150;
        const tone = Math.random() * 26;
        context.fillStyle = `rgb(${196 + tone}, ${152 + tone}, ${106 + tone * 0.8})`;
        context.fillRect(x, row * 128, 420, 128);
        context.fillStyle = 'rgba(70, 40, 16, 0.55)';
        context.fillRect(x, row * 128, 3, 128);
        context.fillRect(x, row * 128, 420, 3);
      }
    }
    for (let i = 0; i < 1500; i++) {
      context.fillStyle = `rgba(90, 52, 20, ${Math.random() * 0.13})`;
      context.fillRect(Math.random() * width, Math.random() * height, 40 + Math.random() * 220, 1 + Math.random() * 2);
    }
  });
}

// The board of the last room. Each row is a level and its time.
export function createScoreTexture(rows, total) {
  return makeTexture(1536, 768, (context, width, height) => {
    context.fillStyle = 'rgba(8, 34, 46, 0.9)';
    context.fillRect(0, 0, width, height);
    context.fillStyle = '#74d3f5';
    context.fillRect(0, 0, width, 10);
    context.textBaseline = 'middle';
    context.font = `700 66px ${FONT}`;
    context.fillText('Tu partida', 70, 92);
    context.font = `400 50px ${FONT}`;
    rows.forEach(({ name, time }, i) => {
      const y = 206 + i * 104;
      context.fillStyle = 'rgba(116, 211, 245, 0.12)';
      if (i % 2 === 0) context.fillRect(50, y - 48, 850, 96);
      context.fillStyle = '#f6efdf';
      context.textAlign = 'left';
      context.fillText(name, 80, y, 590);
      context.textAlign = 'right';
      context.fillText(time, 870, y);
    });
    context.textAlign = 'center';
    context.fillStyle = '#ffc24a';
    context.font = `400 58px ${FONT}`;
    context.fillText('Tiempo total', 1220, 270);
    context.font = `700 220px ${FONT}`;
    context.fillText(total, 1220, 430, 560);
  });
}

// White plates of the ships and the station, seen from outside
export function createPlatesTexture() {
  return makeTexture(512, 512, (context, width, height) => {
    for (let row = 0; row < 8; row++) {
      for (let x = 0; x < width; ) {
        const length = 64 * (1 + ((row * 5 + x / 64) % 3));
        const tone = 205 + ((row * 31 + x) % 50);
        context.fillStyle = `rgb(${tone}, ${tone}, ${tone})`;
        context.fillRect(x, row * 64, length, 64);
        context.strokeStyle = 'rgba(40, 52, 60, 0.75)';
        context.lineWidth = 3;
        context.strokeRect(x, row * 64, length, 64);
        x += length;
      }
    }
    addDirt(context, width, height, 900);
  });
}

// Lit windows of the station on black: the material adds them to its color.
export function createWindowsTexture() {
  return makeTexture(256, 256, (context, width, height) => {
    context.fillStyle = '#000000';
    context.fillRect(0, 0, width, height);
    for (const y of [20, 58, 112, 150, 206]) {
      for (let i = 0; i < 8; i++) {
        if ((i * 5 + y) % 7 === 0) continue; // somebody turned it off
        context.fillStyle = ['#ffd58a', '#ffe9bd', '#bfe4ff'][(i + y) % 3];
        context.fillRect(10 + i * 32, y, 14, 18);
      }
    }
  });
}
