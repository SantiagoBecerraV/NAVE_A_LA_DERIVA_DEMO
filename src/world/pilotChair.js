import * as THREE from 'three';
import { CHAIR, getRide, PILOT, STOPS } from './bridgePlan.js';

// The seat of the pilot. The player sits in it, and it goes by itself from one computer to the next one.
// It moves on rails: one to each computer and one to the table. In the middle there is a disc that turns.
const HALF_TURN = Math.PI / 2;
const EYES = { y: 1.27, z: -0.02 }; // of somebody who sits, from the place of the chair
const SIT_SECONDS = 1.9;
const DISC = 0.66; // radius, in meters

function addRails({ add, box, pipe, materials }, group) {
  const lay = (parent, length, middle) => {
    box([0.56, 0.008, length], materials.dark, [0, 0.027, middle], undefined, parent);
    for (const side of [-1, 1]) {
      box([0.045, 0.016, length], materials.steel, [side * 0.2, 0.034, middle], undefined, parent);
      box([0.012, 0.012, length], materials.rail, [side * 0.283, 0.028, middle], undefined, parent);
    }
    for (let z = middle - length / 2 + 0.08; z < middle + length / 2; z += 0.16) box([0.3, 0.006, 0.03], materials.steel, [0, 0.032, z], undefined, parent);
  };
  for (const { angle, distance } of STOPS.slice(0, -1)) {
    const rail = new THREE.Group();
    rail.position.set(PILOT.x, 0, PILOT.z);
    rail.rotation.y = -angle;
    group.add(rail);
    const end = distance + Math.sign(distance) * 0.5;
    const start = Math.sign(distance) * (DISC + 0.03);
    lay(rail, Math.abs(end - start), -(start + end) / 2);
    box([0.5, 0.09, 0.05], materials.orange, [0, 0.06, -end], undefined, rail); // it stops here
  }
  const disc = new THREE.Group();
  disc.userData.moves = true;
  disc.position.set(PILOT.x, 0, PILOT.z);
  group.add(disc);
  add(new THREE.CylinderGeometry(DISC, DISC, 0.02, 64), materials.shell, [0, 0.012, 0], undefined, disc);
  add(new THREE.TorusGeometry(DISC, 0.012, 8, 72), materials.rail, [0, 0.022, 0], [HALF_TURN, 0, 0], disc);
  lay(disc, DISC * 1.8, 0);
  for (let i = 0; i < 12; i++) {
    const angle = ((i + 0.5) / 12) * Math.PI * 2;
    if (Math.abs(Math.sin(angle)) > 0.6) pipe(0.012, 0.006, materials.steel, [Math.sin(angle) * 0.58, 0.026, Math.cos(angle) * 0.58], undefined, disc);
  }
  return disc;
}

// A hard shell, cushions of cloth, belts and a stick at each arm
function addChair({ add, box, pipe, cover, materials }, group) {
  const chair = new THREE.Group();
  chair.userData.moves = true;
  group.add(chair);
  // It moves on two rails, over a thick foot.
  for (const side of [-1, 1]) box([0.05, 0.04, 0.95], materials.steel, [side * 0.2, 0.035, 0.06], undefined, chair);
  box([0.52, 0.07, 0.5], materials.dark, [0, 0.085, 0.06], undefined, chair);
  add(new THREE.CylinderGeometry(0.17, 0.24, 0.24, 28), materials.rubber, [0, 0.23, 0.06], undefined, chair);
  for (let i = 0; i < 4; i++) add(new THREE.TorusGeometry(0.235 - i * 0.017, 0.013, 8, 32), materials.rubber, [0, 0.14 + i * 0.06, 0.06], [HALF_TURN, 0, 0], chair);
  box([0.66, 0.1, 0.62], materials.shell, [0, 0.385, 0.03], undefined, chair);
  cover([0.46, 0.13, 0.54], materials.fabric, [0, 0.475, -0.01], [0.06, 0, 0], chair, 0.055);
  for (const side of [-1, 1]) cover([0.13, 0.18, 0.56], materials.fabric, [side * 0.27, 0.49, -0.01], [0.06, 0, side * -0.3], chair, 0.055);

  // Everything of the back leans together.
  const back = new THREE.Group();
  back.position.set(0, 0.44, 0.3);
  back.rotation.x = 0.18;
  chair.add(back);
  const right = [[0.3, 0], [0.37, 0.3], [0.36, 0.55], [0.25, 0.74], [0.19, 0.84], [0.17, 0.99], [0.1, 1.05]];
  const shell = new THREE.Shape().moveTo(-0.3, 0).lineTo(0.3, 0);
  shell.splineThru([...right.slice(1), ...right.map(([x, y]) => [-x, y]).reverse()].map((point) => new THREE.Vector2(...point)));
  const hard = new THREE.ExtrudeGeometry(shell, { depth: 0.06, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 3, curveSegments: 40 });
  add(hard, materials.shell, [0, 0, 0.05], undefined, back);
  box([0.34, 0.5, 0.03], materials.dark, [0, 0.38, 0.135], undefined, back);
  for (let i = 0; i < 6; i++) box([0.26, 0.018, 0.012], materials.rubber, [0, 0.24 + i * 0.045, 0.153], undefined, back);
  for (const y of [0.17, 0.32, 0.47, 0.62]) cover([0.4, 0.145, 0.11], materials.fabric, [0, y, 0.015], undefined, back, 0.045);
  for (const side of [-1, 1]) cover([0.13, 0.58, 0.17], materials.fabric, [side * 0.26, 0.36, -0.005], [0, side * 0.4, 0], back, 0.055);
  cover([0.3, 0.19, 0.11], materials.fabric, [0, 0.89, 0.015], undefined, back, 0.045);
  const belt = new THREE.MeshStandardMaterial({ color: 0xb4511c, roughness: 0.9 });
  for (const side of [-1, 1]) {
    box([0.05, 0.6, 0.008], belt, [side * 0.1, 0.4, -0.044], [0, 0, side * 0.09], back);
    box([0.064, 0.034, 0.014], materials.steel, [side * 0.106, 0.45, -0.049], [0, 0, side * 0.09], back);
  }
  pipe(0.036, 0.024, materials.steel, [0, 0.11, -0.05], [HALF_TURN, 0, 0], back);
  for (const side of [-1, 1]) {
    box([0.06, 0.3, 0.09], materials.dark, [side * 0.39, 0.52, 0.16], undefined, chair);
    box([0.085, 0.05, 0.46], materials.dark, [side * 0.42, 0.65, -0.03], undefined, chair);
    cover([0.075, 0.03, 0.26], materials.rubber, [side * 0.42, 0.685, 0.05], undefined, chair, 0.012);
    pipe(0.024, 0.02, materials.rubber, [side * 0.42, 0.685, -0.17], undefined, chair);
    add(new THREE.CapsuleGeometry(0.017, 0.07, 6, 12), materials.rubber, [side * 0.42, 0.745, -0.175], [-0.2, 0, 0], chair);
    pipe(0.006, 0.01, belt, [side * 0.42, 0.795, -0.187], [-0.2, 0, 0], chair);
  }
  return chair;
}

const angles = new THREE.Euler(0, 0, 0, 'YXZ');
const getSmooth = (value) => THREE.MathUtils.smoothstep(value, 0, 1);

// Turns the head this many radians. It adds to what the mouse does, so the player can always look around.
function turnHead(camera, yaw, pitch) {
  angles.setFromQuaternion(camera.quaternion);
  angles.set(THREE.MathUtils.clamp(angles.x + pitch, -HALF_TURN, HALF_TURN), angles.y + yaw, 0);
  camera.quaternion.setFromEuler(angles);
}

// How much the head has to turn to look to the front of the chair, or a little up
function getHeadTurn(camera, chair, look = 0) {
  angles.setFromQuaternion(camera.quaternion);
  const yaw = chair.rotation.y - angles.y;
  return { yaw: Math.atan2(Math.sin(yaw), Math.cos(yaw)), pitch: look - angles.x };
}

export function createPilotChair(builder, group, startZ, play) {
  const disc = addRails(builder, group);
  const chair = addChair(builder, group);
  let stop = 0; // where it is: 0 is beside the table, then the three computers, and the last one is the middle
  let sitting = null; // while the player sits down
  let ride = null; // while it moves, or waits to move
  let isTaken = false;

  function setPlace({ x, z, angle }) {
    chair.position.set(x, 0, z);
    chair.rotation.y = -angle;
    disc.rotation.y = -angle;
  }
  const getEyes = () => new THREE.Vector3(0, EYES.y, EYES.z).applyEuler(chair.rotation).add(chair.position).add(new THREE.Vector3(0, 0, startZ));
  setPlace(getRide(0, 0).getPlace(0));

  // "wait" are the seconds before it moves, to see what the repair does.
  function goTo(next, wait = 0) {
    ride = { ...getRide(stop, next), next, time: -wait, step: -1, head: null };
  }

  function sitDown(seconds, camera) {
    const before = getSmooth(sitting.progress);
    sitting.progress = Math.min(1, sitting.progress + seconds / SIT_SECONDS);
    const after = getSmooth(sitting.progress);
    camera.position.copy(sitting.path.getPoint(after));
    turnHead(camera, sitting.head.yaw * (after - before), sitting.head.pitch * (after - before));
    if (sitting.progress < 1) return;
    sitting = null;
    play('sit');
    goTo(1, 0.5);
  }

  function move(seconds, camera) {
    const before = Math.max(0, ride.time);
    ride.time = Math.min(ride.duration, ride.time + seconds);
    if (ride.time <= 0) return false;
    ride.head ??= getHeadTurn(camera, chair, STOPS[ride.next].look);
    const step = ride.getStep(ride.time);
    if (step !== ride.step) play('chairMoves', ride.steps[step].seconds);
    ride.step = step;

    const from = chair.rotation.y;
    setPlace(ride.getPlace(ride.time));
    const share = getSmooth(ride.time / ride.duration) - getSmooth(before / ride.duration);
    turnHead(camera, chair.rotation.y - from + ride.head.yaw * share, ride.head.pitch * share);
    camera.position.copy(getEyes());
    if (ride.time < ride.duration) return true;
    stop = ride.next;
    ride = null;
    play('chairStops');
    return true;
  }

  return {
    place: { x: CHAIR.x, z: startZ + CHAIR.z },
    isTaken: () => isTaken,
    // True when it is in front of a computer, so the player can use it.
    isReady: () => isTaken && !sitting && !ride,
    goTo,
    sit(camera) {
      isTaken = true;
      const from = camera.position.clone();
      const eyes = getEyes();
      // From behind, the player goes around the back of the chair.
      const side = from.x < eyes.x ? -1 : 1;
      const isBehind = from.z > eyes.z - 0.2;
      const beside = new THREE.Vector3(eyes.x + side * 0.72, 1.58, eyes.z - 0.12);
      sitting = { progress: 0, path: new THREE.CatmullRomCurve3(isBehind ? [from, beside, eyes] : [from, eyes]), head: getHeadTurn(camera, chair) };
    },
    // Moves the camera with the chair. Returns true if the chair moved.
    update(seconds, camera) {
      if (sitting) sitDown(seconds, camera);
      else if (ride) return move(seconds, camera);
      return false;
    },
  };
}
