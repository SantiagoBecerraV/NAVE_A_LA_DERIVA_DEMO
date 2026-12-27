// Rules of the game only: no 3D and no HTML, so they are easy to test.

// How many seconds a full tank lasts, and the percent of oxygen that each failed repair costs.
export const DIFFICULTIES = {
  easy: { seconds: 480, failureCost: 0 },
  normal: { seconds: 300, failureCost: 5 },
  hard: { seconds: 180, failureCost: 10 },
};
export const TOTAL_REPAIRS = 3; // in each level
const LOW_OXYGEN = 30; // percent

export function createGame() {
  return { oxygen: 100, difficulty: DIFFICULTIES.normal, repairs: 0, status: 'playing' };
}

function loseOxygen(game, amount) {
  if (game.status !== 'playing' || game.repairs === TOTAL_REPAIRS) return;
  game.oxygen = Math.max(0, game.oxygen - amount);
  if (game.oxygen === 0) game.status = 'lost';
}

export function breathe(game, seconds) {
  loseOxygen(game, (seconds * 100) / game.difficulty.seconds);
}

// Minutes and seconds, like 1:05.
export const formatTime = (seconds) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;

export const getTimeLeft = (game) => formatTime(Math.ceil((game.oxygen / 100) * game.difficulty.seconds));

export function failRepair(game) {
  loseOxygen(game, game.difficulty.failureCost);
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
