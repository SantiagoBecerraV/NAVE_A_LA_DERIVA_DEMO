// The loudspeakers of the ship. Any sound connected to them sounds like an announcement in a big metal corridor.

const ECHO_SECONDS = 1.1;

export function createSpeaker(context, output) {
  function createGain(value) {
    const gain = context.createGain();
    gain.gain.value = value;
    return gain;
  }

  function createFilter(type, frequency, gain = 0) {
    const filter = context.createBiquadFilter();
    filter.type = type;
    filter.frequency.value = frequency;
    filter.gain.value = gain;
    return filter;
  }

  const connect = (...nodes) => nodes.reduce((from, to) => from.connect(to));

  const input = createGain(1);
  const robot = createGain(1);

  // 1. Robot. A wave turns the voice up and down 55 times per second, so it does not sound human.
  connect(input, createGain(0.6), robot);
  const shaken = createGain(0);
  const wave = context.createOscillator();
  wave.frequency.value = 55;
  wave.connect(shaken.gain);
  wave.start();
  connect(input, shaken, createGain(0.8), robot);

  // A copy that comes back every 9 milliseconds sounds like a metal tube.
  const tube = context.createDelay();
  tube.delayTime.value = 0.009;
  const tubeAgain = createGain(0.5);
  connect(input, tube, createGain(0.6), robot);
  connect(tube, tubeAgain, tube);

  // 2. Old loudspeaker: no low notes, no high notes and a bit broken.
  const broken = context.createWaveShaper();
  broken.curve = Float32Array.from({ length: 257 }, (_, i) => Math.tanh((i / 128 - 1) * 2) * 0.6);
  const loudspeaker = connect(
    robot,
    createFilter('highpass', 300),
    createFilter('highpass', 300),
    createFilter('peaking', 1900, 6),
    broken,
    createFilter('lowpass', 4500),
  );

  // 3. Corridor: a little of the voice arrives directly and the rest bounces on the walls.
  connect(loudspeaker, createGain(0.7), output);
  const corridor = context.createConvolver();
  corridor.buffer = createCorridorEcho(context);
  connect(loudspeaker, corridor, createGain(0.4), output);

  return input;
}

// Noise that goes away little by little. It is different in each ear, so the voice comes from the whole ship.
function createCorridorEcho(context, seconds = ECHO_SECONDS) {
  const echo = context.createBuffer(2, context.sampleRate * seconds, context.sampleRate);
  for (let ear = 0; ear < 2; ear++) {
    const samples = echo.getChannelData(ear);
    for (let i = 0; i < samples.length; i++) samples[i] = (Math.random() * 2 - 1) * (1 - i / samples.length) ** 3;
  }
  return echo;
}

// What connects here sounds inside the ship: directly, and a little from the walls.
// "highest" is the highest frequency that comes back from them. Without it, all of them come back.
export function createEcho(context, output, { seconds, highest = context.sampleRate / 2 } = {}) {
  const input = context.createGain();
  const walls = context.createConvolver();
  walls.buffer = createCorridorEcho(context, seconds);
  const filter = context.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = highest;
  const wallsLoudness = context.createGain();
  wallsLoudness.gain.value = 0.18;
  input.connect(output);
  input.connect(filter).connect(walls).connect(wallsLoudness).connect(output);
  return input;
}

// The two notes that come before an announcement.
export function playChime(context, speaker) {
  [784, 587].forEach((frequency, i) => {
    const time = context.currentTime + i * 0.38;
    const note = context.createOscillator();
    note.frequency.value = frequency;
    const fade = context.createGain();
    fade.gain.setValueAtTime(0.0001, time);
    fade.gain.exponentialRampToValueAtTime(0.22, time + 0.02);
    fade.gain.exponentialRampToValueAtTime(0.0001, time + 0.8);
    note.connect(fade).connect(speaker);
    note.start(time);
    note.stop(time + 0.8);
  });
}
