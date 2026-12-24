// Every sound is made here with code, so there are no files to download.
export function createSound() {
  let context = null;
  let output = null;
  let alarmFilter = null;
  let noise = null;
  let volume = 1;

  // The browser gives its list of voices some time after the first request.
  window.speechSynthesis?.getVoices();

  function start() {
    context = new AudioContext();
    output = context.createGain();
    output.gain.value = volume;
    output.connect(context.destination);
    noise = context.createBuffer(1, context.sampleRate * 2, context.sampleRate);
    const samples = noise.getChannelData(0);
    for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
  }

  // A volume that goes up, stays there while it holds, and then goes down until the end.
  function createFade(loudness, attack, seconds, hold = 0) {
    const { currentTime } = context;
    const gain = context.createGain();
    gain.gain.setValueAtTime(0.0001, currentTime);
    gain.gain.exponentialRampToValueAtTime(loudness, currentTime + attack);
    gain.gain.setValueAtTime(loudness, currentTime + attack + hold);
    gain.gain.exponentialRampToValueAtTime(0.0001, currentTime + seconds);
    return gain;
  }

  function createFilter(type, frequency) {
    const filter = context.createBiquadFilter();
    filter.type = type;
    filter.frequency.value = frequency;
    return filter;
  }

  function connect(source, ...nodes) {
    [source, ...nodes, output].reduce((from, to) => from.connect(to));
    source.start();
  }

  function playNoise(type, frequency, loudness, attack, seconds, hold) {
    const source = context.createBufferSource();
    source.buffer = noise;
    source.loop = true;
    connect(source, createFilter(type, frequency), createFade(loudness, attack, seconds, hold));
    source.stop(context.currentTime + seconds);
  }

  function playTone(type, from, to, loudness, seconds) {
    const source = context.createOscillator();
    source.type = type;
    source.frequency.setValueAtTime(from, context.currentTime);
    source.frequency.exponentialRampToValueAtTime(to, context.currentTime + seconds);
    connect(source, createFade(loudness, 0.01, seconds));
    source.stop(context.currentTime + seconds);
  }

  function playAlarm() {
    const siren = context.createOscillator();
    siren.type = 'sawtooth';
    // Two notes, one after the other
    for (let i = 0; i < 28; i++) siren.frequency.setValueAtTime(i % 2 ? 440 : 587, context.currentTime + i * 0.55);
    // It sounds far away until the capsule opens.
    alarmFilter = createFilter('lowpass', 320);
    connect(siren, alarmFilter, createFade(0.2, 0.4, 15.4, 12));
    siren.stop(context.currentTime + 15.4);
  }

  const sounds = {
    engine: () => playNoise('lowpass', 130, 0.4, 2, 20, 16),
    alarm: playAlarm,
    steam() {
      alarmFilter?.frequency.linearRampToValueAtTime(1800, context.currentTime + 1.4);
      playNoise('highpass', 2600, 0.22, 0.05, 2.2);
      playTone('triangle', 90, 160, 0.3, 1.5);
    },
    impact() {
      window.speechSynthesis?.cancel();
      playNoise('lowpass', 420, 1, 0.01, 2.6);
      playTone('sine', 110, 28, 0.65, 1.8);
      playTone('sawtooth', 240, 30, 0.12, 1.6); // the power goes down
    },
    door() {
      playNoise('lowpass', 900, 0.8, 0.005, 0.5);
      playTone('square', 130, 60, 0.15, 0.35);
    },
    terminal: () => playTone('sine', 660, 990, 0.15, 0.3),
  };

  return {
    start,
    play: (name) => sounds[name](),
    pause() {
      context?.suspend();
      window.speechSynthesis?.cancel();
    },
    resume: () => context?.resume(),
    stop() {
      window.speechSynthesis?.cancel();
      if (!context) return;
      output.gain.setValueAtTime(volume, context.currentTime);
      output.gain.linearRampToValueAtTime(0, context.currentTime + 0.4);
      setTimeout(() => context.close(), 500);
    },
    setVolume(value) {
      volume = value;
      if (output) output.gain.value = value;
    },
    // Only with a Spanish voice of this computer. The text is always on the screen too.
    say(text) {
      const voice = window.speechSynthesis?.getVoices().find(({ lang, localService }) => localService && lang.startsWith('es'));
      if (!voice || volume === 0) return;
      const speech = new SpeechSynthesisUtterance(text);
      Object.assign(speech, { voice, lang: voice.lang, volume, pitch: 0.7, rate: 1.05 });
      window.speechSynthesis.cancel();
      window.speechSynthesis.speak(speech);
    },
  };
}
