// Pure math only (no Three.js), so it is easy to test.
// Distances are in meters. On the floor, x is left/right and z is back/front.

export const PLAYER_RADIUS = 0.35;
export const WALK_SPEED = 3.5; // meters per second
export const RUN_SPEED = 5.2;
const RUN_SECONDS = 3; // with all the energy
const REST_SECONDS = 6; // to get all the energy back
const RESTED = 0.35; // a tired player needs this much energy to run again

export function createStamina() {
  return { energy: 1, isTired: false }; // energy goes from 0 to 1
}

// Uses or gets back energy. Returns true if the player can run now.
export function updateStamina(stamina, wantsToRun, seconds) {
  const isRunning = wantsToRun && !stamina.isTired;
  const change = isRunning ? -seconds / RUN_SECONDS : seconds / REST_SECONDS;
  stamina.energy = Math.min(1, Math.max(0, stamina.energy + change));
  if (stamina.energy === 0) stamina.isTired = true;
  if (stamina.energy >= RESTED) stamina.isTired = false;
  return isRunning;
}

// Turns the pressed keys into a direction, relative to where the player looks.
export function getWalkDirection(keys, yaw) {
  const forward = Number(keys.has('KeyW')) - Number(keys.has('KeyS'));
  const right = Number(keys.has('KeyD')) - Number(keys.has('KeyA'));
  const length = Math.hypot(forward, right);
  if (length === 0) return { x: 0, z: 0 };

  // Dividing by length keeps diagonal walking at normal speed.
  return {
    x: (right * Math.cos(yaw) - forward * Math.sin(yaw)) / length,
    z: (-right * Math.sin(yaw) - forward * Math.cos(yaw)) / length,
  };
}

// True when the player is close to the target and looking towards it.
export function canUse(position, yaw, target) {
  const x = target.x - position.x;
  const z = target.z - position.z;
  const distance = Math.hypot(x, z);
  const facing = (-Math.sin(yaw) * x - Math.cos(yaw) * z) / distance; // 1 = straight ahead
  return distance < 2 && facing > 0.7;
}

function touchesBox(x, z, box) {
  return (
    x > box.minX - PLAYER_RADIUS &&
    x < box.maxX + PLAYER_RADIUS &&
    z > box.minZ - PLAYER_RADIUS &&
    z < box.maxZ + PLAYER_RADIUS
  );
}

const isRound = (obstacle) => 'radius' in obstacle;

// The point of a line that is closest to the player. A circle is a line without length.
function getClosest({ x, z, toX = x, toZ = z }, playerX, playerZ) {
  const lengthX = toX - x;
  const lengthZ = toZ - z;
  const progress = ((playerX - x) * lengthX + (playerZ - z) * lengthZ) / (lengthX ** 2 + lengthZ ** 2 || 1);
  const place = Math.min(1, Math.max(0, progress));
  return { x: x + lengthX * place, z: z + lengthZ * place };
}

// An obstacle is a box, a circle (x, z and radius) or a line in any direction (also with toX and toZ).
export function movePlayer(position, step, obstacles) {
  const isFree = (x, z) => !obstacles.some((obstacle) => !isRound(obstacle) && touchesBox(x, z, obstacle));

  // Checks each axis separately, so the player slides along walls.
  let { x, z } = position;
  if (isFree(x + step.x, z)) x += step.x;
  if (isFree(x, z + step.z)) z += step.z;

  // Circles and lines push the player out to their edge, so the player goes around them.
  for (const obstacle of obstacles.filter(isRound)) {
    const reach = obstacle.radius + PLAYER_RADIUS;
    const closest = getClosest(obstacle, x, z);
    const distance = Math.hypot(x - closest.x, z - closest.z);
    if (distance >= reach) continue;
    x = closest.x + ((x - closest.x) * reach) / distance;
    z = closest.z + ((z - closest.z) * reach) / distance;
    if (!isFree(x, z)) return position;
  }
  return { x, z };
}
