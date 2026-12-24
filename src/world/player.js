import * as THREE from 'three';
import { PointerLockControls } from 'three/addons/controls/PointerLockControls.js';
import { canUse, getWalkDirection, movePlayer } from './movement.js';

const EYE_HEIGHT = 1.65;
const SPEED = 3.5; // meters per second

export function createPlayer(camera, canvas, start, colliders) {
  const controls = new PointerLockControls(camera, canvas);
  const keys = new Set();
  const angles = new THREE.Euler(0, 0, 0, 'YXZ');

  camera.position.set(start.x, EYE_HEIGHT, start.z);

  // event.code is the physical key, so Caps Lock does not matter.
  document.addEventListener('keydown', (event) => {
    if (controls.isLocked) keys.add(event.code);
  });
  document.addEventListener('keyup', (event) => keys.delete(event.code));
  // Forget held keys on pause, or the player would keep walking on return.
  controls.addEventListener('unlock', () => keys.clear());
  // A notification can take the focus and show the cursor while the mouse is
  // still captured. Releasing it pauses the game instead of leaving it stuck.
  window.addEventListener('blur', () => controls.unlock());

  async function lockMouse() {
    try {
      // Raw mouse input: with the default mode, Chrome on Windows can report
      // big false movements when it re-centers the hidden cursor.
      await canvas.requestPointerLock({ unadjustedMovement: true });
    } catch (error) {
      if (error.name === 'NotSupportedError') controls.lock();
    }
  }

  function setSensitivity(value) {
    controls.pointerSpeed = value;
  }

  function getYaw() {
    return angles.setFromQuaternion(camera.quaternion).y;
  }

  function update(seconds) {
    const direction = getWalkDirection(keys, getYaw());
    const distance = SPEED * seconds;
    const step = { x: direction.x * distance, z: direction.z * distance };
    const next = movePlayer(camera.position, step, colliders);
    camera.position.x = next.x;
    camera.position.z = next.z;
  }

  return {
    controls,
    lockMouse,
    setSensitivity,
    update,
    canUse: (target) => canUse(camera.position, getYaw(), target),
  };
}
