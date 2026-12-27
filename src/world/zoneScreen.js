import { FONT, makeTexture } from './textures.js';

// The screens of levels 2 and 3. The ones of the reactor look like the drawings of a control room, and the ones of the
// workshop like the plan of a machine. Each one draws what its computer repairs.
const ZONES = {
  reactor: { background: '#04211c', line: '#8df2d2' },
  workshop: { background: '#0f3b68', line: '#e4f2ff' },
};
const STATES = {
  off: { color: '#6d7f86', status: 'Sin energía', action: '' },
  broken: { color: '#ffb02e', status: 'Avería', action: 'Pulsa E para reparar' },
  repaired: { color: '#7ee08a', status: 'Reparado', action: 'Funciona' },
};

// Each drawing uses a space of 330 x 380. The color of the lines is ready. "color" says how the machine is.
const DRAWINGS = {
  // Five rods. The last one is out of its place.
  rods(context, color, isRepaired) {
    context.strokeRect(0, 320, 330, 50);
    for (let i = 0; i < 5; i++) {
      const isLast = i === 4;
      context.strokeStyle = context.fillStyle = isLast ? color : context.strokeStyle;
      const y = isLast && !isRepaired ? 0 : 80;
      context.strokeRect(12 + i * 66, y, 40, 240);
      context.fillRect(22 + i * 66, y + 24, 20, 192);
    }
  },
  // The energy of each rod. Without the repair, nobody knows it.
  meter(context, color, isRepaired) {
    context.beginPath();
    context.moveTo(0, 0);
    context.lineTo(0, 370);
    context.lineTo(330, 370);
    context.stroke();
    context.strokeStyle = context.fillStyle = color;
    [190, 300, 240, 330, 210].forEach((height, i) => {
      if (isRepaired) context.fillRect(20 + i * 62, 370 - height, 44, height);
      else context.strokeRect(20 + i * 62, 370 - height, 44, height);
    });
  },
  // A thermometer, and the cold water
  cooling(context, color, isRepaired) {
    for (let i = 0; i < 3; i++) {
      context.beginPath();
      for (let x = 0; x <= 170; x += 5) context.lineTo(160 + x, 100 + i * 90 + Math.sin(x / 14) * 18);
      context.stroke();
    }
    context.beginPath();
    context.roundRect(30, 0, 70, 300, 35);
    context.stroke();
    context.strokeStyle = context.fillStyle = color;
    const top = isRepaired ? 200 : 40;
    context.fillRect(52, top, 26, 300 - top);
    context.beginPath();
    context.arc(65, 320, 50, 0, Math.PI * 2);
    context.fill();
  },
  // How much energy the battery has
  battery(context, color, isRepaired) {
    context.strokeRect(60, 40, 210, 330);
    context.strokeRect(120, 6, 90, 34);
    context.fillStyle = color;
    for (let i = 0; i < 5; i++) if (isRepaired || i === 0) context.fillRect(80, 306 - i * 62, 170, 46);
  },
  // An arm with its hand, and the force that it makes
  arms(context, color, isRepaired) {
    context.beginPath();
    context.moveTo(30, 370);
    context.lineTo(70, 200);
    context.lineTo(190, 130);
    context.stroke();
    for (const [x, y, size] of [[30, 356, 22], [70, 200, 26], [196, 126, 22]]) {
      context.beginPath();
      context.arc(x, y, size, 0, Math.PI * 2);
      context.stroke();
    }
    context.strokeStyle = context.fillStyle = color;
    const open = isRepaired ? 34 : 74;
    for (const side of [-1, 1]) {
      context.beginPath();
      context.moveTo(216, 126);
      context.lineTo(258, 126 + side * open);
      context.lineTo(318, 126 + side * open * 0.6);
      context.stroke();
    }
    for (let i = 0; i < 5; i++) {
      context.strokeRect(150 + i * 36, 330 - i * 16, 24, 40 + i * 16);
      if (isRepaired || i === 0) context.fillRect(150 + i * 36, 330 - i * 16, 24, 40 + i * 16);
    }
  },
  // The floor of the workshop from above, with the way of the robot
  route(context, color, isRepaired) {
    context.globalAlpha *= 0.35;
    for (let i = 0; i <= 5; i++) {
      context.strokeRect(i * 66, 20, 0, 330);
      context.strokeRect(0, 20 + i * 66, 330, 0);
    }
    context.globalAlpha /= 0.35;
    context.strokeRect(8, 292, 50, 50); // the robot
    context.strokeStyle = context.fillStyle = color;
    context.setLineDash(isRepaired ? [] : [20, 16]);
    context.lineWidth = 12;
    context.beginPath();
    for (const point of [[33, 280], [33, 185], [165, 185], [165, 53], [270, 53]]) context.lineTo(...point);
    context.stroke();
    context.setLineDash([]);
    context.beginPath();
    for (const point of [[262, 20], [318, 53], [262, 86]]) context.lineTo(...point);
    context.fill();
  },
};

export function createZoneScreenTexture(zone, kind, title, state) {
  const { background, line } = ZONES[zone];
  const { color, status, action } = STATES[state];
  return makeTexture(960, 600, (context, width, height) => {
    const isPlan = zone === 'workshop';
    context.fillStyle = state === 'off' ? '#0a1416' : background;
    context.fillRect(0, 0, width, height);
    context.strokeStyle = context.fillStyle = line;
    context.globalAlpha = state === 'off' ? 0.06 : 0.13;
    for (let i = 0; i <= width; i += isPlan ? 40 : 80) context.fillRect(i, 0, 2, height);
    for (let i = 0; i <= height; i += isPlan ? 40 : 80) context.fillRect(0, i, width, 2);
    context.globalAlpha = state === 'off' ? 0.3 : 1;
    context.lineWidth = isPlan ? 5 : 8;
    context.strokeRect(18, 18, width - 36, height - 36);
    context.textBaseline = 'middle';

    // The state is a strip at the top in the reactor, and a stamp in the workshop.
    context.fillStyle = context.strokeStyle = color;
    context.font = `600 60px ${FONT}`;
    if (isPlan) {
      context.strokeRect(440, 56, 450, 92);
      context.fillText(status, 470, 105);
    } else {
      context.fillRect(18, 18, width - 36, 96);
      context.fillStyle = background;
      context.fillText(status, 52, 70);
    }
    context.fillStyle = line;
    context.font = `600 82px ${FONT}`;
    // One word in each line, so it is easy to read from far.
    const textX = isPlan ? 440 : 52;
    title.split(' ').forEach((word, i) => context.fillText(word, textX, (isPlan ? 232 : 206) + i * 90, isPlan ? 460 : 470));
    context.fillStyle = color;
    context.font = `400 50px ${FONT}`;
    context.fillText(action, textX, 520, 460);

    context.save();
    context.translate(isPlan ? 64 : 570, isPlan ? 108 : 154);
    context.lineJoin = 'round';
    context.strokeStyle = context.fillStyle = line;
    DRAWINGS[kind](context, color, state === 'repaired');
    context.restore();
  });
}
