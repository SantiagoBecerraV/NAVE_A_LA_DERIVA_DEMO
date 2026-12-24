import { describe, expect, it } from 'vitest';
import { breathe, createGame, failRepair } from '../src/game/game.js';

describe('oxygen', () => {
  it('goes down with time', () => {
    const game = createGame();
    breathe(game, 30);
    expect(game).toMatchObject({ oxygen: 90, status: 'playing' });
  });

  it('goes down with every failed repair', () => {
    const game = createGame();
    failRepair(game);
    expect(game.oxygen).toBe(90);
  });

  it('loses the game at zero and never goes below', () => {
    const game = createGame();
    breathe(game, 1000);
    expect(game).toMatchObject({ oxygen: 0, status: 'lost' });
  });

  it('loses after ten failed repairs', () => {
    const game = createGame();
    for (let i = 0; i < 9; i++) failRepair(game);
    expect(game.status).toBe('playing');
    failRepair(game);
    expect(game.status).toBe('lost');
  });

  it('stops going down once the door is repaired', () => {
    const game = createGame();
    game.doorRepaired = true;
    breathe(game, 1000);
    failRepair(game);
    expect(game).toMatchObject({ oxygen: 100, status: 'playing' });
  });
});
