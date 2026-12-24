import * as THREE from 'three';

const WIDTH = 10;
const DEPTH = 12;
const HEIGHT = 3.2;
const WALL = 0.3;

export const START_POSITION = { x: 0, z: 4 };

// Builds the room and returns the boxes the player cannot walk through.
export function createRoom(scene) {
  const colliders = [];

  function addBox({ size, position, color, solid = true, glow = 0 }) {
    const [width, height, depth] = size;
    const [x, y, z] = position;
    const mesh = new THREE.Mesh(
      new THREE.BoxGeometry(width, height, depth),
      new THREE.MeshStandardMaterial({
        color,
        emissive: color,
        emissiveIntensity: glow,
        roughness: 0.8,
      }),
    );
    mesh.position.set(x, y, z);
    scene.add(mesh);

    if (solid) {
      colliders.push({
        minX: x - width / 2,
        maxX: x + width / 2,
        minZ: z - depth / 2,
        maxZ: z + depth / 2,
      });
    }
  }

  // Floor and ceiling
  addBox({ size: [WIDTH, 0.2, DEPTH], position: [0, -0.1, 0], color: 0x3a4654, solid: false });
  addBox({ size: [WIDTH, 0.2, DEPTH], position: [0, HEIGHT + 0.1, 0], color: 0x2a3440, solid: false });
  const grid = new THREE.GridHelper(DEPTH, DEPTH, 0x5b6b7c, 0x4a5868);
  grid.scale.x = WIDTH / DEPTH;
  grid.position.y = 0.01;
  scene.add(grid);

  // Walls
  const wallX = WIDTH / 2 + WALL / 2;
  const wallZ = DEPTH / 2 + WALL / 2;
  addBox({ size: [WIDTH, HEIGHT, WALL], position: [0, HEIGHT / 2, -wallZ], color: 0x5c6f82 });
  addBox({ size: [WIDTH, HEIGHT, WALL], position: [0, HEIGHT / 2, wallZ], color: 0x5c6f82 });
  addBox({ size: [WALL, HEIGHT, DEPTH], position: [-wallX, HEIGHT / 2, 0], color: 0x4d5f71 });
  addBox({ size: [WALL, HEIGHT, DEPTH], position: [wallX, HEIGHT / 2, 0], color: 0x4d5f71 });

  // Locked door with a red light
  addBox({ size: [2, 2.4, 0.2], position: [0, 1.2, -5.9], color: 0x9a5a32 });
  addBox({ size: [2, 0.1, 0.2], position: [0, 2.6, -5.9], color: 0xff3b30, solid: false, glow: 1 });

  // Terminal next to the door
  addBox({ size: [0.9, 1.1, 0.6], position: [2.5, 0.55, -5.4], color: 0x26313d });
  addBox({ size: [0.8, 0.5, 0.08], position: [2.5, 1.4, -5.4], color: 0x35d0ba, solid: false, glow: 0.6 });

  // Crates
  addBox({ size: [1.2, 1.2, 1.2], position: [-3.5, 0.6, -1], color: 0x8a7550 });
  addBox({ size: [1, 1, 1], position: [3.8, 0.5, 2], color: 0x8a7550 });

  scene.add(new THREE.HemisphereLight(0xcfe3ff, 0x2a2f38, 1.8));
  const lamp = new THREE.PointLight(0xffffff, 30);
  lamp.position.set(0, HEIGHT - 0.4, 0);
  scene.add(lamp);

  return colliders;
}
