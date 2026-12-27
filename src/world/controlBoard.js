import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { addWear, createRandom } from './surfaces.js';
import { FONT, makeTexture } from './textures.js';

// The board of each computer of the ship: a keyboard, warning lights, switches and knobs, all of them with their
// real size. The same list of places draws the letters on the metal and puts the solid parts over them.
// Places are in meters from the middle of the board: x to the right, y up and z out of it.
export const BOARD = { width: 1.46, height: 0.36 };
const PIXELS = 2048 / BOARD.width; // per meter
const HALF_TURN = Math.PI / 2;

// A number after the name is how many normal keys it is wide.
const KEY = 0.027;
const KEYBOARD = { x: 0, y: -0.052, rows: [
  'Esc 1 2 3 4 5 6 7 8 9 0 ? Borrar:2',
  'Tab:1.5 Q W E R T Y U I O P + Intro:1.5',
  'Mayús:1.75 A S D F G H J K L Ñ * Eje:1.25',
  'Fn:2 Z X C V B N M , . - ↑ Fin',
  'Ctrl:1.5 Alt:1.5 _:8 ← ↓ →',
] };
const KEYS = KEYBOARD.rows.flatMap((row, i) => {
  let x = KEYBOARD.x - 7 * KEY;
  return row.split(' ').map((name) => {
    const [text, size = 1] = name.split(':');
    const width = size * KEY;
    x += width;
    return { text: text === '_' ? '' : text, x: x - width / 2, y: KEYBOARD.y + (2 - i) * KEY, width: width - 0.003, height: KEY - 0.003, isLetter: text.length === 1 };
  });
});

const LIGHTS = { x: -0.475, y: -0.012, columns: 5, stepX: 0.086, stepY: 0.062, width: 0.076, height: 0.052 };
const SWITCHES = { x: 0.475, y: 0.083, step: 0.072 };
const KNOBS = { x: 0.425, y: -0.055, step: 0.108 };
const GUARD = { x: 0.655, y: -0.055 };

// What each computer controls. "lit" are the warning lights that are on, with their color. "paint" is the color of the metal.
export const BOARDS = {
  energy: {
    display: 'RED A  28,1 V     RED B  27,9 V     CARGA  72 %',
    lights: ['BAT 1', 'BAT 2', 'BAT 3', 'BAT 4', 'RESERVA', 'RED A', 'RED B', 'CARGA', 'TIERRA', 'PANELES', 'BOMBA', 'AIRE', 'LUCES', 'PUERTAS', 'CALOR', 'FUSIBLE', 'FUGA', 'MÁXIMO', 'PRUEBA', 'SILENCIO'],
    lit: { 0: 'green', 1: 'green', 3: 'amber', 5: 'green', 7: 'green', 11: 'white', 12: 'white', 15: 'red' },
    switches: ['RED A', 'RED B', 'CARGA', 'BOMBA', 'AIRE', 'LUCES'],
    knobs: ['VOLTAJE', 'BRILLO'],
    guard: 'CORTE',
  },
  course: {
    display: 'GIRO  014°     ALTURA  -06°     BALIZA  243 km',
    lights: ['GIRO X', 'GIRO Y', 'GIRO Z', 'ESTRELLA', 'SOL', 'RADAR', 'ANTENA', 'BALIZA', 'MAPA', 'RUMBO', 'AUTO', 'MANUAL', 'GUÍA', 'ACOPLE', 'ALTURA', 'CHOQUE', 'SEÑAL', 'DERIVA', 'PRUEBA', 'SILENCIO'],
    lit: { 0: 'green', 1: 'green', 2: 'amber', 5: 'white', 7: 'green', 11: 'white', 17: 'red' },
    switches: ['RADAR', 'ANTENA', 'BALIZA', 'GUÍA', 'GIRO', 'LUCES'],
    knobs: ['ALCANCE', 'BRILLO'],
    guard: 'AUTO',
  },
  engines: {
    display: 'EMPUJE  00 %     TANQUE  64 %     TEMP  212 °C',
    lights: ['MOTOR 1', 'MOTOR 2', 'MOTOR 3', 'MOTOR 4', 'MOTOR 5', 'TANQUE A', 'TANQUE B', 'BOMBA', 'PRESIÓN', 'CALOR', 'CHISPA', 'EMPUJE', 'GIRO', 'FRENO', 'ALETAS', 'FUEGO', 'FUGA', 'MÁXIMO', 'PRUEBA', 'SILENCIO'],
    lit: { 0: 'green', 1: 'green', 2: 'green', 3: 'green', 4: 'amber', 5: 'white', 6: 'white', 8: 'red' },
    switches: ['BOMBA A', 'BOMBA B', 'TANQUE', 'CHISPA', 'FRENO', 'LUCES'],
    knobs: ['MEZCLA', 'BRILLO'],
    guard: 'MOTOR',
  },
  // The three of level 1
  lights: {
    display: 'SALA  02 lx     PASILLO  00 lx     RED  24,3 V',
    lights: ['SALA A', 'SALA B', 'PASILLO', 'CÁPSULA', 'PUERTA', 'SEÑAL', 'SUELO', 'TECHO', 'NOCHE', 'DÍA', 'RED A', 'RED B', 'SENSOR', 'AUTO', 'MANUAL', 'FUSIBLE', 'CORTE', 'MÁXIMO', 'PRUEBA', 'SILENCIO'],
    lit: { 5: 'amber', 6: 'amber', 10: 'green', 12: 'white', 14: 'white', 15: 'red' },
    switches: ['SALA A', 'SALA B', 'PASILLO', 'CÁPSULA', 'SEÑAL', 'NOCHE'],
    knobs: ['BRILLO', 'COLOR'],
    guard: 'CORTE',
  },
  pressure: {
    display: 'SALA  96 kPa     TANQUE  148 bar     FUGA  0,2 %',
    lights: ['SALA', 'PASILLO', 'REACTOR', 'TANQUE 1', 'TANQUE 2', 'TANQUE 3', 'TANQUE 4', 'BOMBA', 'FILTRO', 'VÁLVULA', 'OXÍGENO', 'CO₂', 'HUMEDAD', 'AUTO', 'MANUAL', 'FUGA', 'BAJA', 'ALTA', 'PRUEBA', 'SILENCIO'],
    lit: { 3: 'green', 4: 'green', 6: 'amber', 7: 'white', 10: 'green', 13: 'white', 15: 'red' },
    switches: ['BOMBA', 'FILTRO', 'VÁLV. 1', 'VÁLV. 2', 'SIRENA', 'LUZ'],
    knobs: ['PRESIÓN', 'VOLUMEN'],
    guard: 'VACIAR',
  },
  door: {
    display: 'PUERTA 1  CERRADA     ACEITE  180 bar     PASO  0 %',
    lights: ['PUERTA 1', 'PUERTA 2', 'CERROJO A', 'CERROJO B', 'SELLO', 'ACEITE', 'BOMBA', 'MOTOR A', 'MOTOR B', 'SENSOR', 'ENERGÍA', 'PRESIÓN', 'ESCLUSA', 'AUTO', 'MANUAL', 'BLOQUEO', 'CHOQUE', 'ABIERTA', 'PRUEBA', 'SILENCIO'],
    lit: { 2: 'amber', 3: 'amber', 5: 'green', 9: 'white', 14: 'white', 15: 'red' },
    switches: ['CERROJO A', 'CERROJO B', 'SELLO', 'BOMBA', 'SENSOR', 'LUZ'],
    knobs: ['FUERZA', 'RAPIDEZ'],
    guard: 'ABRIR',
  },
  // Level 2: the reactor
  rods: {
    paint: '#4d6d62',
    display: 'BARRAS  5     POTENCIA  88 %     PINZA  LISTA',
    lights: ['BARRA 1', 'BARRA 2', 'BARRA 3', 'BARRA 4', 'BARRA 5', 'PINZA', 'GUÍA', 'FRENO', 'SELLO', 'TAPA', 'URANIO', 'BORO', 'GRAFITO', 'AUTO', 'MANUAL', 'SUELTA', 'CHOQUE', 'MÁXIMO', 'PRUEBA', 'SILENCIO'],
    lit: { 0: 'green', 1: 'green', 2: 'green', 3: 'green', 4: 'red', 5: 'white', 8: 'green', 14: 'white', 15: 'red' },
    switches: ['PINZA', 'GUÍA', 'FRENO', 'SELLO', 'TAPA', 'LUCES'],
    knobs: ['ALTURA', 'FUERZA'],
    guard: 'SOLTAR',
  },
  meter: {
    paint: '#4d6d62',
    display: 'TURBINA  3000 rpm     RED  6,3 kV     TOTAL  ---',
    lights: ['TURBINA', 'BOBINA A', 'BOBINA B', 'BARRAS', 'RED A', 'RED B', 'CORTE', 'TIERRA', 'MEDIDOR', 'SUMA', 'AMPERIOS', 'VOLTIOS', 'VATIOS', 'AUTO', 'MANUAL', 'FALLO', 'EXCESO', 'MÁXIMO', 'PRUEBA', 'SILENCIO'],
    lit: { 0: 'green', 1: 'green', 2: 'green', 4: 'white', 8: 'red', 9: 'amber', 14: 'white', 15: 'red' },
    switches: ['BOBINA A', 'BOBINA B', 'RED A', 'RED B', 'MEDIDOR', 'LUCES'],
    knobs: ['ESCALA', 'CERO'],
    guard: 'CORTE',
  },
  cooling: {
    paint: '#4d6d62',
    display: 'NÚCLEO  940 °C     AGUA  28 %     BOMBA  PARADA',
    lights: ['BOMBA 1', 'BOMBA 2', 'BOMBA 3', 'TANQUE', 'FILTRO', 'ENTRADA', 'SALIDA', 'VÁLV. A', 'VÁLV. B', 'VAPOR', 'FRÍO', 'NIVEL', 'PRESIÓN', 'AUTO', 'MANUAL', 'CALOR', 'FUGA', 'MÁXIMO', 'PRUEBA', 'SILENCIO'],
    lit: { 0: 'amber', 4: 'green', 5: 'white', 9: 'red', 11: 'amber', 14: 'white', 15: 'red', 17: 'red' },
    switches: ['BOMBA 1', 'BOMBA 2', 'BOMBA 3', 'VÁLV. A', 'VÁLV. B', 'LUCES'],
    knobs: ['CAUDAL', 'PRESIÓN'],
    guard: 'VACIAR',
  },
  // Level 3: the workshop
  battery: {
    paint: '#5e2f20',
    display: 'BATERÍA  4     CARGA  08 %     CORRIENTE  0 A',
    lights: ['CELDA 1', 'CELDA 2', 'CELDA 3', 'CELDA 4', 'CELDA 5', 'PINZA +', 'PINZA -', 'CABLE', 'RED', 'FUSIBLE', 'LENTA', 'RÁPIDA', 'PULSOS', 'AUTO', 'MANUAL', 'VACÍA', 'CALOR', 'MÁXIMO', 'PRUEBA', 'SILENCIO'],
    lit: { 0: 'amber', 5: 'green', 6: 'green', 8: 'white', 10: 'white', 14: 'white', 15: 'red' },
    switches: ['RED', 'LENTA', 'RÁPIDA', 'PULSOS', 'AIRE', 'LUZ'],
    knobs: ['VOLTIOS', 'AMPERIOS'],
    guard: 'CARGAR',
  },
  arms: {
    paint: '#5e2f20',
    display: 'BRAZO A  0 N     BRAZO B  0 N     PINZA  ABIERTA',
    lights: ['HOMBRO', 'CODO', 'MUÑECA', 'DEDO 1', 'DEDO 2', 'DEDO 3', 'PULGAR', 'ACEITE', 'BOMBA', 'MOTOR A', 'MOTOR B', 'SENSOR', 'FRENO', 'AUTO', 'MANUAL', 'DÉBIL', 'CHOQUE', 'MÁXIMO', 'PRUEBA', 'SILENCIO'],
    lit: { 0: 'green', 1: 'green', 3: 'amber', 4: 'amber', 5: 'amber', 7: 'white', 14: 'white', 15: 'red' },
    switches: ['HOMBRO', 'CODO', 'MUÑECA', 'DEDOS', 'BOMBA', 'LUZ'],
    knobs: ['FUERZA', 'RAPIDEZ'],
    guard: 'APRETAR',
  },
  route: {
    paint: '#5e2f20',
    display: 'PASOS  00     GIRO  000°     SEÑAL  92 %',
    lights: ['ADELANTE', 'ATRÁS', 'IZQUIERDA', 'DERECHA', 'PARAR', 'PIE A', 'PIE B', 'CÁMARA', 'RADAR', 'ANTENA', 'MAPA', 'META', 'CARGA', 'AUTO', 'MANUAL', 'SIN RUTA', 'CHOQUE', 'CAÍDA', 'PRUEBA', 'SILENCIO'],
    lit: { 4: 'amber', 7: 'green', 9: 'green', 10: 'white', 12: 'white', 14: 'white', 15: 'red' },
    switches: ['CÁMARA', 'RADAR', 'ANTENA', 'PIES', 'BOCINA', 'LUZ'],
    knobs: ['RAPIDEZ', 'GIRO'],
    guard: 'ANDAR',
  },
};
const LIGHT_COLORS = { green: '#46c76e', amber: '#f2a93b', red: '#e8452f', white: '#dfe9e6' };

const lightPlaces = BOARDS.energy.lights.map((_, i) => ({
  x: LIGHTS.x + ((i % LIGHTS.columns) - 2) * LIGHTS.stepX,
  y: LIGHTS.y + (1.5 - Math.floor(i / LIGHTS.columns)) * LIGHTS.stepY,
  width: LIGHTS.width,
  height: LIGHTS.height,
}));
const switchPlaces = Array.from({ length: 6 }, (_, i) => SWITCHES.x + (i - 2.5) * SWITCHES.step);
const knobPlaces = [0, 1].map((i) => KNOBS.x + (i - 0.5) * KNOBS.step);

// Draws in meters: "rect" from its middle, and "write" with the height of the letters.
function createPen(context) {
  const toX = (x) => (x + BOARD.width / 2) * PIXELS;
  const toY = (y) => (BOARD.height / 2 - y) * PIXELS;
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  return {
    toX,
    toY,
    rect(color, x, y, width, height) {
      context.fillStyle = color;
      context.fillRect(toX(x - width / 2), toY(y + height / 2), width * PIXELS, height * PIXELS);
    },
    frame(color, x, y, width, height, line = 2) {
      context.strokeStyle = color;
      context.lineWidth = line;
      context.beginPath();
      context.roundRect(toX(x - width / 2), toY(y + height / 2), width * PIXELS, height * PIXELS, 8);
      context.stroke();
    },
    write(text, color, x, y, size, width) {
      context.fillStyle = color;
      context.font = `600 ${size * PIXELS}px ${FONT}`;
      context.fillText(text, toX(x), toY(y) + size * PIXELS * 0.06, width * PIXELS);
    },
  };
}

// "isLight" draws only what shines, on black. The material adds it to the other drawing.
function drawBoard(context, { display, lights, lit, switches, knobs, guard, paint = '#465159' }, isLight) {
  const { toX, toY, rect, frame, write } = createPen(context);
  rect(isLight ? '#000000' : paint, 0, 0, BOARD.width, BOARD.height);
  const ink = isLight ? '#4a4f4e' : '#e3e6e0'; // the letters on the metal shine a little

  if (!isLight) {
    addWear(context, BOARD.width * PIXELS, BOARD.height * PIXELS, createRandom(17), 0.6);
    for (const [x, width] of [[-0.475, 0.462], [0, 0.424], [0.475, 0.462]]) {
      frame('rgba(12, 15, 17, 0.8)', x, 0, width, 0.336, 4);
      frame('rgba(255, 255, 255, 0.22)', x + 0.0015, -0.0015, width, 0.336, 1.5);
    }
    rect('#101417', KEYBOARD.x, KEYBOARD.y, 14 * KEY + 0.014, 5 * KEY + 0.014);
  }

  // A thin screen over the keyboard
  rect(isLight ? '#03100f' : '#070a0b', 0, 0.105, 0.39, 0.062);
  if (isLight) {
    write(display, '#8be8d2', 0, 0.118, 0.0125, 0.36);
    for (let i = 0; i < 44; i++) rect(i < 31 ? '#4fc9ad' : '#12332e', -0.177 + i * 0.00823, 0.09, 0.0055, 0.012);
  }

  for (const { text, x, y, width, height, isLetter } of KEYS) {
    if (!isLight) {
      const color = text === 'Esc' ? '#a8512a' : isLetter || text === '' ? '#33393d' : '#4b5357';
      rect(color, x, y, width, height);
      rect('rgba(255, 255, 255, 0.07)', x, y + 0.001, width - 0.007, height - 0.007);
    }
    write(text, isLight ? '#8f9a96' : '#e9ebe6', x, y, isLetter ? 0.0125 : 0.0085, width - 0.008);
  }

  lights.forEach((text, i) => {
    const { x, y, width, height } = lightPlaces[i];
    const color = LIGHT_COLORS[lit[i]];
    if (!isLight) rect('#0f1315', x, y, width + 0.004, height + 0.004);
    rect(isLight ? (color ?? '#000000') : '#2a2f31', x, y, width - 0.006, height - 0.006);
    write(text, color ? '#101314' : isLight ? '#3f4443' : '#aeb5b1', x, y, 0.0125, width - 0.014);
  });

  switchPlaces.forEach((x, i) => {
    write(switches[i], ink, x, 0.143, 0.0105, SWITCHES.step - 0.008);
    write('SÍ', ink, x, 0.121, 0.0085, 0.03);
    write('NO', ink, x, 0.042, 0.0085, 0.03);
  });
  knobPlaces.forEach((x, i) => {
    write(knobs[i], ink, x, -0.118, 0.0105, 0.09);
    context.strokeStyle = ink;
    for (let mark = 0; mark <= 10; mark++) {
      const angle = Math.PI * (0.78 + 0.144 * mark);
      const [from, to] = [0.0285 * PIXELS, (mark % 5 ? 0.033 : 0.037) * PIXELS];
      context.lineWidth = mark % 5 ? 2 : 3.5;
      context.beginPath();
      context.moveTo(toX(x) + Math.cos(angle) * from, toY(KNOBS.y) + Math.sin(angle) * from);
      context.lineTo(toX(x) + Math.cos(angle) * to, toY(KNOBS.y) + Math.sin(angle) * to);
      context.stroke();
    }
  });
  write(guard, ink, GUARD.x, -0.118, 0.0105, 0.07);
  if (isLight) return;
  // Yellow and black lines around the switch that is dangerous
  context.save();
  context.beginPath();
  context.rect(toX(GUARD.x - 0.034), toY(GUARD.y + 0.048), 0.068 * PIXELS, 0.096 * PIXELS);
  context.clip();
  rect('#d9a11f', GUARD.x, GUARD.y, 0.07, 0.1);
  context.strokeStyle = '#14181a';
  context.lineWidth = 9;
  for (let i = -12; i < 14; i++) {
    context.beginPath();
    context.moveTo(toX(GUARD.x - 0.1) + i * 24, toY(GUARD.y - 0.06));
    context.lineTo(toX(GUARD.x + 0.02) + i * 24, toY(GUARD.y + 0.06));
    context.stroke();
  }
  context.restore();
  rect(paint, GUARD.x, GUARD.y, 0.05, 0.078);
}

// A key is narrower at the top. Its colors are the ones that the drawing has under it.
function createKey({ x, y, width, height }, depth, slope) {
  const geometry = new THREE.BoxGeometry(width, height, depth);
  const { position, uv } = geometry.attributes;
  for (let i = 0; i < position.count; i++) {
    const [fromX, fromY] = [position.getX(i), position.getY(i)];
    if (position.getZ(i) > 0) position.setXY(i, fromX - Math.sign(fromX) * slope, fromY - Math.sign(fromY) * slope);
    uv.setXY(i, (x + fromX) / BOARD.width + 0.5, (y + fromY) / BOARD.height + 0.5);
  }
  geometry.computeVertexNormals();
  return geometry.translate(x, y, depth / 2);
}

// Adds the board to "parent", looking to +z. Returns "setPower": from 0 (dark) to 1 (its lights are on).
export function addControlBoard({ add, box, materials }, parent, kind) {
  const [map, emissiveMap] = [false, true].map((isLight) => makeTexture(2048, 505, (context) => drawBoard(context, BOARDS[kind], isLight)));
  const face = new THREE.MeshStandardMaterial({ map, emissiveMap, emissive: 0xffffff, emissiveIntensity: 0, roughness: 0.55, metalness: 0.25 });
  const { steel, dark, enamel } = materials;
  const red = new THREE.MeshStandardMaterial({ color: 0xb3261a, roughness: 0.35, metalness: 0.05 });

  add(new THREE.PlaneGeometry(BOARD.width, BOARD.height), face, [0, 0, 0.001], undefined, parent);
  const keys = [...KEYS.map((key) => createKey(key, 0.011, 0.0028)), ...lightPlaces.map((place) => createKey(place, 0.007, 0.002))];
  add(mergeGeometries(keys), face, [0, 0, 0.001], undefined, parent);

  const round = (top, bottom, length, sides, material, x, y, z, tilt = 0) =>
    add(new THREE.CylinderGeometry(top, bottom, length, sides), material, [x, y, z], [HALF_TURN + tilt, 0, 0], parent);
  switchPlaces.forEach((x, i) => {
    const tilt = i === 2 || i === 4 ? 0.42 : -0.42; // two of them are off
    round(0.0125, 0.0125, 0.003, 20, steel, x, SWITCHES.y, 0.002);
    round(0.0095, 0.0095, 0.007, 6, steel, x, SWITCHES.y, 0.006);
    round(0.0052, 0.0034, 0.032, 12, steel, x, SWITCHES.y - Math.sin(tilt) * 0.019, 0.007 + Math.cos(tilt) * 0.017, tilt);
  });
  knobPlaces.forEach((x, i) => {
    round(0.0245, 0.0255, 0.004, 32, steel, x, KNOBS.y, 0.003);
    round(0.017, 0.02, 0.022, 14, dark, x, KNOBS.y, 0.015);
    round(0.0135, 0.0135, 0.002, 28, steel, x, KNOBS.y, 0.0265);
    box([0.003, 0.017, 0.0025], enamel, [x + 0.0055 * (i ? 1 : -1), KNOBS.y + 0.0075, 0.0275], [0, 0, i ? -0.65 : 0.65], parent);
  });
  // A switch under a red cover, so nobody presses it by accident
  for (const side of [-1, 1]) box([0.004, 0.066, 0.03], red, [GUARD.x + side * 0.0185, GUARD.y, 0.015], undefined, parent);
  box([0.041, 0.056, 0.004], red, [GUARD.x, GUARD.y + 0.006, 0.031], [0.14, 0, 0], parent);
  box([0.041, 0.004, 0.02], red, [GUARD.x, GUARD.y - 0.031, 0.024], undefined, parent);
  for (const x of [-0.715, -0.235, 0.235, 0.715]) {
    for (const y of [-0.165, 0.165]) round(0.006, 0.006, 0.003, 12, steel, x, y, 0.002);
  }
  return { setPower: (value) => (face.emissiveIntensity = value) };
}
