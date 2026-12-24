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

// An obstacle is a circle (x, z and radius) or a box.
export function movePlayer(position, step, obstacles) {
  const isFree = (x, z) => !obstacles.some((obstacle) => !obstacle.radius && touchesBox(x, z, obstacle));

  // Checks each axis separately, so the player slides along walls.
  let { x, z } = position;
  if (isFree(x + step.x, z)) x += step.x;
  if (isFree(x, z + step.z)) z += step.z;

  // A circle pushes the player out to its edge, so the player goes around it.
  for (const circle of obstacles.filter(({ radius }) => radius)) {
    const reach = circle.radius + PLAYER_RADIUS;
    const distance = Math.hypot(x - circle.x, z - circle.z);
    if (distance >= reach) continue;
    x = circle.x + ((x - circle.x) * reach) / distance;
    z = circle.z + ((z - circle.z) * reach) / distance;
    if (!isFree(x, z)) return position;
  }
  return { x, z };
}
