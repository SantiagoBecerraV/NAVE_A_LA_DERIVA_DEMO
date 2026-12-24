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

Las cinco frases de la escena inicial se crearon con [ElevenLabs](https://elevenlabs.io) (elevenlabs.io), con el modelo `eleven_v4` y la voz "LUISA - PRESENTADORA NOTICIAS", y están guardadas en `src/intro/voice`. El juego no se conecta a ElevenLabs ni usa claves.

El sonido de robot, de altavoz y de pasillo se hace con código en `src/intro/speaker.js`.

Los audios se crearon con el plan gratis: no permite uso comercial y pide mencionar a ElevenLabs en el título al publicarlos.
