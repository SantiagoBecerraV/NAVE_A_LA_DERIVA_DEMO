// The voice of the ship, the footsteps, the crane and the engines come from audio files. The other sounds are made with code.
import { createFootsteps } from './footsteps.js';
import { createGameSounds, createHum } from './gameSounds.js';
import { createIntroSounds } from './introSounds.js';
import { createRecordings } from './recordings.js';
import { CALM, createEcho, createSpeaker } from './speaker.js';
import { createTools } from './tools.js';

const audioFiles = import.meta.glob(['./voice/*.mp3', './cargo/*.mp3', './flight/*.mp3', './steps.wav'], { eager: true, query: '?url', import: 'default' });

export function createSound() {
  let context = null;
  let output = null;
  let introOutput = null; // the opening scene has its own volume, to turn it off at its end
  let speaker = null;
  let calmSpeaker = null; // for the story before and after the game
  let introSounds = {};
  let gameSounds = {};
  let setReactor = null;
  let volume = 1;
  let voice = null;
  const clips = {};
  const getClip = (name) => clips[name];
  // Downloaded before the game starts, so the first line is ready on time.
  const downloads = Object.entries(audioFiles).map(async ([path, url]) => {
    const id = path.match(/(\w+)\.\w+$/)[1];
    return { id, data: await (await fetch(url)).arrayBuffer() };
  });

  function createOutput(value, next) {
    const gain = context.createGain();
    gain.gain.value = value;
    gain.connect(next);
    return gain;
  }

  // Browsers only allow sound after a click, so nothing exists before this. It also continues after a pause.
  function start() {
    if (context) {
      context.resume();
      return;
    }
    context = new AudioContext();
    output = createOutput(volume, context.destination);
    introOutput = createOutput(1, output);
    speaker = createSpeaker(context, introOutput);
    calmSpeaker = createSpeaker(context, output, CALM);
    introSounds = { ...createIntroSounds(context, createTools(context, introOutput), speaker), ...createRecordings(context, introOutput, getClip) };
    for (const download of downloads) {
      download
        .then(async ({ id, data }) => {
          clips[id] = await context.decodeAudioData(data);
        })
        .catch((error) => console.error('No se pudo cargar un audio.', error));
    }
  }

  return {
    start,
    pause: () => context?.suspend(),
    // The opening scene fades out, and the ship starts to hum.
    startGame() {
      if (setReactor) return;
      introOutput.gain.setValueAtTime(1, context.currentTime);
      introOutput.gain.linearRampToValueAtTime(0, context.currentTime + 0.4);
      const echo = createEcho(context, output);
      const tools = createTools(context, echo);
      gameSounds = { ...createGameSounds(tools), ...createRecordings(context, echo, getClip) };
      // With the long echo of the other sounds, there is a hiss behind each step.
      gameSounds.step = createFootsteps(context, createEcho(context, output, { seconds: 0.4, highest: 1800 }), () => clips.steps);
      setReactor = createHum(context, output, tools);
    },
    playIntro(name) {
      // The hit cuts the last word.
      if (name === 'windowHit') voice?.stop();
      introSounds[name]();
    },
    // Before the game starts there are no sounds, so this does nothing.
    play: (name, detail) => gameSounds[name]?.(detail),
    // Loudness and heat, from 0 to 1.
    setReactor: (hum) => setReactor?.(hum),
    setVolume(value) {
      volume = value;
      if (output) output.gain.value = value;
    },
    // If a file did not load, the text is on the screen anyway.
    say(id, isCalm = false) {
      if (!clips[id]) return;
      voice = context.createBufferSource();
      voice.buffer = clips[id];
      voice.connect(isCalm ? calmSpeaker : speaker);
      voice.start();
    },
    stopVoice: () => voice?.stop(),
  };
}
