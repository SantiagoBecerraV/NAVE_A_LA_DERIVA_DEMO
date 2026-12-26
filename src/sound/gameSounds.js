// The sounds of the game after the opening scene.
export function createGameSounds({ playNoise, playTone }) {
  // Metal that hits metal
  function playClunk(delay, loudness) {
    playNoise('lowpass', 380, { loudness, attack: 0.004, seconds: 0.28, delay });
    playTone('sine', 95, { to: 45, loudness: loudness * 0.7, attack: 0.004, seconds: 0.25, delay });
  }

  // Notes one after another, like a bell
  function playNotes(notes, { gap, loudness, seconds, delay = 0 }) {
    notes.forEach((note, i) => {
      playTone('triangle', note, { loudness, seconds, delay: delay + i * gap });
      playTone('sine', note * 2, { loudness: loudness * 0.4, seconds: seconds * 0.7, delay: delay + i * gap });
    });
  }

  return {
    // Terminals
    openTerminal: () => playTone('sine', 660, { to: 990, loudness: 0.18, seconds: 0.25 }),
    correct: () => playNotes([659, 988, 1319], { gap: 0.1, loudness: 0.24, seconds: 0.5 }),
    wrong() {
      playTone('triangle', 311, { loudness: 0.34, seconds: 0.22 });
      playTone('triangle', 220, { loudness: 0.38, seconds: 0.45, delay: 0.17 });
    },

    // Repairs of level 1. They come after the notes of "correct".
    lights() {
      // Three lamps turn on, one after another, and stay with their electric hum.
      for (const delay of [0.6, 0.95, 1.2]) {
        playNoise('bandpass', 2400, { loudness: 0.9, attack: 0.002, seconds: 0.09, delay });
        playTone('square', 120, { loudness: 0.14, attack: 0.005, seconds: 0.2, delay });
      }
      playTone('sawtooth', 120, { loudness: 0.08, attack: 0.1, hold: 0.7, seconds: 1.7, delay: 1.3 });
      playTone('sine', 1900, { to: 2500, loudness: 0.025, attack: 0.2, seconds: 1.2, delay: 1.25 });
    },
    alarm() {
      // The siren loses its power, and then a calm note.
      playTone('sawtooth', 587, { to: 70, loudness: 0.17, attack: 0.05, seconds: 1.3, delay: 0.55 });
      playNotes([392, 523], { gap: 0.22, loudness: 0.18, seconds: 0.8, delay: 1.8 });
    },

    // Repairs of level 2. Each one lasts as long as its movement.
    rod() {
      playNoise('bandpass', 900, { to: 350, loudness: 0.5, attack: 0.08, hold: 0.8, seconds: 1.15 });
      playTone('sawtooth', 150, { to: 62, loudness: 0.09, attack: 0.05, hold: 0.8, seconds: 1.15 });
      playClunk(1.15, 0.9);
      playTone('sine', 415, { loudness: 0.1, seconds: 1.1, delay: 1.16 });
      playTone('sine', 1093, { loudness: 0.05, seconds: 0.8, delay: 1.16 });
    },
    // One note for each rod, higher every time
    count: (number) => playNotes([[392, 440, 523, 587, 784][number - 1]], { gap: 0, loudness: 0.28, seconds: 0.7 }),
    cooling() {
      playNoise('bandpass', 3600, { to: 2400, loudness: 0.16, attack: 0.2, hold: 2.4, seconds: 4 });
      playNoise('bandpass', 700, { to: 180, loudness: 0.35, attack: 0.3, hold: 1.5, seconds: 4 });
      playTone('triangle', 330, { to: 82, loudness: 0.18, attack: 0.2, hold: 2, seconds: 4 });
      playNotes([262, 392, 523], { gap: 0.16, loudness: 0.13, seconds: 1.4, delay: 3.8 });
    },

    // Repairs of level 3
    battery() {
      // The battery flies, enters with a click, the doors close and the robot wakes up.
      playTone('sine', 180, { to: 520, loudness: 0.16, attack: 0.2, hold: 0.8, seconds: 1.5 });
      playNoise('bandpass', 1400, { to: 600, loudness: 0.3, attack: 0.05, seconds: 0.4, delay: 1.6 });
      playClunk(2, 0.7);
      playNoise('bandpass', 700, { loudness: 0.35, attack: 0.05, seconds: 0.4, delay: 2.1 });
      playClunk(2.5, 0.45);
      playTone('sawtooth', 55, { to: 220, loudness: 0.12, attack: 0.3, hold: 0.4, seconds: 1.3, delay: 2.5 });
      playNotes([330, 494, 740], { gap: 0.13, loudness: 0.16, seconds: 0.9, delay: 3 });
    },
    arms() {
      // Two motors that push, the arms that click in, and the motors of the robot.
      playTone('square', 95, { to: 150, loudness: 0.1, attack: 0.1, hold: 0.9, seconds: 1.35 });
      playNoise('bandpass', 1100, { to: 1700, loudness: 0.16, attack: 0.1, hold: 0.9, seconds: 1.35 });
      for (const delay of [1.36, 1.5]) playClunk(delay, 0.8);
      playNoise('bandpass', 3000, { loudness: 0.25, attack: 0.02, seconds: 0.45, delay: 1.55 });
      playTone('sawtooth', 130, { to: 260, loudness: 0.1, attack: 0.1, hold: 0.4, seconds: 0.8, delay: 1.7 });
      playTone('sawtooth', 260, { to: 120, loudness: 0.1, attack: 0.1, hold: 0.4, seconds: 0.8, delay: 2.65 });
    },
    robotDock() {
      playTone('sawtooth', 110, { to: 62, loudness: 0.12, attack: 0.1, hold: 0.7, seconds: 1.15 });
      for (let i = 0; i < 9; i++) playNoise('bandpass', 2600 - i * 60, { loudness: 0.22, attack: 0.002, seconds: 0.05, delay: i * 0.12 });
      playClunk(1.12, 1);
    },
    robotStep() {
      playClunk(0, 0.7);
      playNoise('bandpass', 1900, { to: 900, loudness: 0.12, attack: 0.02, seconds: 0.2, delay: 0.06 });
    },
    robotLift() {
      // Metal that suffers under the weight
      playTone('sawtooth', 48, { to: 92, loudness: 0.2, attack: 0.2, hold: 0.6, seconds: 1.3 });
      playTone('triangle', 210, { to: 330, loudness: 0.1, attack: 0.3, seconds: 1.1 });
      playNoise('bandpass', 480, { to: 260, loudness: 0.4, attack: 0.2, seconds: 1.2 });
    },
    robotDrop() {
      playTone('sawtooth', 92, { to: 50, loudness: 0.14, attack: 0.1, seconds: 0.8 });
      playClunk(0.72, 1.15);
      playNoise('lowpass', 160, { to: 50, loudness: 0.7, attack: 0.01, seconds: 1.5, delay: 0.72 });
    },
    // The broken cable
    zap() {
      for (const delay of [0, 0.07, 0.17]) playNoise('bandpass', 3800 + Math.random() * 1500, { loudness: 0.24, attack: 0.002, seconds: 0.06, delay });
      playTone('sawtooth', 100, { to: 70, loudness: 0.06, attack: 0.005, seconds: 0.22 });
    },

    // Level 4. The sounds of the crane last as long as each movement, in seconds.
    craneMoves(seconds) {
      playClunk(0, 0.4);
      playTone('sawtooth', 62, { to: 84, loudness: 0.12, attack: 0.15, hold: seconds * 0.6, seconds });
      playNoise('bandpass', 640, { to: 820, loudness: 0.22, attack: 0.2, hold: seconds * 0.5, seconds });
      // The wheels go over the joints of the rail.
      for (let delay = 0.3; delay < seconds - 0.1; delay += 0.24) playNoise('bandpass', 1500, { loudness: 0.12, attack: 0.002, seconds: 0.05, delay });
      playClunk(seconds, 0.45);
    },
    craneGoesDown(seconds) {
      playTone('square', 128, { to: 74, loudness: 0.06, attack: 0.08, hold: seconds * 0.6, seconds });
      playTone('sine', 940, { to: 610, loudness: 0.03, attack: 0.1, hold: seconds * 0.6, seconds });
      for (let delay = 0; delay < seconds; delay += 0.07) playNoise('bandpass', 2900, { loudness: 0.08, attack: 0.001, seconds: 0.03, delay });
    },
    clawCloses() {
      playNoise('bandpass', 2500, { to: 1300, loudness: 0.28, attack: 0.04, seconds: 0.5 });
      playTone('triangle', 240, { to: 130, loudness: 0.12, attack: 0.05, seconds: 0.55 });
      for (const delay of [0.52, 0.6]) playClunk(delay, 0.9);
      playTone('sine', 377, { loudness: 0.08, attack: 0.002, seconds: 1, delay: 0.6 });
    },
    craneLifts(seconds) {
      // The cables get tight, and the motor suffers.
      playTone('triangle', 96, { to: 178, loudness: 0.2, attack: 0.05, seconds: 0.5 });
      playTone('sawtooth', 44, { to: 69, loudness: 0.17, attack: 0.2, hold: seconds * 0.6, seconds });
      playNoise('bandpass', 390, { to: 560, loudness: 0.3, attack: 0.2, hold: seconds * 0.5, seconds });
    },
    weld() {
      // The latches fall on the container, and then the metal melts.
      for (const delay of [0.05, 0.14]) playClunk(delay, 1);
      playTone('square', 100, { loudness: 0.05, attack: 0.02, hold: 0.7, seconds: 1.05, delay: 0.25 });
      for (let i = 0; i < 26; i++) {
        playNoise('highpass', 3200 + Math.random() * 3000, { loudness: 0.1 + Math.random() * 0.1, attack: 0.001, seconds: 0.03 + Math.random() * 0.05, delay: 0.24 + i * 0.04 });
      }
      playNoise('bandpass', 5200, { to: 1500, loudness: 0.12, attack: 0.02, seconds: 0.9, delay: 1.25 });
    },
    clawOpens() {
      playNoise('bandpass', 1500, { to: 3300, loudness: 0.24, attack: 0.02, seconds: 0.45 });
      playTone('triangle', 130, { to: 250, loudness: 0.1, attack: 0.04, seconds: 0.4 });
      playClunk(0.4, 0.35);
    },
    gate() {
      for (let i = 0; i < 4; i++) playNoise('bandpass', 1900 - i * 260, { loudness: 0.2, attack: 0.002, seconds: 0.06, delay: i * 0.06 });
      playNotes([587, 880], { gap: 0.12, loudness: 0.14, seconds: 0.5, delay: 0.26 });
    },
    // The bridge fails: the latches jump and the metal cries.
    bridgeBreaks() {
      for (const delay of [0, 0.11]) playNoise('bandpass', 1700, { to: 500, loudness: 0.85, attack: 0.001, seconds: 0.16, delay });
      playTone('sine', 74, { to: 33, loudness: 0.55, attack: 0.003, seconds: 0.9 });
      for (const note of [310, 337]) playTone('sawtooth', note, { to: note * 0.62, loudness: 0.075, attack: 0.05, hold: 0.4, seconds: 1.5, delay: 0.1 });
      playNoise('bandpass', 900, { to: 1500, loudness: 0.2, attack: 0.3, hold: 0.4, seconds: 1.4, delay: 0.2 });
    },
    // It hits the platform and stays there, held by two latches.
    bridgeHangs() {
      playTone('sawtooth', 190, { to: 88, loudness: 0.11, attack: 0.02, seconds: 0.4 });
      playClunk(0.4, 1.3);
      for (const note of [146, 233, 391]) playTone('sine', note, { loudness: 0.13, attack: 0.002, seconds: 1.3, delay: 0.4 });
      for (const [delay, note] of [[0.7, 520], [1.05, 610]]) playTone('sawtooth', note, { to: note * 1.35, loudness: 0.045, attack: 0.08, seconds: 0.36, delay });
    },
    // It breaks free and goes away. Its last hit comes from far below.
    bridgeFalls() {
      for (const delay of [0, 0.05]) playNoise('bandpass', 2300, { to: 700, loudness: 0.8, attack: 0.001, seconds: 0.14, delay });
      playNoise('lowpass', 1300, { to: 70, loudness: 0.7, attack: 0.25, hold: 0.3, seconds: 3 });
      playTone('triangle', 420, { to: 46, loudness: 0.16, attack: 0.1, hold: 0.3, seconds: 2.6 });
      playClunk(1.35, 0.5);
      playNoise('lowpass', 140, { to: 40, loudness: 0.75, attack: 0.02, seconds: 2.2, delay: 1.5 });
    },
    // The hull under pressure. Never the same twice.
    creak() {
      const note = 90 + Math.random() * 130;
      playTone('sawtooth', note, { to: note * (0.7 + Math.random() * 0.7), loudness: 0.035, attack: 0.3, hold: 0.3, seconds: 1.4 });
      playNoise('bandpass', note * 6, { to: note * 3, loudness: 0.12, attack: 0.4, seconds: 1.8 });
    },

    // Doors. They last 1.5 seconds, like the movement.
    doorOpens() {
      playClunk(0, 0.5);
      playNoise('bandpass', 3400, { loudness: 0.22, attack: 0.03, seconds: 0.5, delay: 0.04 });
      playNoise('bandpass', 420, { loudness: 0.3, attack: 0.15, hold: 1, seconds: 1.45 });
      playTone('sawtooth', 58, { to: 88, loudness: 0.1, attack: 0.1, hold: 1, seconds: 1.45 });
      playClunk(1.42, 0.55);
    },
    doorCloses() {
      playNoise('bandpass', 420, { loudness: 0.3, attack: 0.1, hold: 1.1, seconds: 1.45 });
      playTone('sawtooth', 88, { to: 55, loudness: 0.1, attack: 0.1, hold: 1.1, seconds: 1.45 });
      playClunk(1.42, 1);
      playNoise('bandpass', 3400, { loudness: 0.2, attack: 0.02, seconds: 0.6, delay: 1.5 });
    },

    // Airlock
    spray() {
      playNoise('bandpass', 4200, { to: 2800, loudness: 0.19, attack: 0.12, hold: 3, seconds: 4.2 });
      playNoise('bandpass', 750, { to: 1100, loudness: 0.2, attack: 0.3, hold: 2.8, seconds: 4.2 });
      // It goes up like the oxygen.
      playTone('sine', 196, { to: 392, loudness: 0.09, attack: 0.4, hold: 3, seconds: 4 });
    },
    // The scare of the second airlock: a rock comes closer, and then it hits the window.
    rockComes() {
      playNoise('bandpass', 260, { to: 1900, loudness: 0.8, attack: 0.4, seconds: 0.47 });
      playTone('sawtooth', 70, { to: 240, loudness: 0.07, attack: 0.4, seconds: 0.47 });
    },
    impact() {
      playNoise('lowpass', 1100, { to: 55, loudness: 0.75, attack: 0.002, seconds: 1.8 });
      playTone('sine', 88, { to: 27, loudness: 0.55, attack: 0.003, seconds: 1.4 });
      // Notes that do not go together sound like a scream.
      for (const note of [1180, 1262, 1391]) playTone('sawtooth', note, { to: note * 0.55, loudness: 0.075, attack: 0.003, hold: 0.3, seconds: 1.1 });
      // Broken glass
      for (let i = 0; i < 7; i++) {
        playNoise('bandpass', 4200 + Math.random() * 3200, { loudness: 0.24, attack: 0.001, seconds: 0.07, delay: 0.02 + i * 0.05 + Math.random() * 0.04 });
      }
      // Metal that bends, and the plate that falls from the ceiling
      playTone('sawtooth', 520, { to: 150, loudness: 0.08, attack: 0.05, hold: 0.3, seconds: 1, delay: 0.12 });
      playClunk(0.5, 0.75);
      for (const note of [523, 811, 1247]) playTone('sine', note, { loudness: 0.07, attack: 0.002, seconds: 1.2, delay: 0.5 });
      for (const delay of [0.82, 1.05, 1.5]) playClunk(delay, 0.35);
    },
    refilled: () => playNotes([523, 784], { gap: 0.18, loudness: 0.16, seconds: 1 }),

    // Player
    // Two short breaths
    tired() {
      playNoise('bandpass', 1300, { to: 800, loudness: 0.45, attack: 0.15, seconds: 0.5 });
      playNoise('bandpass', 1000, { to: 600, loudness: 0.4, attack: 0.15, seconds: 0.6, delay: 0.6 });
    },
    lowOxygen() {
      for (const delay of [0, 0.16]) playTone('square', 880, { loudness: 0.1, attack: 0.005, seconds: 0.12, delay });
      // A heartbeat
      for (const delay of [0.3, 0.52]) playTone('sine', 70, { to: 42, loudness: 0.5, attack: 0.01, seconds: 0.18, delay });
    },
    lost() {
      playTone('sawtooth', 220, { to: 28, loudness: 0.2, attack: 0.02, seconds: 2 });
      playNoise('lowpass', 500, { to: 60, loudness: 0.5, attack: 0.05, seconds: 2.2 });
    },
  };
}

// The sounds that never stop: the engine of the ship and the hum of the reactor.
export function createHum(context, output, { createFilter, createNoise }) {
  function createGain(value) {
    const gain = context.createGain();
    gain.gain.value = value;
    return gain;
  }

  const connect = (...nodes) => nodes.reduce((from, to) => from.connect(to));
  const engine = createNoise();
  connect(engine, createFilter('lowpass', 280), createGain(0.22), output);

  const loudness = createGain(0);
  const filter = createFilter('lowpass', 200);
  connect(filter, loudness, output);
  // Two notes that are almost equal: together they go up and down slowly.
  const voices = [1, 1.013].map((detune) => {
    const voice = context.createOscillator();
    voice.type = 'sawtooth';
    voice.connect(filter);
    return { voice, detune };
  });

  engine.start();
  for (const { voice } of voices) voice.start();

  // Both go from 0 to 1. A hot reactor sounds higher and rougher.
  let lastChange = 0;
  return function setReactor({ loudness: value, heat }) {
    // Ten changes per second are enough to sound smooth.
    if (context.currentTime < lastChange + 0.1) return;
    lastChange = context.currentTime;
    const change = (parameter, target) => parameter.setTargetAtTime(target, context.currentTime, 0.15);
    change(loudness.gain, value * 0.06);
    change(filter.frequency, 150 + heat * 380);
    for (const { voice, detune } of voices) change(voice.frequency, (46 + heat * 24) * detune);
  };
}
