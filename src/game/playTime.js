// The time of the whole game: the seconds of each level, with the failed attempts too. It does not count the pauses.
// It stays in the browser until the tab closes, so it survives a restart of a level.
import { formatTime } from './game.js';

const KEY = 'play-time';

export function loadPlayTime(storage, level) {
  const times = JSON.parse(storage.getItem(KEY) ?? '[]');
  // Somebody who is in the first level after playing others started a new game.
  return level === 0 && times.length > 1 ? [] : times;
}

export function savePlayTime(storage, times) {
  storage.setItem(KEY, JSON.stringify(times));
}

export function addPlayTime(times, level, seconds) {
  times[level] = (times[level] ?? 0) + seconds;
}

// One row for each level, and the total. Without decimals, so the rows add up to exactly the total.
// A level that nobody played has 0 seconds.
export function getScore(times, names) {
  const seconds = names.map((_, i) => Math.floor(times[i] ?? 0));
  return {
    rows: names.map((name, i) => ({ name, time: times[i] ? formatTime(seconds[i]) : '—', seconds: seconds[i] })),
    total: formatTime(seconds.reduce((total, value) => total + value, 0)),
  };
}
