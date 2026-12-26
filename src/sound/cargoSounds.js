// The metal of level 4: recordings of a real crane and real containers, because code does not sound like steel.
// Each sound has one or more layers. "from" is where the recording starts and "delay" is the wait, in seconds.
// With a "rate" of less than 1 it is slower and deeper, so it sounds heavier. "highest" takes out the high part.
// These last as long as each movement of the crane.
const MOVEMENTS = {
  craneMoves: [{ clip: 'motor', from: 0.4, rate: 0.8, loudness: 8 }],
  craneGoesDown: [
    { clip: 'chain', from: 0.35, rate: 0.72, loudness: 0.55 },
    { clip: 'motor', from: 1.2, rate: 0.62, loudness: 4 },
  ],
  craneLifts: [{ clip: 'winch', from: 0.1, rate: 0.82, loudness: 1.2 }],
};
const HITS = {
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
const FADE = 0.12; // seconds

// "getClip" returns nothing until the file is ready.
export function createCargoSounds(context, output, getClip) {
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
  for (const [name, layers] of Object.entries(HITS)) sounds[name] = () => layers.forEach((layer) => playLayer(layer));
  return sounds;
}
