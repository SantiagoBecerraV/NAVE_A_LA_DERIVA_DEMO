// Pure math only (no Three.js), so it is easy to test.
// Distances are in meters. On the floor, x is left/right and z is back/front.

export const PLAYER_RADIUS = 0.35;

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

// Checks each axis separately, so the player slides along walls.
export function movePlayer(position, step, boxes) {
  let { x, z } = position;
  if (!boxes.some((box) => touchesBox(x + step.x, z, box))) x += step.x;
  if (!boxes.some((box) => touchesBox(x, z + step.z, box))) z += step.z;
  return { x, z };
}
