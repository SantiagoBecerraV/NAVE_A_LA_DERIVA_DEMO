// Rules of the game only: no 3D and no HTML, so they are easy to test.

// Seconds that a full tank lasts.
export const DIFFICULTIES = { easy: 480, normal: 300, hard: 180 };
export const FAILURE_COST = 10; // percent
export const TOTAL_REPAIRS = 3; // in each level
const LOW_OXYGEN = 30; // percent

export function createGame() {
  return { oxygen: 100, tankSeconds: DIFFICULTIES.normal, repairs: 0, status: 'playing' };
}

function loseOxygen(game, amount) {
  if (game.status !== 'playing' || game.repairs === TOTAL_REPAIRS) return;
  game.oxygen = Math.max(0, game.oxygen - amount);
  if (game.oxygen === 0) game.status = 'lost';
}

export function breathe(game, seconds) {
  loseOxygen(game, (seconds * 100) / game.tankSeconds);
}

// Time left as minutes and seconds, like 1:05.
export function getTimeLeft(game) {
  const seconds = Math.ceil((game.oxygen / 100) * game.tankSeconds);
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
}

export function failRepair(game) {
  loseOxygen(game, FAILURE_COST);
}

// Seconds between two warnings: less oxygen, less seconds. Without danger there are no warnings.
export function getWarningSeconds(game) {
  if (game.oxygen > LOW_OXYGEN || game.repairs === TOTAL_REPAIRS) return Infinity;
  return 1 + game.oxygen / 10;
}

// The airlock between two levels fills the tank little by little. Progress goes from 0 to 1.
export function refill(game, startOxygen, progress) {
  game.oxygen = startOxygen + (100 - startOxygen) * progress;
}

export function startLevel(game) {
  game.oxygen = 100;
  game.repairs = 0;
}
