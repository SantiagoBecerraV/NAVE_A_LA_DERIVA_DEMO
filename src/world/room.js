import * as THREE from 'three';

const WIDTH = 10;
const DEPTH = 12;
const HEIGHT = 3.2;
const WALL = 0.3;
const DOOR_WIDTH = 2;
const DOOR_HEIGHT = 2.4;
const HALLWAY = 3;
const DOOR_SECONDS = 1.5;
const RED = 0xff3b30;
const GREEN = 0x34c759;

export const START_POSITION = { x: 0, z: 4 };
// In the order the player repairs them: lights, alarm and door.
export const TERMINAL_POSITIONS = [
  { x: -1.8, z: 1 },
  { x: -2.5, z: -5.4 },
  { x: 2.5, z: -5.4 },
];
// Past this point the player has left the room through the door.
export const EXIT_Z = -DEPTH / 2 - WALL - HALLWAY / 2;

function setLightColor(light, color) {
  light.mesh.material.color.set(color);
  light.mesh.material.emissive.set(color);
}

// Builds the room. Returns the boxes the player cannot walk through and the parts that react to repairs.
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

    const box = {
      minX: x - width / 2,
      maxX: x + width / 2,
      minZ: z - depth / 2,
      maxZ: z + depth / 2,
    };
    if (solid) colliders.push(box);
    return { mesh, box };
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
  addBox({ size: [WIDTH, HEIGHT, WALL], position: [0, HEIGHT / 2, wallZ], color: 0x5c6f82 });
  addBox({ size: [WALL, HEIGHT, DEPTH], position: [-wallX, HEIGHT / 2, 0], color: 0x4d5f71 });
  addBox({ size: [WALL, HEIGHT, DEPTH], position: [wallX, HEIGHT / 2, 0], color: 0x4d5f71 });

  // Front wall, with a gap for the door
  const sideWidth = (WIDTH - DOOR_WIDTH) / 2;
  const sideX = (DOOR_WIDTH + sideWidth) / 2;
  const topHeight = HEIGHT - DOOR_HEIGHT;
  addBox({ size: [sideWidth, HEIGHT, WALL], position: [-sideX, HEIGHT / 2, -wallZ], color: 0x5c6f82 });
  addBox({ size: [sideWidth, HEIGHT, WALL], position: [sideX, HEIGHT / 2, -wallZ], color: 0x5c6f82 });
  addBox({
    size: [DOOR_WIDTH, topHeight, WALL],
    position: [0, HEIGHT - topHeight / 2, -wallZ],
    color: 0x5c6f82,
    solid: false,
  });

  // Hallway behind the door
  const hallwayZ = EXIT_Z;
  const floorDepth = HALLWAY + WALL;
  const floorZ = hallwayZ + WALL / 2;
  const hallwayWallX = DOOR_WIDTH / 2 + WALL / 2;
  addBox({ size: [DOOR_WIDTH, 0.2, floorDepth], position: [0, -0.1, floorZ], color: 0x3a4654, solid: false });
  addBox({ size: [DOOR_WIDTH, 0.2, HALLWAY], position: [0, DOOR_HEIGHT + 0.1, hallwayZ], color: 0x2a3440, solid: false });
  addBox({ size: [WALL, DOOR_HEIGHT, HALLWAY], position: [-hallwayWallX, DOOR_HEIGHT / 2, hallwayZ], color: 0x4d5f71 });
  addBox({ size: [WALL, DOOR_HEIGHT, HALLWAY], position: [hallwayWallX, DOOR_HEIGHT / 2, hallwayZ], color: 0x4d5f71 });
  addBox({
    size: [DOOR_WIDTH, DOOR_HEIGHT, WALL],
    position: [0, DOOR_HEIGHT / 2, hallwayZ - HALLWAY / 2 - WALL / 2],
    color: 0x5c6f82,
  });

  // The door slides into the wall. Its light is red when locked and green when open.
  const panel = addBox({
    size: [DOOR_WIDTH, DOOR_HEIGHT, 0.2],
    position: [0, DOOR_HEIGHT / 2, -wallZ],
    color: 0x9a5a32,
  });
  // Level with the wall, so the player does not get caught in the door frame.
  panel.box.maxZ = -DEPTH / 2;
  const light = addBox({
    size: [DOOR_WIDTH, 0.1, 0.1],
    position: [0, 2.6, -5.95],
    color: RED,
    solid: false,
    glow: 1,
  });
  let isOpening = false;

  const door = {
    isOpen: () => panel.mesh.position.x === DOOR_WIDTH,
    open() {
      isOpening = true;
      setLightColor(light, GREEN);
    },
    update(seconds) {
      if (!isOpening || door.isOpen()) return;
      const next = panel.mesh.position.x + (DOOR_WIDTH / DOOR_SECONDS) * seconds;
      panel.mesh.position.x = Math.min(next, DOOR_WIDTH);
      // The way is free only when the door is fully open.
      if (next >= DOOR_WIDTH) colliders.splice(colliders.indexOf(panel.box), 1);
    },
  };

  // Terminals. A screen without power is dark.
  const screens = TERMINAL_POSITIONS.map(({ x, z }) => {
    addBox({ size: [0.9, 1.1, 0.6], position: [x, 0.55, z], color: 0x26313d });
    return addBox({ size: [0.8, 0.5, 0.08], position: [x, 1.4, z], color: 0x10181f, solid: false, glow: 0.6 });
  });

  // Alarm light above its terminal
  const alarm = addBox({
    size: [0.6, 0.3, 0.2],
    position: [TERMINAL_POSITIONS[1].x, 2.5, -5.9],
    color: RED,
    solid: false,
    glow: 1,
  });
  const alarmGlow = new THREE.PointLight(RED, 8);
  alarmGlow.position.set(TERMINAL_POSITIONS[1].x, 2.5, -5.4);
  scene.add(alarmGlow);

  // Crates
  addBox({ size: [1.2, 1.2, 1.2], position: [-3.5, 0.6, -1], color: 0x8a7550 });
  addBox({ size: [1, 1, 1], position: [3.8, 0.5, 2], color: 0x8a7550 });

  // The room starts almost dark, but the player can still see the walls.
  const ambient = new THREE.HemisphereLight(0xcfe3ff, 0x2a2f38, 0.35);
  scene.add(ambient);
  const lamp = new THREE.PointLight(0xffffff, 0);
  lamp.position.set(0, HEIGHT - 0.4, 0);
  scene.add(lamp);

  return {
    colliders,
    door,
    powerTerminal: (index) => setLightColor(screens[index], 0x35d0ba),
    turnOnLights() {
      ambient.intensity = 1.8;
      lamp.intensity = 30;
    },
    calmAlarm() {
      setLightColor(alarm, GREEN);
      alarmGlow.color.set(GREEN);
    },
  };
}
