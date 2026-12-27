import { addWear, createRandom } from './surfaces.js';
import { FONT, makeTexture } from './textures.js';

// What is printed on the objects of level 1: food, medicine, oxygen and electricity.
const write = (context, text, x, y, size, color, weight = 700) => {
  context.font = `${weight} ${size}px ${FONT}`;
  context.fillStyle = color;
  context.fillText(text, x, y);
};

// "draw" gets the drawing with its background already painted.
const print = (width, height, color, draw, wear = 0.3) =>
  makeTexture(width, height, (context) => {
    context.fillStyle = color;
    context.fillRect(0, 0, width, height);
    context.textBaseline = 'middle';
    context.textAlign = 'center';
    draw(context);
    addWear(context, width, height, createRandom(width + height), wear);
  });

function drawBars(context, x, y, height) {
  context.fillStyle = '#1d2326';
  for (let i = 0; i < 16; i++) context.fillRect(x + i * 6, y, 2 + ((i * 7) % 4), height);
}

export const createDangerTexture = () =>
  print(512, 256, '#f0b51e', (context) => {
    context.lineWidth = 12;
    context.lineJoin = 'round';
    context.strokeStyle = context.fillStyle = '#1d2326';
    context.beginPath();
    context.moveTo(118, 34);
    context.lineTo(212, 206);
    context.lineTo(24, 206);
    context.closePath();
    context.stroke();
    context.beginPath(); // the lightning
    for (const [x, y] of [[128, 78], [92, 144], [116, 144], [104, 194], [146, 126], [120, 126]]) context.lineTo(x, y);
    context.fill();
    write(context, 'PELIGRO', 356, 92, 62, '#1d2326');
    write(context, '400 voltios', 356, 158, 44, '#1d2326', 600);
  });

// The plan of the cables, that technicians leave inside the door
export const createWiringTexture = () =>
  print(384, 512, '#ece8da', (context) => {
    write(context, 'Plano eléctrico', 192, 38, 34, '#26343a');
    context.strokeStyle = '#33464f';
    context.lineWidth = 3;
    context.strokeRect(20, 70, 344, 420);
    for (let i = 0; i < 7; i++) {
      const x = 56 + i * 45;
      context.strokeStyle = ['#a33425', '#2b5f8c', '#33464f'][i % 3];
      context.beginPath();
      context.moveTo(x, 104);
      context.lineTo(x, 190);
      context.lineTo(x + 14, 214); // an open switch
      context.moveTo(x, 220);
      context.lineTo(x, 300 + (i % 3) * 34);
      context.lineTo(x + (i % 2 ? 22 : -14), 300 + (i % 3) * 34);
      context.lineTo(x + (i % 2 ? 22 : -14), 430);
      context.stroke();
      context.strokeRect(x - 26 + (i % 2 ? 22 : 0), 430, 26, 34);
    }
    for (const y of [104, 124]) context.strokeRect(40, y, 304, 0.1);
  });

// A white cross on green: the sign of first aid in the whole world
export const createFirstAidTexture = () =>
  print(256, 256, '#0d7a4d', (context) => {
    context.fillStyle = '#f4f6f2';
    context.fillRect(100, 44, 56, 168);
    context.fillRect(44, 100, 168, 56);
    context.strokeStyle = '#f4f6f2';
    context.lineWidth = 8;
    context.strokeRect(12, 12, 232, 232);
  }, 0.12);

// These go around something round, so the name is there two times.
export const createCanTexture = (name, color) =>
  print(512, 192, color, (context) => {
    for (const x of [128, 384]) {
      context.fillStyle = '#f3efe0';
      context.beginPath();
      context.ellipse(x, 92, 108, 58, 0, 0, Math.PI * 2);
      context.fill();
      write(context, name, x, 82, 36, '#26343a');
      write(context, '400 g', x, 118, 24, '#26343a', 600);
    }
    context.fillStyle = '#c9ccc9';
    context.fillRect(0, 0, 512, 12);
    context.fillRect(0, 180, 512, 12);
  }, 0.15);

export const createTankTexture = () =>
  print(1024, 512, '#dfe2df', (context) => {
    for (const x of [256, 768]) {
      context.fillStyle = '#2d6d8c';
      context.fillRect(x - 170, 120, 340, 84);
      write(context, 'OXÍGENO', x, 164, 62, '#f4f6f2');
      write(context, 'O₂ para respirar', x, 246, 34, '#26343a', 600);
      write(context, '148 bar     50 L', x, 292, 34, '#26343a', 600);
      write(context, 'No acercar aceite ni fuego', x, 340, 24, '#8c2a1c', 600);
      drawBars(context, x - 48, 384, 44);
    }
  }, 0.8);

export const createExtinguisherTexture = () =>
  print(1024, 512, '#b3201a', (context) => {
    for (const x of [256, 768]) {
      context.fillStyle = '#f1eee4';
      context.fillRect(x - 130, 84, 260, 330);
      write(context, 'EXTINTOR', x, 122, 46, '#8c1712');
      ['1. Quita el seguro', '2. Apunta a la base', '3. Aprieta la palanca'].forEach((text, i) => write(context, text, x, 190 + i * 52, 26, '#26343a', 600));
      write(context, 'CO₂     5 kg', x, 372, 30, '#26343a');
    }
  }, 0.5);

// A silver bag of dry food. Astronauts put water in it.
export const createPouchTexture = (name, color) =>
  print(256, 320, '#c3c8c8', (context) => {
    context.fillStyle = 'rgba(255, 255, 255, 0.35)';
    for (const y of [6, 16, 296, 306]) context.fillRect(0, y, 256, 5);
    context.fillStyle = color;
    context.fillRect(24, 62, 208, 92);
    write(context, name, 128, 110, 44, '#f6f3e8');
    write(context, 'Añadir agua caliente', 128, 186, 21, '#26343a', 600);
    drawBars(context, 80, 214, 44);
  }, 0.3);

export const createCartonTexture = (name) =>
  print(512, 384, '#b08a5c', (context) => {
    context.fillStyle = 'rgba(226, 205, 160, 0.75)'; // sticky tape
    context.fillRect(0, 0, 512, 40);
    write(context, name, 256, 170, 66, '#3a2a18');
    write(context, '24 unidades', 256, 232, 34, '#3a2a18', 600);
    drawBars(context, 372, 300, 50);
    context.strokeStyle = '#3a2a18'; // this side up
    context.lineWidth = 7;
    for (const x of [60, 104]) {
      context.beginPath();
      context.moveTo(x - 16, 312);
      context.lineTo(x, 292);
      context.lineTo(x + 16, 312);
      context.moveTo(x, 292);
      context.lineTo(x, 350);
      context.stroke();
    }
  }, 0.8);
