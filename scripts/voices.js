// Makes the voice of the ship with ElevenLabs and saves it as files of the game.
// The key stays in the .env file of this computer: the game and the repository never have it.
import { mkdir, writeFile } from 'node:fs/promises';
import { LINES } from '../src/intro/timeline.js';

const { ELEVENLABS_API_KEY: key, ELEVENLABS_VOICE_ID: voice } = process.env;
const FOLDER = new URL('../src/intro/voice/', import.meta.url);

async function request(path, options) {
  const response = await fetch(`https://api.elevenlabs.io${path}`, {
    ...options,
    headers: { 'xi-api-key': key, 'Content-Type': 'application/json' },
  });
  if (!response.ok) throw new Error(`ElevenLabs respondió ${response.status}: ${await response.text()}`);
  return response;
}

async function showVoices() {
  const { voices } = await (await request('/v2/voices?page_size=100')).json();
  for (const { voice_id, name, labels, preview_url } of voices) {
    console.log(`${voice_id}  ${name} (${Object.values(labels ?? {}).join(', ')})\n  ${preview_url}`);
  }
  console.log('\nEscoge una voz y escribe su código en .env, en ELEVENLABS_VOICE_ID.');
}

async function createSpeech(text) {
  const response = await request(`/v1/text-to-speech/${encodeURIComponent(voice)}?output_format=mp3_44100_128`, {
    method: 'POST',
    body: JSON.stringify({
      text,
      model_id: 'eleven_multilingual_v2',
      // Less stability and some style: a ship in danger should not sound calm.
      voice_settings: { stability: 0.4, similarity_boost: 0.8, style: 0.35, speed: 1.05 },
    }),
  });
  return Buffer.from(await response.arrayBuffer());
}

async function createVoices() {
  // One by one, because small plans allow few requests at the same time.
  const files = [];
  for (const { id, text } of LINES) files.push([id, await createSpeech(text)]);
  // Saved only when all of them are ready, so two voices are never mixed.
  await mkdir(FOLDER, { recursive: true });
  for (const [id, audio] of files) await writeFile(new URL(`${id}.mp3`, FOLDER), audio);
  console.log(`Listo: ${files.length} audios guardados en src/intro/voice.`);
}

try {
  if (!key) throw new Error('Falta la clave. Escríbela en el archivo .env, en ELEVENLABS_API_KEY.');
  await (voice ? createVoices() : showVoices());
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
