// The shoes of the player on the metal floor. Two equal steps sound like a machine, so everything changes a bit.
const between = (from, to) => from + Math.random() * (to - from);

export function createFootsteps({ playNoise, playTone }) {
  let isLeft = false;

  // A part of the shoe hits the floor: a click, a dry knock and a few notes that stop at once.
  function playHit({ click, knock, notes, loudness, pitch, delay = 0 }) {
    playNoise('bandpass', click * pitch, { loudness: loudness * 0.5, attack: 0.001, seconds: 0.01, delay });
    playNoise('bandpass', knock * pitch, { to: knock * 0.6, loudness, attack: 0.001, seconds: 0.034, delay });
    for (const note of notes) {
      playTone('sine', note * pitch * between(0.94, 1.06), { loudness: loudness * 0.13, attack: 0.001, seconds: between(0.035, 0.06), delay });
    }
    // The shoe never touches the floor all at once.
    playNoise('bandpass', click * 0.6 * pitch, { loudness: loudness * 0.3, attack: 0.001, seconds: 0.014, delay: delay + between(0.008, 0.018) });
  }

  return function playStep(isRunning) {
    isLeft = !isLeft;
    const loudness = (isRunning ? 1.5 : 1.2) * between(0.85, 1.05);
    const pitch = (isLeft ? 1 : 0.93) * between(0.96, 1.04);
    // The heel, with the weight of the body
    playHit({ click: 2700, knock: 950, notes: [430, 810, 1270], loudness, pitch });
    playTone('sine', 140 * pitch, { to: 68, loudness: loudness * 0.32, attack: 0.002, seconds: 0.09 });
    // The metal plate under the shoe, very low
    for (const note of [233, 517]) playTone('sine', note, { loudness: loudness * 0.02, attack: 0.002, seconds: 0.2 });
    // Then the sole comes down, softer. It is faster when the player runs.
    const delay = isRunning ? between(0.05, 0.06) : between(0.095, 0.115);
    playNoise('bandpass', 1900 * pitch, { loudness: loudness * 0.03, attack: delay * 0.8, seconds: delay + 0.02 });
    playHit({ click: 1900, knock: 720, notes: [300, 590], loudness: loudness * 0.5, pitch, delay });
  };
}
