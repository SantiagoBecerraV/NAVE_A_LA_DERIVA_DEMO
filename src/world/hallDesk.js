import * as THREE from 'three';
import { createChoiceTexture, createIconTexture } from './hallTextures.js';

// The desk of the last room, with the two choices of the player. It is one piece: wood in front, a metal top that
// leans to the player, and each button inside its own glass.
const HALF_TURN = Math.PI / 2;
export const DESK = { width: 3.1, depth: 0.62 };
const LEAN = 0.42; // radians
const RADIUS = 0.082; // of the buttons

// "buttons" are { x, z, text, detail, color }. Returns the parts that go down.
export function addHallDesk({ add, box, pipe, cover, materials }, group, buttons) {
  const { z } = buttons[0];
  const { width, depth } = DESK;
  const desk = new THREE.Group();
  desk.position.z = z;
  group.add(desk);

  box([width - 0.24, 0.1, depth - 0.2], materials.dark, [0, 0.05, -0.02], undefined, desk);
  const glow = new THREE.MeshBasicMaterial({ color: 0xffdcae });
  for (const side of [-1, 1]) box([width - 0.2, 0.012, 0.02], glow, [0, 0.112, side * (depth / 2 - 0.09)], undefined, desk);
  // Seen from the side, it is higher at the back. "size" is how much bigger it is than the middle part.
  const addBody = (material, x, thick, size) => {
    const [front, back] = [depth / 2 - 0.05 + size, -depth / 2 + 0.05 - size];
    const side = [[front, 0.12 - size * 2], [front, 0.71 + size], [back, 0.95 + size], [back, 0.12 - size * 2]];
    const shape = new THREE.Shape(side.map((point) => new THREE.Vector2(...point)));
    add(new THREE.ExtrudeGeometry(shape, { depth: thick, bevelEnabled: false }).rotateY(-HALF_TURN), material, [x + thick / 2, 0, 0], undefined, desk);
  };
  addBody(materials.rubber, 0, width - 0.02, 0);
  for (const side of [-1, 1]) addBody(materials.shell, side * (width / 2 + 0.012), 0.045, 0.045);
  // Narrow pieces of wood, in front and behind
  const count = Math.floor((width - 0.1) / 0.064);
  for (const [height, slatZ] of [[0.58, depth / 2 - 0.04], [0.8, -depth / 2 + 0.04]]) {
    for (let i = 0; i <= count; i++) {
      const x = -(width - 0.1) / 2 + (i * (width - 0.1)) / count;
      cover([height, 0.042, 0.026], materials.wood, [x, 0.13 + height / 2, slatZ], [0, 0, HALF_TURN], desk, 0.004);
    }
  }

  // The top. Everything on it is placed from its middle: x to the right, y up and z out of it.
  const top = new THREE.Group();
  top.position.set(0, 0.94, 0.02);
  top.rotation.x = LEAN - HALF_TURN;
  desk.add(top);
  box([width + 0.09, depth + 0.08, 0.06], materials.shell, [0, 0, -0.032], undefined, top);
  cover([width - 0.1, 0.05, 0.06], materials.wood, [0, -depth / 2 - 0.045, -0.03], undefined, top, 0.012);
  for (const side of [-1, 1]) for (const y of [-1, 1]) pipe(0.009, 0.004, materials.steel, [side * (width / 2 - 0.03), y * (depth / 2 - 0.02), 0], [HALF_TURN, 0, 0], top);

  // In the middle, a small sign of the station and the light that makes the big screen
  box([0.34, 0.4, 0.008], materials.rubber, [0, 0, 0.001], undefined, top);
  for (let i = 0; i < 9; i++) box([0.29, 0.012, 0.006], materials.steel, [0, -0.13 + i * 0.024, 0.006], undefined, top);
  add(new THREE.TorusGeometry(0.052, 0.008, 10, 36), materials.steel, [0, 0.135, 0.006], undefined, top);
  add(new THREE.SphereGeometry(0.05, 24, 10, 0, Math.PI * 2, 0, HALF_TURN).rotateX(HALF_TURN).scale(1, 1, 0.4), new THREE.MeshBasicMaterial({ color: 0x7fd8f2 }), [0, 0.135, 0.004], undefined, top);

  return buttons.map(({ x, text, detail, color }, i) => {
    const css = `#${new THREE.Color(color).getHexString()}`;
    const place = new THREE.Group();
    place.position.x = x;
    top.add(place);
    const glass = new THREE.MeshBasicMaterial({ map: createChoiceTexture(text, detail, css) });
    box([1.05, 0.47, 0.012], materials.steel, [0, 0, 0.002], undefined, place);
    add(new THREE.PlaneGeometry(1.024, 0.448), glass, [0, 0, 0.0085], undefined, place);
    // The button: a metal ring with screws, a ring of light and the part that moves
    const left = -0.288;
    add(new THREE.CylinderGeometry(0.118, 0.126, 0.02, 48).rotateX(HALF_TURN), materials.steel, [left, 0, 0.016], undefined, place);
    add(new THREE.TorusGeometry(0.096, 0.009, 12, 48), new THREE.MeshBasicMaterial({ color }), [left, 0, 0.027], undefined, place);
    add(new THREE.CylinderGeometry(0.09, 0.09, 0.012, 40).rotateX(HALF_TURN), materials.rubber, [left, 0, 0.022], undefined, place);
    for (let screw = 0; screw < 6; screw++) {
      const angle = (screw / 6) * Math.PI * 2;
      pipe(0.0045, 0.004, materials.dark, [left + Math.cos(angle) * 0.111, Math.sin(angle) * 0.111, 0.027], [HALF_TURN, 0, 0], place);
    }
    const button = new THREE.Group();
    button.userData.moves = true;
    button.position.set(left, 0, 0.03);
    place.add(button);
    const plastic = new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.25, roughness: 0.35 });
    const icon = createIconTexture(i === 0, css);
    const cap = new THREE.MeshStandardMaterial({ map: icon, emissiveMap: icon, emissive: 0xffffff, emissiveIntensity: 0.55, roughness: 0.3 });
    add(new THREE.CylinderGeometry(RADIUS - 0.004, RADIUS, 0.034, 48, 1, true).rotateX(HALF_TURN), plastic, [0, 0, 0], undefined, button);
    add(new THREE.CircleGeometry(RADIUS - 0.004, 48), cap, [0, 0, 0.017], undefined, button);
    return button;
  });
}
