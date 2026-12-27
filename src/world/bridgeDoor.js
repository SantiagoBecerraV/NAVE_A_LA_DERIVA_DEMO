import * as THREE from 'three';

// How the door of the bridge looks from inside: an arch of brass and blue, with a line of light around it.
// The other doors of the ship use the frame of airlock.js.
const HALF_TURN = Math.PI / 2;
const HALF_WIDTH = 1; // of the hole of the door
const HEIGHT = 2.4;

// The outline of an arch, from the floor on the left to the floor on the right
function getArch(halfWidth, height) {
  const round = Math.min(halfWidth, 0.9);
  const shape = new THREE.Shape().moveTo(-halfWidth, 0).lineTo(-halfWidth, height - round);
  shape.quadraticCurveTo(-halfWidth, height, -halfWidth + round, height);
  shape.lineTo(halfWidth - round, height);
  shape.quadraticCurveTo(halfWidth, height, halfWidth, height - round);
  return shape.lineTo(halfWidth, 0);
}

export const bridgeDoor = {
  colors: { closed: 0xffa13d, open: 0x9fe4ff },

  // Returns the light that shows if the door is open.
  addFrame({ add, lamp, materials }, z, side) {
    const turn = [0, side === 1 ? 0 : Math.PI, 0];
    const outer = getArch(1.62, 3.12).lineTo(HALF_WIDTH, 0).lineTo(HALF_WIDTH, HEIGHT).lineTo(-HALF_WIDTH, HEIGHT).lineTo(-HALF_WIDTH, 0);
    add(new THREE.ExtrudeGeometry(outer, { depth: 0.2, bevelEnabled: false, curveSegments: 12 }), materials.navy, [0, 0, z + side * 0.15], turn);
    const line = (halfWidth, height, radius, material, depth) => {
      const points = getArch(halfWidth, height).getPoints(12).map(({ x, y }) => new THREE.Vector3(x, y, 0));
      const path = new THREE.CurvePath();
      for (let i = 1; i < points.length; i++) path.add(new THREE.LineCurve3(points[i - 1], points[i]));
      return add(new THREE.TubeGeometry(path, 90, radius, 8), material, [0, 0, z + side * depth], turn);
    };
    line(1.62, 3.12, 0.07, materials.brass, 0.34);
    line(HALF_WIDTH + 0.03, HEIGHT + 0.03, 0.045, materials.brass, 0.36);
    const light = line(1.36, 2.82, 0.035, new THREE.MeshBasicMaterial(), 0.36);
    light.castShadow = false;

    // The sign of the ship over the door: a planet with a ring
    const front = z + side * 0.37;
    add(new THREE.CylinderGeometry(0.36, 0.36, 0.1, 40), materials.brass, [0, 3.1, front], [HALF_TURN, 0, 0]);
    add(new THREE.CylinderGeometry(0.31, 0.31, 0.12, 40), materials.navy, [0, 3.1, front], [HALF_TURN, 0, 0]);
    add(new THREE.SphereGeometry(0.14, 24, 16), materials.orange, [0, 3.1, front + side * 0.06]);
    add(new THREE.TorusGeometry(0.22, 0.018, 8, 40), materials.brass, [0, 3.1, front + side * 0.08], [1.2, 0.35, 0]);
    // Two lamps of the wall
    for (const x of [-1.36, 1.36]) lamp(new THREE.CapsuleGeometry(0.035, 0.5, 6, 12), 0xffe2b4, [x, 1.5, z + side * 0.4]);
    return light;
  },

  // One face of a leaf of the door. "half" is -1 for the left one and 1 for the right one.
  addFace({ add, box, materials }, leaf, half, face) {
    const z = face * 0.095;
    box([0.94, 2.32, 0.03], materials.navy, [0, 0, face * 0.09], undefined, leaf);
    for (const y of [-1.05, 1.05]) box([0.8, 0.04, 0.03], materials.brass, [0, y, z + face * 0.012], undefined, leaf);
    box([0.04, 2.1, 0.03], materials.brass, [half * 0.38, 0, z + face * 0.012], undefined, leaf);
    // Half of a circle in each leaf
    add(new THREE.TorusGeometry(0.34, 0.03, 8, 32, Math.PI), materials.brass, [-half * 0.48, 0.15, z + face * 0.015], [0, 0, half === 1 ? -HALF_TURN : HALF_TURN], leaf);
    add(new THREE.TorusGeometry(0.2, 0.018, 8, 32, Math.PI), materials.brass, [-half * 0.48, 0.15, z + face * 0.015], [0, 0, half === 1 ? -HALF_TURN : HALF_TURN], leaf);
  },
};
