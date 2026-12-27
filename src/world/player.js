import * as THREE from 'three';
import { PointerLockControls } from 'three/addons/controls/PointerLockControls.js';
import {
  canUse,
  createStamina,
  getWalkDirection,
  movePlayer,
  RUN_SPEED,
  updateStamina,
  WALK_SPEED,
} from './movement.js';

const EYE_HEIGHT = 1.65;
// Meters between two footsteps
const WALK_STEP = 1.7;
const RUN_STEP = 1.9;

export function createPlayer(camera, canvas, start, colliders, play) {
  const controls = new PointerLockControls(camera, canvas);
  const keys = new Set();
  const angles = new THREE.Euler(0, 0, 0, 'YXZ');
  const stamina = createStamina();
  let walked = WALK_STEP / 2; // meters since the last footstep

  camera.position.set(start.x, EYE_HEIGHT, start.z);

  // event.code is the physical key, so Caps Lock does not matter.
  document.addEventListener('keydown', (event) => {
    if (controls.isLocked) keys.add(event.code);
  });
  document.addEventListener('keyup', (event) => keys.delete(event.code));
  // A notification can take the focus and show the cursor while the mouse is
  // still captured. Releasing it pauses the game instead of leaving it stuck.
  window.addEventListener('blur', () => controls.unlock());

  // An assistant or another program can also show the cursor while the browser still thinks that it is captured.
  // The page cannot see that, so in these moments it releases the mouse and captures it again from zero.
  let isRecapturing = false;
  function recapture() {
    if (!controls.isLocked || isRecapturing) return;
    isRecapturing = true;
    controls.unlock();
  }
  document.addEventListener('mousedown', recapture); // what everybody does when the mouse is lost
  document.documentElement.addEventListener('mouseleave', recapture); // a captured mouse never leaves the page
  window.addEventListener('focus', recapture);

  controls.addEventListener('unlock', () => {
    if (isRecapturing) lockMouse();
    // Forget held keys on pause, or the player would keep walking on return.
    else keys.clear();
  });
  controls.addEventListener('lock', () => (isRecapturing = false));
  document.addEventListener('pointerlockerror', () => {
    isRecapturing = false;
    keys.clear();
  });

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

  // "canRun" is false where running is not allowed. There, Shift does nothing.
  function update(seconds, canRun) {
    const direction = getWalkDirection(keys, getYaw());
    const isMoving = direction.x !== 0 || direction.z !== 0;
    const wasTired = stamina.isTired;
    const wantsToRun = keys.has('ShiftLeft') || keys.has('ShiftRight');
    const isRunning = updateStamina(stamina, canRun && isMoving && wantsToRun, seconds);
    if (stamina.isTired && !wasTired) play('tired');

    const distance = (isRunning ? RUN_SPEED : WALK_SPEED) * seconds;
    const step = { x: direction.x * distance, z: direction.z * distance };
    const next = movePlayer(camera.position, step, colliders);
    // Against a wall there are no footsteps.
    walked += Math.hypot(next.x - camera.position.x, next.z - camera.position.z);
    camera.position.x = next.x;
    camera.position.z = next.z;
    if (walked < (isRunning ? RUN_STEP : WALK_STEP)) return;
    walked = 0;
    play('step', isRunning);
  }

  return {
    controls,
    stamina,
    lockMouse,
    setSensitivity,
    isRecapturing: () => isRecapturing,
    update,
    canUse: (target) => canUse(camera.position, getYaw(), target),
  };
}
