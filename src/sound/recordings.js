// Recordings, because code does not sound like steel or like an engine: the rock that breaks the window at the start,
// the metal of level 4, and the ships and doors of the last level and its ending.
// Each sound has one or more layers. "from" is where the recording starts and "delay" is the wait, in seconds.
// With a "rate" of less than 1 it is slower and deeper, so it sounds heavier. "highest" takes out the high part.
// These last as long as each movement: the crane, and a screen and the chair of the bridge.
const MOVEMENTS = {
  craneMoves: [{ clip: 'motor', from: 0.4, rate: 0.8, loudness: 8 }],
  craneGoesDown: [
    { clip: 'chain', from: 0.35, rate: 0.72, loudness: 0.55 },
    { clip: 'motor', from: 1.2, rate: 0.62, loudness: 4 },
  ],
  craneLifts: [{ clip: 'winch', from: 0.1, rate: 0.82, loudness: 1.2 }],
  screenDown: [{ clip: 'motor', from: 0.4, rate: 1.5, loudness: 4 }],
  chairMoves: [{ clip: 'motor', from: 1, rate: 1.9, loudness: 2.6, highest: 2400 }],
};
const HITS = {
  windowHit: [
    { clip: 'rockHit', from: 0.12, loudness: 0.78 },
    { clip: 'rockHit', from: 0.12, rate: 0.5, loudness: 0.7, highest: 260 }, // what the floor feels
    { clip: 'glassCrack', from: 0.2, loudness: 0.9, delay: 0.05 },
    { clip: 'glassCrack', from: 0.3, rate: 0.75, loudness: 0.45, delay: 0.75 }, // the cracks grow
  ],
  containerLands: [
    { clip: 'boom', from: 0.06, rate: 0.78, loudness: 2.3 },
    { clip: 'slam', from: 0.15, rate: 0.7, loudness: 0.4 },
  ],
  clawOpens: [{ clip: 'release', from: 0.05, rate: 0.8, loudness: 0.6 }],
  bridgeBreaks: [{ clip: 'snap', from: 0.5, loudness: 5 }],
  bridgeHangs: [{ clip: 'slam', from: 0.17, rate: 0.85, loudness: 1 }],
  bridgeSlips: [{ clip: 'groan', from: 0.82, rate: 1.15, loudness: 5.5 }],
  bridgeFalls: [
    { clip: 'groan', from: 0.85, rate: 0.62, loudness: 5 },
    { clip: 'slam', from: 0.17, rate: 0.45, loudness: 0.7, delay: 2, highest: 220 }, // far below
  ],
  bridgeClashes: [{ clip: 'boom', from: 0.06, rate: 1.05, loudness: 1.8 }],
  creak: [{ clip: 'groan', from: 0.7, rate: 0.36, loudness: 1.6, highest: 700, change: 0.3 }],
};
const FLIGHT = {
  bridgePower: [{ clip: 'machines', from: 0.02, loudness: 3.2 }],
  bridgeTurn: [{ clip: 'thrusters', from: 0.02, rate: 0.8, loudness: 1.2 }],
  launch: [
    { clip: 'engines', from: 0, loudness: 3 },
    { clip: 'engines', from: 0.4, rate: 0.6, loudness: 2, highest: 260 }, // what the floor feels
  ],
  // The scenes of the ending
  approach: [{ clip: 'engines', from: 4.5, rate: 0.7, loudness: 1.8, highest: 900 }],
  thrusters: [{ clip: 'thrusters', from: 0.02, rate: 1.1, loudness: 0.9 }],
  brake: [{ clip: 'thrusters', from: 2.2, rate: 1.35, loudness: 0.8 }],
  docking: [{ clip: 'docking', from: 0, rate: 0.9, loudness: 1.2 }],
  stationDoor: [{ clip: 'release', from: 0.05, rate: 1.25, loudness: 0.5 }, { clip: 'machines', from: 3, rate: 1.4, loudness: 1.8 }],
  stationDoorCloses: [{ clip: 'docking', from: 2.6, rate: 1.4, loudness: 1.3, highest: 3000 }],
  press: [{ clip: 'press', from: 0, loudness: 1.5 }],
  sit: [{ clip: 'press', from: 0, rate: 0.5, loudness: 1.6, highest: 900 }],
  chairStops: [{ clip: 'release', from: 0.05, rate: 1.7, loudness: 0.22 }],
  undock: [{ clip: 'docking', from: 1.4, rate: 1.25, loudness: 0.9 }],
  shuttle: [{ clip: 'engines', from: 0.1, rate: 1.35, loudness: 2.2 }],
  travel: [{ clip: 'engines', from: 1.5, rate: 1.7, loudness: 2, highest: 5000 }],
  heat: [{ clip: 'engines', from: 1, rate: 0.85, loudness: 2, highest: 1400 }],
};
const FADE = 0.12; // seconds

// "getClip" returns nothing until the file is ready.
export function createRecordings(context, output, getClip) {
  // Without "seconds", the recording plays to its end.
  function playLayer({ clip, from, rate = 1, loudness, delay = 0, highest = 20000, change = 0.06 }, seconds) {
    const recording = getClip(clip);
    if (!recording) return;
    const start = context.currentTime + delay;
    const source = context.createBufferSource();
    source.buffer = recording;
    // Never the same twice
    source.playbackRate.value = rate * (1 + (Math.random() - 0.5) * change);
    const filter = context.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = highest;
    const fade = context.createGain();
    fade.gain.setValueAtTime(loudness, start);
    source.connect(filter).connect(fade).connect(output);
    source.start(start, from);
    if (seconds) {
      fade.gain.setValueAtTime(0, start);
      fade.gain.linearRampToValueAtTime(loudness, start + FADE);
      fade.gain.setValueAtTime(loudness, start + seconds - FADE);
      fade.gain.linearRampToValueAtTime(0, start + seconds + FADE);
      source.stop(start + seconds + FADE);
    }
  }

  const sounds = {};
  for (const [name, layers] of Object.entries(MOVEMENTS)) sounds[name] = (seconds) => layers.forEach((layer) => playLayer(layer, seconds));
  for (const [name, layers] of Object.entries({ ...HITS, ...FLIGHT })) sounds[name] = () => layers.forEach((layer) => playLayer(layer));
  return sounds;
}
