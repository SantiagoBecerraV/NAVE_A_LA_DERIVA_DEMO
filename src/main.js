import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  breathe,
  createGame,
  DIFFICULTIES,
  failRepair,
  getTimeLeft,
  getWarningSeconds,
  refill,
  startLevel,
  TOTAL_REPAIRS,
} from './game/game.js';
import { LEVELS } from './game/levels.js';
import { addPlayTime, getScore, loadPlayTime, savePlayTime } from './game/playTime.js';
import { createEarthPictures } from './finale/earth.js';
import { fillEndCard } from './finale/endCard.js';
import { createFinale } from './finale/finale.js';
import { createIntro } from './intro/intro.js';
import { createSound } from './sound/sound.js';
import { createStart } from './start/start.js';
import { createTerminal } from './terminal/terminal.js';
import { HALL_BUTTONS } from './world/hall.js';
import { createPlayer } from './world/player.js';
import { compileVisible, getTextures, nextFrame, waitForMaterials } from './world/prepare.js';
import { START_POSITION } from './world/room.js';
import { createShip, HALL } from './world/ship.js';

const REFILL_SECONDS = 4; // of steam in the airlock
const SILENCE = { loudness: 0, heat: 0 };
const EXPOSURE = 1.15;
const PIXELS_PER_FRAME = 4000000; // of the images that go to the graphics card

const canvas = document.querySelector('#scene');
const menu = document.querySelector('#menu');
const setup = document.querySelector('#setup');
const newGameButton = document.querySelector('#new-game');
const continueButton = document.querySelector('#continue');
const beginButton = document.querySelector('#begin');
const sensitivity = document.querySelector('#sensitivity');
const sensitivityValue = document.querySelector('#sensitivity-value');
const volume = document.querySelector('#volume');
const volumeValue = document.querySelector('#volume-value');
const difficulty = document.querySelector('#difficulty');
const messages = document.querySelectorAll('.message');
const hud = document.querySelector('#hud');
const crosshair = document.querySelector('#crosshair');
const prompt = document.querySelector('#prompt');
const promptText = document.querySelector('#prompt span');
const noPower = document.querySelector('#no-power');
const objectives = document.querySelectorAll('.objective');
const oxygenDisplays = document.querySelectorAll('.oxygen');
const energy = document.querySelector('#energy');
const ending = document.querySelector('#ending');
const levelSign = document.querySelector('#level-sign');
const theEnd = document.querySelector('#the-end');

// In every menu, because only one of them is visible.
function showMessage(text) {
  for (const message of messages) message.textContent = text;
}

let loaded = 0; // from 0 to 1
let isReady = false; // the ship is complete

// Ends one part of the loading and shows it in the button that waits. The space stays still until the end, because its
// movement would be slow while the computer works.
async function finishPart(size) {
  loaded += size;
  for (const button of [newGameButton, beginButton]) {
    button.style.setProperty('--loaded', loaded);
    button.textContent = `Cargando ${Math.round(loaded * 100)} %`;
  }
  await nextFrame();
}

function createRenderer() {
  try {
    return new THREE.WebGLRenderer({ canvas, antialias: true });
  } catch (error) {
    newGameButton.textContent = 'Nuevo juego';
    showMessage('Tu navegador no pudo iniciar el 3D. Activa la aceleración por hardware o prueba con otro navegador.');
    throw error;
  }
}

const renderer = createRenderer();
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(75, 1, 0.1, 600);

renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.shadowMap.enabled = true;
// Almost nothing that makes a shadow moves, so they are drawn only when it does.
renderer.shadowMap.autoUpdate = false;
renderer.shadowMap.needsUpdate = true;

// The address remembers the level: "?nivel=2" starts in the second one. So a restart repeats only that level.
const askedLevel = Number(new URLSearchParams(location.search).get('nivel')) - 1;
let level = LEVELS[askedLevel] ? askedLevel : 0; // the first one is 0
let room = level; // where the player is: the same number, or the room of the station after the last level
const playTime = loadPlayTime(sessionStorage, level);
// What the page has to do after "reload": "repeat" this level, or start a "new" game. Without it, it shows the cover.
const reason = sessionStorage.getItem('start');
sessionStorage.removeItem('start');
let nextReason = 'repeat'; // for the button to restart

function reload(value) {
  sessionStorage.setItem('start', value);
  location.reload();
}

const sound = createSound();
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const earthPictures = createEarthPictures();
const start = createStart({ sound, earthPictures, isStill: () => reducedMotion.matches });

function resize() {
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  start.resize(camera.aspect);
}
window.addEventListener('resize', () => {
  resize();
  if (!isReady) start.draw(renderer, 0);
});
resize();

const savedDifficulty = localStorage.getItem('difficulty');
if (DIFFICULTIES[savedDifficulty]) difficulty.querySelector(`[value=${savedDifficulty}]`).checked = true;

// The screen to choose the difficulty. The story is only for a new game.
function showSetup(isNew) {
  start.setStory(isNew);
  const levelName = document.querySelector('#setup-level');
  levelName.hidden = isNew;
  levelName.textContent = `Nivel ${level + 1}: ${LEVELS[level].name}`;
  start.show('setup');
  difficulty.querySelector(':checked').focus();
}
if (reason) showSetup(reason === 'new');

// The first screens are ready before the ship, so nobody looks at an empty page.
start.compile(renderer);
await waitForMaterials(renderer);
start.paint(renderer);
start.draw(renderer, 0);
document.body.classList.add('has-space');
await finishPart(0.1);
await finishPart(0.05);

// Something for the metal to reflect
const environment = new THREE.PMREMGenerator(renderer);
scene.environment = environment.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.1;
environment.dispose();
await finishPart(0.05);

const ship = await createShip(scene, LEVELS.map(({ puzzles }) => puzzles.map(({ title }) => title)), sound.play, () => finishPart(0.04));
// Every level but the first one starts in the airlock before it.
const place = level === 0 ? START_POSITION : { x: 0, z: ship.airlocks[level - 1].middleZ };
const player = createPlayer(camera, canvas, place, ship.colliders, sound.play);

const intro = createIntro({
  camera,
  canvas,
  room: ship.rooms[0],
  door: ship.airlocks[0].entry,
  sound,
  isDone: level > 0,
});
const finale = createFinale({ scene, camera, ship, sound, earthPictures });
// True when a scene moves the camera, so the player cannot.
const isWatching = () => !start.isDone() || !intro.isDone() || finale.isPlaying();

const game = createGame();
let terminalIsOpen = false;
let crossing = null; // inside an airlock: the oxygen at the start, and the seconds of steam
let sinceWarning = 0; // seconds since the last warning of low oxygen
let isNewLevel = false; // its sign was not on the screen yet

function isRepaired(puzzle) {
  return LEVELS[level].puzzles.indexOf(puzzle) < game.repairs;
}

function showObjective(text) {
  for (const objective of objectives) objective.textContent = text;
}

function startNextRepair() {
  const next = LEVELS[level].puzzles[game.repairs];
  if (next) {
    const { seat, setTerminal } = ship.rooms[level];
    setTerminal(game.repairs, 'broken');
    const isStanding = seat && !seat.isTaken();
    showObjective(isStanding ? 'Siéntate en la silla del piloto' : `Avería ${game.repairs + 1} de ${TOTAL_REPAIRS}: ${next.title}`);
  } else if (ship.airlocks[level]) {
    ship.openAirlock(level);
    showObjective('Todo reparado: cruza la salida');
  } else {
    showObjective('Todo reparado: mira por la ventana');
  }
}

function enterLevel() {
  startLevel(game);
  isNewLevel = true;
  room = level;
  ship.showRoom(room);
  // The things that make a shadow are different in each room.
  renderer.shadowMap.needsUpdate = true;
  ship.airlocks[level - 1]?.exit.open();
  document.querySelector('#menu-level').textContent = `Nivel ${level + 1}: ${LEVELS[level].name}`;
  startNextRepair();
}

const overview = new THREE.OrthographicCamera(-80, 80, 80, -80, 0.1, 60);
overview.position.set(0, 30, -66);
overview.lookAt(0, 0, -66);

// Prepares every room and draws it once, from above. The graphics card receives them now, so the game does not stop
// for a moment when the level changes.
async function prepare() {
  const forEachRoom = async (size, action) => {
    for (const index of ship.rooms.keys()) {
      ship.showRoom(index);
      finale.group.visible = index === HALL;
      renderer.shadowMap.needsUpdate = true;
      action(renderer, scene, overview);
      await finishPart(size / ship.rooms.length);
    }
  };
  finale.showAll();
  await forEachRoom(0.03, compileVisible);
  await waitForMaterials(renderer);
  const textures = getTextures(scene);
  const countPixels = ({ image }) => image.width * image.height;
  const total = textures.reduce((sum, texture) => sum + countPixels(texture), 0);
  let pixels = 0;
  for (const texture of textures) {
    renderer.initTexture(texture);
    pixels += countPixels(texture);
    if (pixels < PIXELS_PER_FRAME) continue;
    await finishPart((0.23 * pixels) / total);
    pixels = 0;
  }
  await forEachRoom(0.1, () => {
    renderer.render(scene, overview);
    // The screen shows the last thing of each frame. Without this, the player would see the room for a moment.
    start.draw(renderer, 0);
  });
  finale.group.visible = false;
  enterLevel();
  newGameButton.disabled = false;
  newGameButton.textContent = 'Nuevo juego';
  continueButton.hidden = level === 0;
  beginButton.disabled = false;
  beginButton.textContent = 'Comenzar';
  isReady = true;
}

function showSign(title, text) {
  levelSign.querySelector('p').textContent = title;
  levelSign.querySelector('h2').textContent = text;
  levelSign.hidden = false;
}
// Hiding it lets the animation start again the next time.
levelSign.addEventListener('animationend', () => (levelSign.hidden = true));

// Between two levels: the door closes behind the player, the steam fills the tank and the next door opens.
function crossAirlock(seconds) {
  const airlock = ship.airlocks[level];
  if (!airlock) return;
  if (!crossing) {
    if (game.repairs < TOTAL_REPAIRS || camera.position.z > airlock.closeZ) return;
    crossing = { oxygen: game.oxygen, seconds: 0 };
    airlock.entry.close();
    const isLong = airlock.closeZ > airlock.chamberZ;
    showObjective(isLong ? 'Esclusa: sigue hasta la zona de limpieza' : 'Esclusa: cerrando la puerta');
  }
  if (!airlock.entry.isClosed()) return;
  if (crossing.seconds === 0) {
    if (camera.position.z > airlock.chamberZ) return;
    airlock.setSpray(true);
    sound.play('spray');
    showObjective('Esclusa: limpieza y recarga de oxígeno');
  }
  crossing.seconds += seconds;
  const progress = Math.min(1, crossing.seconds / REFILL_SECONDS);
  refill(game, crossing.oxygen, progress);
  if (progress < 1) return;

  airlock.setSpray(false);
  sound.play('refilled');
  crossing = null;
  level += 1;
  history.replaceState(null, '', `?nivel=${level + 1}`);
  enterLevel();
  showGameDisplays();
}

// Plays a scene of the end. The player cannot move until it finishes.
function playScene(name, whenDone) {
  finale.play(name, () => {
    whenDone();
    showGameDisplays();
  });
  showGameDisplays();
  if (reducedMotion.matches) finale.skip();
}

// The last level has no exit: when its ship gets close to the station, the story continues there.
function goToStation() {
  // Now the restart goes back to the first level.
  history.replaceState(null, '', '?nivel=1');
  document.querySelector('#restart').textContent = 'Jugar desde el principio';
  nextReason = 'new';
  const { rows, total } = getScore(playTime, LEVELS.map(({ name }) => name));
  ship.rooms[HALL].setScore(rows, total);
  fillEndCard(rows, total);
  playScene('docking', () => {
    room = HALL;
    game.status = 'safe';
    for (const display of oxygenDisplays) display.hidden = true;
    document.querySelector('#menu-level').textContent = 'Estación espacial';
    showSign('A salvo', 'Llegaste a la estación');
    showObjective('Mira tu tiempo y pulsa uno de los dos botones');
  });
}

function playAgain() {
  playTime.length = 0;
  reload('new'); // the address already has the first level
}

function useHall() {
  const choice = ship.rooms[HALL].getChoice();
  if (choice === 0) playAgain();
  if (choice === 1) playScene('home', showTheEnd);
}

function showTheEnd() {
  game.status = 'finished';
  player.controls.unlock();
  theEnd.showModal();
}
theEnd.addEventListener('close', playAgain);
// Also when the player closes the page or restarts the level
window.addEventListener('pagehide', () => savePlayTime(sessionStorage, playTime));

const terminal = createTerminal({
  onSolved(puzzle) {
    sound.play('correct');
    if (game.status !== 'playing' || isRepaired(puzzle)) return;
    ship.rooms[level].repair(game.repairs);
    ship.rooms[level].setTerminal(game.repairs, 'repaired');
    game.repairs += 1;
    startNextRepair();
  },
  // Returns the text that explains the consequence.
  onFailed(puzzle) {
    sound.play('wrong');
    if (isRepaired(puzzle)) return '';
    failRepair(game);
    const { failureCost } = game.difficulty;
    return failureCost ? `\nPierdes ${failureCost} % de oxígeno.` : '';
  },
  onClose() {
    terminalIsOpen = false;
    player.lockMouse();
  },
});

newGameButton.addEventListener('click', () => {
  playTime.length = 0;
  sound.start();
  if (level === 0) {
    showSetup(true);
    return;
  }
  history.replaceState(null, '', '?nivel=1');
  reload('new');
});
continueButton.textContent = `Continuar en el nivel ${level + 1}`;
continueButton.addEventListener('click', () => showSetup(false));
document.querySelector('#back').addEventListener('click', () => {
  start.show('cover');
  newGameButton.focus();
});

function continueGame() {
  showMessage('');
  player.lockMouse();
}
setup.addEventListener('submit', (event) => {
  event.preventDefault();
  continueGame();
});
document.querySelector('#resume').addEventListener('click', continueGame);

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
  const { value } = difficulty.querySelector(':checked');
  localStorage.setItem('difficulty', value);
  game.difficulty = DIFFICULTIES[value];
}
difficulty.addEventListener('change', applyDifficulty);
applyDifficulty();

player.controls.addEventListener('lock', () => {
  showMessage('');
  menu.hidden = true;
  sound.start();
  start.play();
  if (start.isDone()) wakeUp();
});

// After the story. The game calls it also after a pause.
function wakeUp() {
  intro.play();
  if (reducedMotion.matches && !intro.isDone()) intro.skip();
  showGameDisplays();
}

// The opening scene covers the screen, so these appear when the player can move.
function showGameDisplays() {
  hud.hidden = isWatching() || game.status === 'finished';
  crosshair.hidden = hud.hidden;
  player.controls.enabled = !hud.hidden;
  prompt.hidden = true;
  noPower.hidden = true;
  if (!intro.isDone()) return;
  sound.startGame();
  if (!isNewLevel) return;
  isNewLevel = false;
  showSign(`Nivel ${level + 1}`, LEVELS[level].name);
}

document.addEventListener('keydown', (event) => {
  if (event.code !== 'Space' || !player.controls.isLocked || !isWatching()) return;
  event.preventDefault();
  if (finale.isPlaying()) {
    finale.skip();
    return;
  }
  if (!start.isDone()) {
    start.skip();
    wakeUp();
    return;
  }
  intro.skip();
  showGameDisplays();
});

player.controls.addEventListener('unlock', () => {
  if (player.isRecapturing()) return; // it comes back at once
  menu.hidden = terminalIsOpen || game.status === 'lost' || game.status === 'finished';
  if (!menu.hidden) sound.pause();
  crosshair.hidden = true;
  prompt.hidden = true;
  noPower.hidden = true;
});

// The index of the terminal in front of the player, or -1.
function findTerminal() {
  const { seat, terminals } = ship.rooms[room];
  if (seat && !seat.isReady()) return -1;
  return terminals.findIndex(player.canUse);
}

// The bridge has a chair that takes the player to each terminal.
function canSit() {
  const { seat } = ship.rooms[room];
  return Boolean(seat) && !seat.isTaken() && player.canUse(seat.place);
}

// On keyup, so the letter "e" is not typed into the editor.
document.addEventListener('keyup', (event) => {
  if (event.code !== 'KeyE' || !player.controls.isLocked || isWatching()) return;
  if (canSit()) {
    ship.rooms[room].seat.sit(camera);
    startNextRepair();
    return;
  }
  const index = findTerminal();
  if (index === -1 || index > game.repairs) return;
  if (room === HALL) {
    ship.rooms[HALL].repair(index);
    return;
  }
  terminalIsOpen = true;
  sound.play('openTerminal');
  player.controls.unlock();
  terminal.open(LEVELS[level].puzzles[index]);
});

// Browsers block a new capture for about a second after Esc.
document.addEventListener('pointerlockerror', () => {
  menu.hidden = !start.hasBegun();
  sound.pause();
  showMessage('El navegador no pudo capturar el mouse. Espera un segundo y vuelve a intentarlo. Si sigue igual, abre el juego en Chrome o Edge.');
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

let shownEnergy = 1;

function showEnergy({ energy: value, isTired }) {
  if (value === shownEnergy) return;
  shownEnergy = value;
  energy.querySelector('meter').value = value;
  energy.dataset.tired = isTired;
}

function useOxygen(seconds) {
  addPlayTime(playTime, level, seconds);
  breathe(game, seconds);
  sinceWarning += seconds;
  if (sinceWarning < getWarningSeconds(game)) return;
  sinceWarning = 0;
  sound.play('lowOxygen');
}

function endGame() {
  sound.play('lost');
  document.querySelector('#ending-text').textContent =
    `Averías reparadas: ${game.repairs} de ${TOTAL_REPAIRS}. Lee la pista de cada error antes de volver a ejecutar.`;
  player.controls.unlock();
  ending.showModal();
  // Not on the button: a player still typing would press it by accident.
  ending.focus();
}

// Reloading the page puts the level, its code and the oxygen back to the start.
ending.addEventListener('close', () => reload('repeat'));
document.querySelector('#restart').addEventListener('click', () => reload(nextReason));

function update(elapsed) {
  // The limit avoids a big jump through a wall after a slow frame.
  const seconds = Math.min(elapsed, 0.05);
  const isPlaying = player.controls.isLocked;
  // The window can lose the focus without telling the page.
  if (isPlaying && !document.hasFocus()) player.controls.unlock();

  if (isPlaying && !start.isDone()) {
    start.update(elapsed);
    if (start.isDone()) wakeUp();
    return;
  }
  // No oxygen is lost until the player can move.
  if (isPlaying && !intro.isDone()) {
    intro.update(elapsed);
    if (intro.isDone()) showGameDisplays();
    return;
  }
  if (isPlaying && finale.isPlaying()) {
    if (finale.update(elapsed)) renderer.shadowMap.needsUpdate = true;
    sound.setReactor(SILENCE);
    return;
  }

  // The ship stops while the game is paused or a terminal is open.
  if (isPlaying) {
    const { seat } = ship.rooms[room];
    if (!seat?.isTaken()) player.update(seconds, ship.canRun(camera.position.z));
    // Without movement, the chair arrives at once.
    else if (seat.update(reducedMotion.matches ? 60 : seconds, camera)) renderer.shadowMap.needsUpdate = true;
    if (ship.rooms[room].update?.(seconds, camera.position)) renderer.shadowMap.needsUpdate = true;
    if (room !== HALL) ship.update(seconds, camera.position);
    crossAirlock(seconds);
    showEnergy(player.stamina);
    sound.setReactor(ship.rooms[room].getHum?.(camera.position) ?? SILENCE);
    const index = findTerminal();
    const isAtSeat = canSit();
    prompt.hidden = !isAtSeat && (index === -1 || index > game.repairs);
    promptText.textContent = isAtSeat ? 'Sentarse' : room === HALL ? HALL_BUTTONS[Math.max(0, index)].text : 'Usar la terminal';
    noPower.hidden = index <= game.repairs;
  }

  // Reading a terminal uses oxygen too, but not while another window has the focus.
  // It uses real time, so it goes down at the same speed on slow computers.
  if (game.status === 'playing' && (isPlaying || (terminalIsOpen && document.hasFocus()))) useOxygen(elapsed);
  showOxygen();
  ship.setDanger(1 - game.oxygen / 100);

  if (game.status === 'lost') endGame();
  if (!isPlaying) return;
  if (room === HALL) useHall();
  else if (ship.rooms[room].isOver?.()) goToStation();
}

// Draws one image. After a hit the ship is dark and the camera shakes, but the player does not move.
function draw(time) {
  const { shake, dark, drop = 0 } = ship.getShock(room);
  renderer.toneMappingExposure = EXPOSURE * (1 - 0.9 * dark);
  const strength = reducedMotion.matches || !player.controls.isLocked ? 0 : shake;
  const position = camera.position.clone();
  const turn = camera.quaternion.clone();
  // Waves of different speeds look like a random shake.
  camera.position.y += Math.sin(time * 61) * 0.07 * strength - (reducedMotion.matches ? 0 : drop);
  camera.rotateX(Math.sin(time * 53) * 0.035 * strength);
  camera.rotateZ((Math.sin(time * 38) * 0.05 + 0.09) * strength);
  renderer.render(scene, camera);
  camera.position.copy(position);
  camera.quaternion.copy(turn);
}

let lastTime = performance.now();
renderer.setAnimationLoop((time) => {
  // At most one second, for example after the tab was hidden.
  const elapsed = Math.min(Math.max(time - lastTime, 0) / 1000, 1);
  lastTime = time;
  if (!isReady) return;
  if (!ending.open) update(elapsed);
  if (!start.isDone()) {
    start.draw(renderer, elapsed);
    return;
  }
  if (!reducedMotion.matches) {
    ship.animate(time / 1000, room, camera.position);
    finale.animate(time / 1000);
  }
  draw(time / 1000);
});
prepare();
