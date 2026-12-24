import { describe, expect, it } from 'vitest';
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
} from '../src/game/game.js';

describe('oxygen', () => {
  it('goes down with time', () => {
    const game = createGame();
    breathe(game, 30);
    expect(game).toMatchObject({ oxygen: 90, status: 'playing' });
  });

  it.each(Object.entries(DIFFICULTIES))('lasts exactly its time on %s', (_, difficulty) => {
    const game = { ...createGame(), difficulty };
    const { seconds } = difficulty;
    breathe(game, seconds - 1);
    expect(game.status).toBe('playing');
    breathe(game, 1.01);
    expect(game.status).toBe('lost');
  });

  it('goes down faster on harder difficulties', () => {
    expect(DIFFICULTIES.easy.seconds).toBeGreaterThan(DIFFICULTIES.normal.seconds);
    expect(DIFFICULTIES.normal.seconds).toBeGreaterThan(DIFFICULTIES.hard.seconds);
  });

  it('shows the time left as minutes and seconds', () => {
    const game = createGame();
    expect(getTimeLeft(game)).toBe('5:00');
    breathe(game, 225);
    expect(getTimeLeft(game)).toBe('1:15');
  });

  it.each([
    ['easy', 100],
    ['normal', 95],
    ['hard', 90],
  ])('after a failed repair on %s there is %i % left', (name, oxygen) => {
    const game = { ...createGame(), difficulty: DIFFICULTIES[name] };
    failRepair(game);
    expect(game.oxygen).toBe(oxygen);
  });

  it('loses the game at zero and never goes below', () => {
    const game = createGame();
    breathe(game, 1000);
    expect(game).toMatchObject({ oxygen: 0, status: 'lost' });
  });

  it('loses after ten failed repairs on hard', () => {
    const game = { ...createGame(), difficulty: DIFFICULTIES.hard };
    for (let i = 0; i < 9; i++) failRepair(game);
    expect(game.status).toBe('playing');
    failRepair(game);
    expect(game.status).toBe('lost');
  });

  it('is full again in the next level, and goes down again', () => {
    const game = { ...createGame(), oxygen: 40, repairs: TOTAL_REPAIRS };
    refill(game, 40, 0.5);
    expect(game.oxygen).toBe(70);
    refill(game, 40, 1);
    expect(game.oxygen).toBe(100);

    startLevel(game);
    expect(game.repairs).toBe(0);
    failRepair(game);
    expect(game.oxygen).toBe(95);
  });

  it('warns when it is low, more often each time, and never after the last repair', () => {
    const warn = (oxygen, repairs = 0) => getWarningSeconds({ ...createGame(), oxygen, repairs });
    expect(warn(31)).toBe(Infinity);
    expect(warn(30)).toBe(4);
    expect(warn(10)).toBe(2);
    expect(warn(10, TOTAL_REPAIRS)).toBe(Infinity);
  });

  it('stops going down only after the last repair', () => {
    const game = createGame();
    game.repairs = TOTAL_REPAIRS - 1;
    failRepair(game);
    expect(game.oxygen).toBe(95);

    game.repairs = TOTAL_REPAIRS;
    breathe(game, 1000);
    failRepair(game);
    expect(game).toMatchObject({ oxygen: 95, status: 'playing' });
  });
});
