// Rules of the game only: no 3D and no HTML, so they are easy to test.

// Seconds that a full tank lasts.
export const DIFFICULTIES = { easy: 180, normal: 120, hard: 60 };
export const FAILURE_COST = 10; // percent

export function createGame() {
  return { oxygen: 100, tankSeconds: DIFFICULTIES.normal, doorRepaired: false, status: 'playing' };
}

function loseOxygen(game, amount) {
  if (game.status !== 'playing' || game.doorRepaired) return;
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
