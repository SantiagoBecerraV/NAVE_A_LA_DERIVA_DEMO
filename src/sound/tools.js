// The two pieces of every sound made with code: notes, and noise for air, hits and metal.
export function createTools(context, output) {
  const noise = context.createBuffer(1, context.sampleRate * 2, context.sampleRate);
  const samples = noise.getChannelData(0);
  for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;

  function createFilter(type, frequency) {
    const filter = context.createBiquadFilter();
    filter.type = type;
    filter.frequency.value = frequency;
    return filter;
  }

  function createNoise() {
    const source = context.createBufferSource();
    source.buffer = noise;
    source.loop = true;
    return source;
  }

  // The volume goes up, stays there while it holds, and then goes down until the end.
  function play(source, nodes, { loudness, attack = 0.01, seconds, hold = 0, delay = 0 }) {
    const start = context.currentTime + delay;
    const fade = context.createGain();
    fade.gain.setValueAtTime(0.0001, start);
    fade.gain.exponentialRampToValueAtTime(loudness, start + attack);
    fade.gain.setValueAtTime(loudness, start + attack + hold);
    fade.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
    [source, ...nodes, fade, output].reduce((from, to) => from.connect(to));
    source.start(start);
    source.stop(start + seconds);
  }

  // Changes a frequency little by little during the sound.
  function slide(frequency, from, to, { seconds, delay = 0 }) {
    const start = context.currentTime + delay;
    frequency.setValueAtTime(from, start);
    frequency.exponentialRampToValueAtTime(to, start + seconds);
  }

  return {
    createFilter,
    createNoise,
    play,
    // "to" is the frequency at the end. Without it, the frequency does not change.
    playNoise(type, from, options) {
      const filter = createFilter(type, from);
      slide(filter.frequency, from, options.to ?? from, options);
      play(createNoise(), [filter], options);
    },
    playTone(type, from, options) {
      const source = context.createOscillator();
      source.type = type;
      slide(source.frequency, from, options.to ?? from, options);
      play(source, [], options);
    },
  };
}
