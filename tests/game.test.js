import { describe, expect, it } from 'vitest';
import { breathe, createGame, DIFFICULTIES, failRepair, getTimeLeft, TOTAL_REPAIRS } from '../src/game/game.js';

describe('oxygen', () => {
  it('goes down with time', () => {
    const game = createGame();
    breathe(game, 30);
    expect(game).toMatchObject({ oxygen: 90, status: 'playing' });
  });

  it.each(Object.entries(DIFFICULTIES))('lasts exactly its time on %s', (_, seconds) => {
    const game = { ...createGame(), tankSeconds: seconds };
    breathe(game, seconds - 1);
    expect(game.status).toBe('playing');
    breathe(game, 1.01);
    expect(game.status).toBe('lost');
  });

  it('goes down faster on harder difficulties', () => {
    expect(DIFFICULTIES.easy).toBeGreaterThan(DIFFICULTIES.normal);
    expect(DIFFICULTIES.normal).toBeGreaterThan(DIFFICULTIES.hard);
  });

  it('shows the time left as minutes and seconds', () => {
    const game = createGame();
    expect(getTimeLeft(game)).toBe('5:00');
    breathe(game, 225);
    expect(getTimeLeft(game)).toBe('1:15');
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

  it('stops going down only after the last repair', () => {
    const game = createGame();
    game.repairs = TOTAL_REPAIRS - 1;
    failRepair(game);
    expect(game.oxygen).toBe(90);

    game.repairs = TOTAL_REPAIRS;
    breathe(game, 1000);
    failRepair(game);
    expect(game).toMatchObject({ oxygen: 90, status: 'playing' });
  });
});
