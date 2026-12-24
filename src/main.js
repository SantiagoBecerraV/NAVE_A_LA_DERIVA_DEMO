import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  breathe,
  createGame,
  DIFFICULTIES,
  FAILURE_COST,
  failRepair,
  getTimeLeft,
  TOTAL_REPAIRS,
} from './game/game.js';
import { createIntro } from './intro/intro.js';
import { createSound } from './intro/sound.js';
import { alarmPuzzle } from './puzzles/alarm.js';
import { doorPuzzle } from './puzzles/door.js';
import { lightsPuzzle } from './puzzles/lights.js';
import { createTerminal } from './terminal/terminal.js';
import { createPlayer } from './world/player.js';
import { createRoom, EXIT_Z, START_POSITION, TERMINAL_POSITIONS } from './world/room.js';

const canvas = document.querySelector('#scene');
const menu = document.querySelector('#menu');
const startButton = document.querySelector('#start');
const sensitivity = document.querySelector('#sensitivity');
const sensitivityValue = document.querySelector('#sensitivity-value');
const volume = document.querySelector('#volume');
const volumeValue = document.querySelector('#volume-value');
const difficulty = document.querySelector('#difficulty');
const message = document.querySelector('#message');
const hud = document.querySelector('#hud');
const crosshair = document.querySelector('#crosshair');
const prompt = document.querySelector('#prompt');
const noPower = document.querySelector('#no-power');
const objectives = document.querySelectorAll('.objective');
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
const camera = new THREE.PerspectiveCamera(75, 1, 0.1, 600);

renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;
renderer.shadowMap.enabled = true;
// Nothing that makes a shadow moves, so one drawing is enough.
renderer.shadowMap.autoUpdate = false;
renderer.shadowMap.needsUpdate = true;
// Something for the metal to reflect
const environment = new THREE.PMREMGenerator(renderer);
scene.environment = environment.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.1;
environment.dispose();

// Same order as TERMINAL_POSITIONS. Each repair gives power to the next terminal.
const puzzles = [lightsPuzzle, alarmPuzzle, doorPuzzle];
const room = createRoom(scene, puzzles.map((puzzle) => puzzle.title));
const player = createPlayer(camera, canvas, START_POSITION, room.colliders);

const sound = createSound();
const intro = createIntro({ scene, camera, canvas, room, sound });
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

const reactions = [room.turnOnLights, room.calmAlarm, room.door.open];

const game = createGame();
let terminalIsOpen = false;

function isRepaired(puzzle) {
  return puzzles.indexOf(puzzle) < game.repairs;
}

function startNextRepair() {
  const next = puzzles[game.repairs];
  if (next) room.setTerminal(game.repairs, 'broken');
  const text = next
    ? `Avería ${game.repairs + 1} de ${TOTAL_REPAIRS}: ${next.title}`
    : 'Todo reparado: cruza la salida';
  for (const objective of objectives) objective.textContent = text;
}
startNextRepair();

const terminal = createTerminal({
  onSolved(puzzle) {
    if (game.status !== 'playing' || isRepaired(puzzle)) return;
    reactions[game.repairs]();
    room.setTerminal(game.repairs, 'repaired');
    game.repairs += 1;
    startNextRepair();
  },
  // Returns the text that explains the consequence.
  onFailed(puzzle) {
    if (isRepaired(puzzle)) return '';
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

volume.value = localStorage.getItem('volume') ?? 0.7;

function applyVolume() {
  localStorage.setItem('volume', volume.value);
  sound.setVolume(volume.valueAsNumber);
  volumeValue.textContent = `${Math.round(volume.valueAsNumber * 100)} %`;
}
volume.addEventListener('input', applyVolume);
applyVolume();

function applyDifficulty() {
  game.tankSeconds = DIFFICULTIES[difficulty.querySelector(':checked').value];
}
difficulty.addEventListener('change', applyDifficulty);
applyDifficulty();

player.controls.addEventListener('lock', () => {
  // From now on it is the pause menu, so the difficulty cannot change during the game.
  menu.dataset.mode = 'pause';
  document.querySelector('#menu-title').textContent = 'Pausa';
  startButton.textContent = 'Continuar';
  message.textContent = '';
  menu.hidden = true;
  intro.play();
  if (reducedMotion.matches && !intro.isDone()) intro.skip();
  showGameDisplays();
});

// The opening scene covers the screen, so these appear when the player can move.
function showGameDisplays() {
  hud.hidden = !intro.isDone();
  crosshair.hidden = !intro.isDone();
  player.controls.enabled = intro.isDone();
}

document.addEventListener('keydown', (event) => {
  if (event.code !== 'Space' || !player.controls.isLocked || intro.isDone()) return;
  event.preventDefault();
  intro.skip();
  showGameDisplays();
});

player.controls.addEventListener('unlock', () => {
  intro.pause();
  menu.hidden = terminalIsOpen || game.status !== 'playing';
  crosshair.hidden = true;
  prompt.hidden = true;
  noPower.hidden = true;
});

// The index of the terminal in front of the player, or -1.
function findTerminal() {
  return TERMINAL_POSITIONS.findIndex(player.canUse);
}

// On keyup, so the letter "e" is not typed into the editor.
document.addEventListener('keyup', (event) => {
  if (event.code !== 'KeyE' || !player.controls.isLocked || !intro.isDone()) return;
  const index = findTerminal();
  if (index === -1 || index > game.repairs) return;
  terminalIsOpen = true;
  player.controls.unlock();
  terminal.open(puzzles[index]);
});

// Browsers block a new capture for about a second after Esc.
document.addEventListener('pointerlockerror', () => {
  menu.hidden = false;
  message.textContent = 'El navegador no pudo capturar el mouse. Espera un segundo y vuelve a intentarlo. Si sigue igual, abre el juego en Chrome o Edge.';
});

let shownOxygen = '';

function showOxygen() {
  // Rounded up, so it shows 0 only when the game is lost.
  const text = `${Math.ceil(game.oxygen)} % · ${getTimeLeft(game)}`;
  if (text === shownOxygen) return;
  shownOxygen = text;
  for (const display of oxygenDisplays) {
    display.querySelector('meter').value = game.oxygen;
    display.querySelector('span').textContent = text;
  }
}

function endGame(title, text) {
  document.querySelector('#ending-title').textContent = title;
  document.querySelector('#ending-text').textContent = text;
  ending.dataset.status = game.status;
  player.controls.unlock();
  ending.showModal();
  // Not on the button: a player still typing would press it by accident.
  ending.focus();
}

// Reloading the page puts the ship, the code and the oxygen back to the start.
ending.addEventListener('close', () => location.reload());
document.querySelector('#restart').addEventListener('click', () => location.reload());

function update(elapsed) {
  // The limit avoids a big jump through a wall after a slow frame.
  const seconds = Math.min(elapsed, 0.05);
  const isPlaying = player.controls.isLocked;

  // No oxygen is lost until the player can move.
  if (isPlaying && !intro.isDone()) {
    intro.update(elapsed);
    if (intro.isDone()) showGameDisplays();
    return;
  }

  // The ship stops while the game is paused or a terminal is open.
  if (isPlaying) {
    player.update(seconds);
    room.door.update(seconds);
    const index = findTerminal();
    prompt.hidden = index === -1 || index > game.repairs;
    noPower.hidden = index <= game.repairs;
  }

  // Reading a terminal uses oxygen too, but not while another window has the focus.
  // It uses real time, so it goes down at the same speed on slow computers.
  if (isPlaying || (terminalIsOpen && document.hasFocus())) breathe(game, elapsed);
  showOxygen();
  room.setDanger(1 - game.oxygen / 100);

  if (game.status === 'lost') {
    endGame('Te quedaste sin oxígeno', `Averías reparadas: ${game.repairs} de ${TOTAL_REPAIRS}. Lee la pista de cada error antes de volver a ejecutar.`);
  } else if (camera.position.z < EXIT_Z) {
    game.status = 'won';
    endGame('¡Nivel 1 completado!', `Reparaste las tres averías y te queda ${Math.ceil(game.oxygen)} % de oxígeno.`);
  }
}

let lastTime = performance.now();
renderer.setAnimationLoop((time) => {
  // At most one second, for example after the tab was hidden.
  const elapsed = Math.min(Math.max(time - lastTime, 0) / 1000, 1);
  lastTime = time;
  if (!ending.open) update(elapsed);
  if (!reducedMotion.matches) room.animate(time / 1000);
  renderer.render(scene, camera);
});
