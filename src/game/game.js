// Rules of the game only: no 3D and no HTML, so they are easy to test.

const SECONDS_OF_OXYGEN = 300;
export const FAILURE_COST = 10; // percent

export function createGame() {
  return { oxygen: 100, doorRepaired: false, status: 'playing' };
}

function loseOxygen(game, amount) {
  if (game.status !== 'playing' || game.doorRepaired) return;
  game.oxygen = Math.max(0, game.oxygen - amount);
  if (game.oxygen === 0) game.status = 'lost';
}

export function breathe(game, seconds) {
  loseOxygen(game, (seconds * 100) / SECONDS_OF_OXYGEN);
}

export function failRepair(game) {
  loseOxygen(game, FAILURE_COST);
}
