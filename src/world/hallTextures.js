import { addWear, createRandom } from './surfaces.js';
import { FONT, makeTexture } from './textures.js';

// Drawings of the last room: its screens, the two choices of the desk and the skin of the robot.

function drawScreen(context, width, height, title) {
  context.fillStyle = '#071821';
  context.fillRect(0, 0, width, height);
  context.fillStyle = '#10303d';
  context.fillRect(0, 0, width, 104);
  context.textBaseline = 'middle';
  context.fillStyle = '#e9f3f2';
  context.font = `700 58px ${FONT}`;
  context.fillText(title, 44, 56);
}

// The next trips. The first one is the shuttle of the player.
export function createTripsTexture() {
  return makeTexture(1024, 576, (context, width, height) => {
    drawScreen(context, width, height, 'Salidas');
    context.textAlign = 'right';
    context.fillStyle = '#ffc861';
    context.fillText('10:42', width - 44, 56);
    context.textAlign = 'left';
    const trips = [['10:50', 'Tierra', 'Lista para salir', '#7ee08c'], ['11:35', 'Luna', 'A tiempo', '#9fd8ea'], ['12:10', 'Marte', 'Demorada', '#ffb04a'], ['13:05', 'Titán', 'A tiempo', '#9fd8ea'], ['14:20', 'Europa', 'A tiempo', '#9fd8ea']];
    trips.forEach(([time, place, state, color], i) => {
      const y = 158 + i * 86;
      context.fillStyle = i % 2 ? '#0a222d' : '#0d2a37';
      context.fillRect(24, y - 38, width - 48, 78);
      context.font = `600 42px ${FONT}`;
      context.fillStyle = '#ffc861';
      context.fillText(time, 48, y);
      context.fillStyle = '#e9f3f2';
      context.fillText(place, 230, y);
      context.fillStyle = color;
      context.fillText(state, 610, y);
    });
  });
}

// Where the player is, on a plan of the station seen from the front
export function createPlanTexture() {
  return makeTexture(1024, 576, (context, width, height) => {
    drawScreen(context, width, height, 'Mapa de la estación');
    const [x, y] = [330, 340];
    const circle = (radius, color, line) => {
      context.strokeStyle = color;
      context.lineWidth = line;
      context.beginPath();
      context.arc(x, y, radius, 0, Math.PI * 2);
      context.stroke();
    };
    circle(190, '#2b7c97', 30);
    circle(190, '#0d2a37', 22);
    circle(96, '#2b7c97', 16);
    for (let i = 0; i < 6; i++) {
      const [cos, sin] = [Math.cos((i * Math.PI) / 3), Math.sin((i * Math.PI) / 3)];
      context.lineWidth = 9;
      context.beginPath();
      context.moveTo(x + cos * 30, y + sin * 30);
      context.lineTo(x + cos * 176, y + sin * 176);
      context.stroke();
    }
    const places = [['1', 0, 0, 'Sala de llegada', '#ffc861'], ['2', 190, 0, 'Habitaciones', '#9fd8ea'], ['3', -95, -164, 'Huerta', '#7ee08c'], ['4', -95, 164, 'Laboratorio', '#9fd8ea'], ['5', 83, 48, 'Lanzaderas', '#9fd8ea']];
    places.forEach(([number, offsetX, offsetY, name, color], i) => {
      context.textAlign = 'center';
      for (const [placeX, placeY] of [[x + offsetX, y + offsetY], [620, 178 + i * 72]]) {
        context.fillStyle = color;
        context.beginPath();
        context.arc(placeX, placeY, 25, 0, Math.PI * 2);
        context.fill();
        context.fillStyle = '#071821';
        context.font = `700 32px ${FONT}`;
        context.fillText(number, placeX, placeY + 2);
      }
      context.textAlign = 'left';
      context.fillStyle = '#e9f3f2';
      context.font = `600 38px ${FONT}`;
      context.fillText(name, 664, 180 + i * 72);
    });
    context.fillStyle = '#ffc861';
    context.font = `600 26px ${FONT}`;
    context.textAlign = 'center';
    context.fillText('Estás aquí', x, y + 48);
  });
}

// The glass around one button of the desk: what it does. The button is over the dark circle.
export function createChoiceTexture(title, detail, color) {
  return makeTexture(1024, 448, (context, width, height) => {
    context.fillStyle = '#060b0e';
    context.fillRect(0, 0, width, height);
    context.strokeStyle = color;
    context.lineWidth = 5;
    context.beginPath();
    context.roundRect(16, 16, width - 32, height - 32, 30);
    context.stroke();
    context.beginPath();
    context.arc(224, height / 2, 158, 0, Math.PI * 2);
    context.stroke();
    context.textBaseline = 'middle';
    context.fillStyle = '#f3f6f1';
    context.font = `700 84px ${FONT}`;
    context.fillText(title, 424, 192, 560);
    context.fillStyle = color;
    context.font = `600 46px ${FONT}`;
    context.fillText(detail, 426, 280, 556);
  });
}

// What is on top of each button: an arrow that goes back to the start, or the Earth
export function createIconTexture(isAgain, color) {
  return makeTexture(256, 256, (context) => {
    context.fillStyle = color;
    context.fillRect(0, 0, 256, 256);
    context.strokeStyle = context.fillStyle = '#fbfdf8';
    context.lineWidth = 17;
    if (isAgain) {
      context.beginPath();
      context.arc(128, 132, 52, -Math.PI * 0.28, Math.PI * 1.42);
      context.stroke();
      context.beginPath();
      context.moveTo(142, 42);
      context.lineTo(142, 114);
      context.lineTo(90, 78);
      context.fill();
      return;
    }
    context.lineWidth = 11;
    for (const width of [58, 26]) {
      context.beginPath();
      context.ellipse(128, 128, width, 58, 0, 0, Math.PI * 2);
      context.stroke();
    }
    for (const [y, half] of [[100, 50], [128, 58], [156, 50]]) context.fillRect(128 - half, y - 5, half * 2, 10);
  });
}

// The white shell of the robot, around a ball: joints, screws, a line of color and its name under the face
export function createRobotTexture() {
  return makeTexture(1024, 512, (context, width, height) => {
    context.fillStyle = '#e9eae6';
    context.fillRect(0, 0, width, height);
    const joint = (x, y, w, h) => {
      context.fillStyle = 'rgba(24, 28, 31, 0.85)';
      context.fillRect(x, y, w, h);
      context.fillStyle = 'rgba(255, 255, 255, 0.9)';
      context.fillRect(x + (h > w ? w : 0), y + (h > w ? 0 : h), h > w ? 2 : w, h > w ? h : 2);
    };
    for (const y of [118, 330]) joint(0, y, width, 3);
    for (let x = 0; x < width; x += 128) joint(x, 118, 3, 212);
    for (let x = 64; x < width; x += 256) joint(x, 330, 3, 182);
    context.fillStyle = '#d4621f';
    context.fillRect(0, 390, width, 15);
    context.fillStyle = '#5a6266';
    for (let x = 14; x < width; x += 64) {
      for (const y of [130, 318]) {
        context.beginPath();
        context.arc(x, y, 3.4, 0, Math.PI * 2);
        context.fill();
      }
    }
    context.fillStyle = '#1c2a38';
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    context.font = `700 30px ${FONT}`;
    context.fillText('AYUDANTE 04', 256, 358, 170);
    addWear(context, width, height, createRandom(31), 0.4);
  });
}
