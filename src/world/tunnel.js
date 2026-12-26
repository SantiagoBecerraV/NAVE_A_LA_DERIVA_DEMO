import * as THREE from 'three';

const SECTION = 0.25; // meters between two sections of a tunnel with bends

const mirror = ([x, y]) => [-x, y];
const ease = (value) => (1 - Math.cos(Math.PI * Math.min(1, Math.max(0, value)))) / 2;

// How many meters to the right the middle of the tunnel is. Depth is the distance from its entry.
// A bend goes to the side from "out", and comes back from "back". Each turn takes "length" meters.
function getSide(depth, bend) {
  if (!bend) return 0;
  return bend.size * (ease((depth - bend.out) / bend.length) - ease((depth - bend.back) / bend.length));
}

// A point of the ship from its place in the tunnel: x goes from the middle to the right.
export function getPlace(depth, x, { startZ, bend }) {
  const slope = (getSide(depth + 0.01, bend) - getSide(depth - 0.01, bend)) / 0.02;
  const turn = Math.atan(-slope);
  return { x: getSide(depth, bend) + Math.cos(turn) * x, z: startZ - depth - Math.sin(turn) * x, turn };
}

// The two walls, as lines that the player cannot cross.
export function getWalls(tunnel) {
  const count = tunnel.bend ? Math.ceil(tunnel.length / (SECTION * 2)) : 1;
  return [-1, 1].flatMap((side) =>
    Array.from({ length: count }, (_, i) => {
      const [from, to] = [i, i + 1].map((section) =>
        getPlace((section / count) * tunnel.length, side * tunnel.walkWidth, tunnel),
      );
      return { x: from.x, z: from.z, toX: to.x, toZ: to.z, radius: 0 };
    }),
  );
}

// Draws a tunnel. "outline" has the corners of its right half, from the floor to the ceiling.
export function createTunnel({ add, materials }, tunnel) {
  const { length, outline, bend } = tunnel;

  // Moves a line along the tunnel. Its points go around the tunnel like this: floor, right, ceiling, left.
  function sweep(points, material, from = 0, to = length) {
    const count = bend ? Math.ceil((to - from) / SECTION) : 1;
    const [position, normal, uv, index] = [[], [], [], []];
    let distance = 0; // along the points, for the texture
    points.slice(1).forEach(([toX, toY], i) => {
      const [fromX, fromY] = points[i];
      const width = Math.hypot(toX - fromX, toY - fromY);
      const [normalX, normalY] = [(fromY - toY) / width, (toX - fromX) / width];
      for (let section = 0; section <= count; section++) {
        const depth = from + ((to - from) * section) / count;
        const { turn } = getPlace(depth, 0, tunnel);
        const first = position.length / 3;
        for (const [x, y, across] of [[fromX, fromY, distance], [toX, toY, distance + width]]) {
          const place = getPlace(depth, x, tunnel);
          position.push(place.x, y, place.z);
          normal.push(Math.cos(turn) * normalX, normalY, -Math.sin(turn) * normalX);
          uv.push(depth, across);
        }
        if (section < count) index.push(first, first + 1, first + 3, first, first + 3, first + 2);
      }
      distance += width;
    });
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
    geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3));
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geometry.setIndex(index);
    return add(geometry, material, [0, 0, 0]);
  }

  return {
    sweep,
    // A pipe along the tunnel
    sweepPipe(x, y, radius, material, from, to) {
      const points = Array.from({ length: 9 }, (_, i) => {
        const angle = (-i / 8) * Math.PI * 2;
        return [x + Math.cos(angle) * radius, y + Math.sin(angle) * radius];
      });
      return sweep(points, material, from, to);
    },
    // Floor, walls and ceiling. A window opens one of the parts of the right wall.
    addShell({ floor, wall, ceiling }, window) {
      sweep([mirror(outline[0]), outline[0]], floor);
      sweep([outline.at(-1), mirror(outline.at(-1))], ceiling);
      outline.slice(1).forEach((corner, i) => {
        sweep([mirror(corner), mirror(outline[i])], wall);
        const right = [outline[i], corner];
        if (window?.part !== i) {
          sweep(right, wall);
          return;
        }
        sweep(right, wall, 0, window.from);
        sweep(right, wall, window.to, length);
      });
    },
    // An arch with the shape of the tunnel, a bit inside it
    addRib(depth, thickness, width, material) {
      const inside = outline.map(([x, y]) => [x - Math.sign(x) * thickness, Math.min(y, outline.at(-1)[1] - thickness)]);
      const right = outline.map(([x, y]) => [x + 0.02, y]);
      const points = [...right, ...right.map(mirror).reverse(), ...inside.map(mirror), ...inside.toReversed()];
      const shape = new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y)));
      const { x, z, turn } = getPlace(depth, 0, tunnel);
      const geometry = new THREE.ExtrudeGeometry(shape, { depth: width, bevelEnabled: false }).translate(0, 0, -width / 2);
      return add(geometry, material, [x, 0, z], [0, turn, 0]);
    },
    // A group at one place of the tunnel. Inside it, x goes to the right and z goes back to the entry.
    addPlace(parent, depth) {
      const { x, z, turn } = getPlace(depth, 0, tunnel);
      const place = new THREE.Group();
      place.position.set(x, 0, z);
      place.rotation.y = turn;
      parent.add(place);
      return place;
    },
  };
}
