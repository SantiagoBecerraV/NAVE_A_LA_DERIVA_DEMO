import * as THREE from 'three';
import { createPlayer } from './world/player.js';
import { createRoom, START_POSITION } from './world/room.js';

const canvas = document.querySelector('#scene');
const menu = document.querySelector('#menu');
const startButton = document.querySelector('#start');
const sensitivity = document.querySelector('#sensitivity');
const sensitivityValue = document.querySelector('#sensitivity-value');
const message = document.querySelector('#message');
const crosshair = document.querySelector('#crosshair');

function createRenderer() {
  try {
    return new THREE.WebGLRenderer({ canvas, antialias: true });
  } catch (error) {
    startButton.disabled = true;
    message.textContent =
      'Tu navegador no pudo iniciar el 3D. Activa la aceleración por hardware o prueba con otro navegador.';
    throw error;
  }
}

const renderer = createRenderer();
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(75, 1, 0.1, 50);
const colliders = createRoom(scene);
const player = createPlayer(camera, canvas, START_POSITION, colliders);

function resize() {
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
}
window.addEventListener('resize', resize);
resize();

startButton.addEventListener('click', () => {
  message.textContent = '';
  player.lockMouse();
});

function applySensitivity() {
  player.setSensitivity(sensitivity.valueAsNumber);
  sensitivityValue.textContent = `${sensitivity.value}×`;
}
sensitivity.addEventListener('input', applySensitivity);
applySensitivity();

player.controls.addEventListener('lock', () => {
  message.textContent = '';
  menu.hidden = true;
  crosshair.hidden = false;
});

player.controls.addEventListener('unlock', () => {
  menu.hidden = false;
  crosshair.hidden = true;
  startButton.textContent = 'Continuar';
});

// Browsers block a new capture for about a second after Esc.
document.addEventListener('pointerlockerror', () => {
  message.textContent = 'El navegador no pudo capturar el mouse. Espera un segundo y vuelve a intentarlo. Si sigue igual, abre el juego en Chrome o Edge.';
});

let lastTime = performance.now();
renderer.setAnimationLoop((time) => {
  // The limit avoids a big jump through a wall after a slow frame.
  const seconds = Math.min(Math.max(time - lastTime, 0) / 1000, 0.05);
  lastTime = time;
  player.update(seconds);
  renderer.render(scene, camera);
});
