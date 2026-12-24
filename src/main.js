import * as THREE from 'three';
import { breathe, createGame, FAILURE_COST, failRepair } from './game/game.js';
import { doorPuzzle } from './puzzles/door.js';
import { createTerminal } from './terminal/terminal.js';
import { createPlayer } from './world/player.js';
import { createRoom, START_POSITION, TERMINAL_POSITION } from './world/room.js';

const canvas = document.querySelector('#scene');
const menu = document.querySelector('#menu');
const startButton = document.querySelector('#start');
const sensitivity = document.querySelector('#sensitivity');
const sensitivityValue = document.querySelector('#sensitivity-value');
const message = document.querySelector('#message');
const crosshair = document.querySelector('#crosshair');
const prompt = document.querySelector('#prompt');
const oxygenDisplays = document.querySelectorAll('.oxygen');
const ending = document.querySelector('#ending');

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
const { colliders, door } = createRoom(scene);
const player = createPlayer(camera, canvas, START_POSITION, colliders);

const game = createGame();
let terminalIsOpen = false;
const terminal = createTerminal(doorPuzzle, {
  onSolved() {
    if (game.status !== 'playing') return;
    game.doorRepaired = true;
    door.open();
  },
  // Returns the text that explains the consequence.
  onFailed() {
    if (game.doorRepaired) return '';
    failRepair(game);
    return `\nPierdes ${FAILURE_COST} % de oxígeno.`;
  },
  onClose() {
    terminalIsOpen = false;
    player.lockMouse();
  },
});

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

// Saved in the browser, so it survives a restart.
sensitivity.value = localStorage.getItem('sensitivity') ?? 1;

function applySensitivity() {
  localStorage.setItem('sensitivity', sensitivity.value);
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
  menu.hidden = terminalIsOpen || game.status !== 'playing';
  crosshair.hidden = true;
  prompt.hidden = true;
  startButton.textContent = 'Continuar';
});

// On keyup, so the letter "e" is not typed into the editor.
document.addEventListener('keyup', (event) => {
  if (event.code !== 'KeyE' || !player.controls.isLocked || !player.canUse(TERMINAL_POSITION)) return;
  terminalIsOpen = true;
  player.controls.unlock();
  terminal.open();
});

// Browsers block a new capture for about a second after Esc.
document.addEventListener('pointerlockerror', () => {
  menu.hidden = false;
  message.textContent = 'El navegador no pudo capturar el mouse. Espera un segundo y vuelve a intentarlo. Si sigue igual, abre el juego en Chrome o Edge.';
});

let shownOxygen = null;

function showOxygen() {
  // Rounded up, so it shows 0 only when the game is lost.
  const oxygen = Math.ceil(game.oxygen);
  if (oxygen === shownOxygen) return;
  shownOxygen = oxygen;
  for (const display of oxygenDisplays) {
    display.querySelector('meter').value = oxygen;
    display.querySelector('span').textContent = `${oxygen} %`;
  }
}

function endGame(title, text) {
  document.querySelector('#ending-title').textContent = title;
  document.querySelector('#ending-text').textContent = text;
  player.controls.unlock();
  ending.showModal();
  // Not on the button: a player still typing would press it by accident.
  ending.focus();
}

// Reloading the page puts the ship, the code and the oxygen back to the start.
ending.addEventListener('close', () => location.reload());

function update(seconds) {
  const isPlaying = player.controls.isLocked;

  // The ship stops while the game is paused or a terminal is open.
  if (isPlaying) {
    player.update(seconds);
    door.update(seconds);
    prompt.hidden = !player.canUse(TERMINAL_POSITION);
  }

  // Reading a terminal uses oxygen too, but not while another window has the focus.
  if (isPlaying || (terminalIsOpen && document.hasFocus())) breathe(game, seconds);
  showOxygen();

  if (game.status === 'lost') {
    endGame('Te quedaste sin oxígeno', 'La puerta sigue bloqueada. Lee la pista de cada error antes de volver a ejecutar.');
  } else if (door.isOpen()) {
    game.status = 'won';
    endGame('¡Lo lograste!', `Reparaste la puerta y te queda ${shownOxygen} % de oxígeno.`);
  }
}

let lastTime = performance.now();
renderer.setAnimationLoop((time) => {
  // The limit avoids a big jump through a wall after a slow frame.
  const seconds = Math.min(Math.max(time - lastTime, 0) / 1000, 0.05);
  lastTime = time;
  if (!ending.open) update(seconds);
  renderer.render(scene, camera);
});
