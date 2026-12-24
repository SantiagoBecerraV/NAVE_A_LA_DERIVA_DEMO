# Nave a la deriva

Juego en primera persona para aprender a programar. Proyecto en desarrollo.

## Cómo ejecutarlo

Necesitas [Node.js](https://nodejs.org) 24 y un navegador moderno. En PowerShell, dentro de la carpeta del proyecto:

```powershell
npm install
npm run dev
```

Abre la dirección que aparece en la terminal, normalmente `http://localhost:5173`.

## Objetivo

Nivel 1, sala de despertar: repara las luces, la alarma y la puerta, en ese orden, y sal de la sala antes de quedarte sin oxígeno. El oxígeno dura 8, 5 o 3 minutos según la dificultad, y cada reparación fallida cuesta un 10 %.

## Controles

- **WASD:** caminar
- **Mouse:** mirar
- **E:** usar una terminal cercana
- **Esc:** pausar y ajustar la sensibilidad del mouse y el volumen
- **Espacio:** saltar la escena inicial

## Comprobaciones

```powershell
npm test
npm run build
```

## Voz de la nave

Las frases de la escena inicial se crean con ElevenLabs y se guardan como archivos en `src/intro/voice`. El juego nunca usa la clave.

1. Escribe tu clave en el archivo `.env`, en `ELEVENLABS_API_KEY`. Ese archivo no se sube a GitHub.
2. Ejecuta `npm run voices` para ver las voces de tu cuenta y copia un código en `ELEVENLABS_VOICE_ID`.
3. Ejecuta `npm run voices` otra vez para crear los audios.

Sin esos archivos, el juego usa una voz en español del computador.
