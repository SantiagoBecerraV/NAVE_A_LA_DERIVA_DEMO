import * as THREE from 'three';
import { createRobotTexture } from './hallTextures.js';

// The robot of the station. It flies with a ring of light under it, and moves its arms and its head.
const HALF_TURN = Math.PI / 2;
const SIZE = 0.23; // radius of its body, in meters

const createPart = (parent, position = [0, 0, 0]) => {
  const part = new THREE.Group();
  part.userData.moves = true;
  part.position.set(...position);
  parent.add(part);
  return part;
};

// An arm with a shoulder, an elbow and a hand of three fingers. Returns its two joints.
function addArm({ add, box, pipe, materials }, shell, body, side) {
  const { steel, dark, rubber, orange } = materials;
  const shoulder = createPart(body, [side * 0.27, -0.05, 0.02]);
  add(new THREE.SphereGeometry(0.036, 20, 14), steel, [0, 0, 0], undefined, shoulder);
  add(new THREE.CapsuleGeometry(0.024, 0.075, 6, 16), shell, [0, -0.08, 0], undefined, shoulder);
  pipe(0.026, 0.01, orange, [0, -0.055, 0], undefined, shoulder);
  pipe(0.013, 0.05, rubber, [0, -0.13, 0], undefined, shoulder);
  const elbow = createPart(shoulder, [0, -0.155, 0]);
  add(new THREE.CylinderGeometry(0.024, 0.024, 0.05, 18).rotateZ(HALF_TURN), steel, [0, 0, 0], undefined, elbow);
  add(new THREE.CylinderGeometry(0.014, 0.014, 0.056, 14).rotateZ(HALF_TURN), dark, [0, 0, 0], undefined, elbow);
  add(new THREE.CylinderGeometry(0.027, 0.02, 0.11, 18), shell, [0, -0.075, 0], undefined, elbow);
  pipe(0.02, 0.018, dark, [0, -0.138, 0], undefined, elbow);
  for (let i = 0; i < 3; i++) {
    const finger = new THREE.Group();
    finger.position.y = -0.147;
    finger.rotation.y = (i / 3) * Math.PI * 2;
    elbow.add(finger);
    box([0.011, 0.035, 0.012], steel, [0, -0.014, 0.017], [-0.45, 0, 0], finger);
    box([0.011, 0.032, 0.01], rubber, [0, -0.042, 0.02], [0.35, 0, 0], finger);
  }
  return { shoulder, elbow };
}

// Adds it at a place of the room. Returns its animation, that needs where the player is.
export function addHelper(builder, group, [x, y, z]) {
  const { add, box, pipe, materials } = builder;
  const { steel, dark, rubber, orange } = materials;
  const skin = createRobotTexture();
  const shell = new THREE.MeshStandardMaterial({ map: skin, bumpMap: skin, bumpScale: 1.2, roughness: 0.32, metalness: 0.08 });
  const visor = new THREE.MeshStandardMaterial({ color: 0x05080b, roughness: 0.08, metalness: 0.5 });
  const light = new THREE.MeshBasicMaterial({ color: 0x7fe9ff });
  const robot = createPart(group);

  // The front of the ball is the direction +z: a quarter of the drawing goes there.
  add(new THREE.SphereGeometry(SIZE, 56, 40), shell, [0, 0, 0], undefined, robot);
  add(new THREE.SphereGeometry(SIZE * 1.018, 48, 24, Math.PI * 0.2, Math.PI * 0.6, Math.PI * 0.29, Math.PI * 0.31), visor, [0, 0, 0], undefined, robot);
  // A thin edge around the face
  const edge = Array.from({ length: 65 }, (_, i) => {
    const angle = (i / 64) * Math.PI * 2;
    const round = (value) => Math.sign(value) * Math.abs(value) ** 0.45; // a rectangle with round corners
    const across = Math.PI * 0.5 - round(Math.cos(angle)) * Math.PI * 0.3;
    const down = Math.PI * 0.445 - round(Math.sin(angle)) * Math.PI * 0.155;
    return new THREE.Vector3(Math.cos(across) * Math.sin(down), Math.cos(down), Math.sin(across) * Math.sin(down)).multiplyScalar(SIZE * 1.012);
  });
  add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(edge, true), 96, 0.0065, 8, true), dark, [0, 0, 0], undefined, robot);

  const eyes = createPart(robot, [0, 0.045, 0]);
  for (const side of [-1, 1]) {
    const eye = new THREE.CapsuleGeometry(0.0165, 0.026, 6, 16).scale(1, 1, 0.3).translate(0, 0, SIZE * 1.022);
    add(eye, light, [0, 0, 0], [0, side * 0.29, 0], eyes);
  }
  // A camera and its lamp over the face
  pipe(0.017, 0.02, dark, [0, 0.192, 0.133], [HALF_TURN - 0.95, 0, 0], robot);
  pipe(0.011, 0.024, visor, [0, 0.194, 0.135], [HALF_TURN - 0.95, 0, 0], robot);

  // Ears with a fan, and the pack of the back
  const fans = [-1, 1].map((side) => {
    add(new THREE.CylinderGeometry(0.075, 0.09, 0.045, 36).rotateZ(side * -HALF_TURN), dark, [side * (SIZE - 0.005), 0.02, 0], undefined, robot);
    add(new THREE.TorusGeometry(0.071, 0.011, 10, 40).rotateY(HALF_TURN), orange, [side * (SIZE + 0.02), 0.02, 0], undefined, robot);
    const fan = createPart(robot, [side * (SIZE + 0.021), 0.02, 0]);
    for (let i = 0; i < 6; i++) box([0.004, 0.056, 0.017], steel, [0, Math.cos(i * 1.047) * 0.031, Math.sin(i * 1.047) * 0.031], [i * 1.047, 0.5, 0], fan);
    add(new THREE.SphereGeometry(0.014, 14, 10), steel, [0, 0, 0], undefined, fan);
    return fan;
  });
  box([0.2, 0.19, 0.07], dark, [0, -0.01, -SIZE - 0.005], undefined, robot);
  for (let i = 0; i < 6; i++) box([0.14, 0.008, 0.01], steel, [0, -0.06 + i * 0.022, -SIZE - 0.042], undefined, robot);
  for (const side of [-1, 1]) {
    const hose = [[0.07, 0.07, -SIZE - 0.02], [0.12, 0.14, -SIZE * 0.85], [0.11, 0.19, -0.08]].map(([hoseX, hoseY, hoseZ]) => new THREE.Vector3(side * hoseX, hoseY, hoseZ));
    add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(hose), 16, 0.009, 8), rubber, [0, 0, 0], undefined, robot);
  }
  pipe(0.022, 0.018, dark, [0.06, 0.222, -0.03], undefined, robot);
  pipe(0.0035, 0.15, steel, [0.06, 0.3, -0.03], undefined, robot);
  add(new THREE.SphereGeometry(0.0095, 12, 8), light, [0.06, 0.378, -0.03], undefined, robot);

  // Under it: a neck of rings and the engine, with its light
  for (const [radius, down] of [[0.115, 0.205], [0.1, 0.226], [0.085, 0.247]]) add(new THREE.CylinderGeometry(radius, radius - 0.008, 0.017, 32), down === 0.226 ? steel : dark, [0, -down, 0], undefined, robot);
  add(new THREE.CylinderGeometry(0.06, 0.082, 0.05, 32, 1, true), dark, [0, -0.28, 0], undefined, robot);
  add(new THREE.TorusGeometry(0.075, 0.007, 8, 36), light, [0, -0.304, 0], [HALF_TURN, 0, 0], robot);

  const arms = [-1, 1].map((side) => addArm(builder, shell, robot, side));

  return (time, player) => {
    robot.position.set(x, y + Math.sin(time * 1.6) * 0.05, z);
    // It looks at the player, wherever the player goes.
    robot.rotation.set(Math.sin(time * 0.7) * 0.05, Math.atan2(player.x - x, player.z - group.position.z - z), Math.sin(time * 1.1) * 0.05);
    eyes.scale.y = time % 3.7 < 0.13 ? 0.1 : 1;
    fans.forEach((fan) => (fan.rotation.x = time * 9));
    // It says hello every few seconds.
    const { smoothstep } = THREE.MathUtils;
    const moment = time % 8;
    const hello = smoothstep(moment, 0.4, 1) * (1 - smoothstep(moment, 3, 3.6));
    arms.forEach(({ shoulder, elbow }, i) => {
      const side = i ? 1 : -1;
      const up = i ? hello : 0;
      shoulder.rotation.set(-0.25 * (1 - up), 0, side * (0.22 + Math.sin(time * 1.3 + i) * 0.05 + up * 1.75));
      elbow.rotation.set(-0.7 * (1 - up), 0, side * up * (0.55 + Math.sin(time * 9) * 0.38));
    });
  };
}
