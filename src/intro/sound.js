// The voice of the ship comes from audio files. The other sounds are made here with code.
import { createSpeaker, playChime } from './speaker.js';

const voiceFiles = import.meta.glob('./voice/*.mp3', { eager: true, query: '?url', import: 'default' });

export function createSound() {
  let context = null;
  let output = null;
  let alarmFilter = null;
  let noise = null;
  let speaker = null;
  let volume = 1;
  let voice = null;
  const clips = {};
  // Downloaded before the game starts, so the first line is ready on time.
  const downloads = Object.entries(voiceFiles).map(async ([path, url]) => {
    const id = path.match(/(\w+)\.mp3$/)[1];
    return { id, data: await (await fetch(url)).arrayBuffer() };
  });

  function start() {
    context = new AudioContext();
    output = context.createGain();
    output.gain.value = volume;
    output.connect(context.destination);
    speaker = createSpeaker(context, output);
    noise = context.createBuffer(1, context.sampleRate * 2, context.sampleRate);
    const samples = noise.getChannelData(0);
    for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
    for (const download of downloads) {
      download
        .then(async ({ id, data }) => {
          clips[id] = await context.decodeAudioData(data);
        })
        .catch((error) => console.error('No se pudo cargar una voz.', error));
    }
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
    chime: () => playChime(context, speaker),
    engine: () => playNoise('lowpass', 130, 0.4, 2, 20, 16),
    alarm: playAlarm,
    steam() {
      alarmFilter?.frequency.linearRampToValueAtTime(1800, context.currentTime + 1.4);
      playNoise('highpass', 2600, 0.22, 0.05, 2.2);
      playTone('triangle', 90, 160, 0.3, 1.5);
    },
    impact() {
      voice?.stop();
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
    pause: () => context?.suspend(),
    resume: () => context?.resume(),
    stop() {
      if (!context) return;
      output.gain.setValueAtTime(volume, context.currentTime);
      output.gain.linearRampToValueAtTime(0, context.currentTime + 0.4);
      setTimeout(() => context.close(), 500);
    },
    setVolume(value) {
      volume = value;
      if (output) output.gain.value = value;
    },
    // If a file did not load, the text is on the screen anyway.
    say(id) {
      if (!clips[id]) return;
      voice = context.createBufferSource();
      voice.buffer = clips[id];
      voice.connect(speaker);
      voice.start();
    },
  };
}
