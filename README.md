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

Repara las tres averías de cada sala, en orden, y cruza la salida antes de quedarte sin oxígeno. El oxígeno dura 8, 5 o 3 minutos según la dificultad, y cada reparación fallida cuesta 0, 5 o 10 % de oxígeno. Entre dos salas hay una esclusa que recarga el oxígeno. Si pierdes, repites solo ese nivel.

1. **Sala de despertar:** condicionales (`if`, `else`, `&&`).
2. **Reactor:** arreglos y ciclos (`for`, `while`).
3. **Taller del robot:** funciones (parámetros y `return`).
4. **Bodega de carga:** objetos y sus propiedades. El fondo está abierto al espacio y se cruza sobre contenedores.
5. **Puente de mando:** todo lo anterior mezclado. Te sientas en la silla del piloto y ella te lleva de una pantalla a otra. Es el último nivel: no tiene salida, al arrancar los motores la nave llega a la estación espacial.

En la estación hay un tablero con el tiempo de toda la partida (cuenta los intentos fallidos, pero no las pausas) y dos botones: **Jugar de nuevo** y **Terminar juego**, que muestra el viaje de regreso a la Tierra.

Para empezar directamente en otro nivel, cambia el número al final de `http://localhost:5173/?nivel=2` y elige **Continuar en el nivel 2** en la portada.

## Controles

- **WASD:** caminar
- **Mouse:** mirar
- **Shift:** correr mientras lo mantienes, hasta que se acaba la energía. En el pasillo entre los niveles 2 y 3 no se puede correr
- **E:** usar una terminal o un botón cercano, o sentarse en la silla del piloto
- **Esc:** pausar y ajustar la sensibilidad del mouse y el volumen
- **Espacio:** saltar las escenas

## Comprobaciones

```powershell
npm test
npm run build
npm run preview
```

`npm run build` crea en `dist` los archivos que se publican, y `npm run preview` los abre en tu computador para probarlos.

## Publicación

El proyecto está listo para los dos sitios, y ninguno necesita claves:

- **[Vercel](https://vercel.com):** al importar el repositorio detecta Vite solo. Después publica el juego cada vez que cambia la rama `main`. El repositorio puede ser privado.
- **GitHub Pages:** necesita un repositorio público y activarlo en **Settings → Pages → Source → GitHub Actions**. Se publica a mano desde la pestaña **Actions**, con `.github/workflows/deploy.yml`, que antes corre las pruebas.

`vite.config.js` pone la dirección correcta en las etiquetas `og:` de `index.html`, que son la tarjeta que muestra LinkedIn. La imagen de esa tarjeta es `public/preview.jpg`.

## Audios de ElevenLabs

Las cuatro frases de la historia, las cinco de la escena inicial y las siete del final se crearon con [ElevenLabs](https://elevenlabs.io) (elevenlabs.io), con el modelo `eleven_v4` y la voz "LUISA - PRESENTADORA NOTICIAS", y están guardadas en `src/sound/voice`. El juego no se conecta a ElevenLabs ni usa claves.

Los pasos (`src/sound/steps.wav`) también son de ElevenLabs, con el modelo `eleven_text_to_sound_v3`. Son ocho pisadas recortadas de una misma toma.

Con ese mismo modelo se grabaron los ocho sonidos de metal de la bodega de carga (`src/sound/cargo`): motor, cadena, cabrestante, golpes y crujidos. También los cinco del final (motores, propulsores, acople, botón y máquinas) y los dos de la roca que rompe la ventana (golpe y vidrio), que están en `src/sound/flight`. `src/sound/recordings.js` los mezcla.

El sonido de robot, de altavoz y de pasillo se hace con código en `src/sound/speaker.js`. Tiene dos versiones: `ALARM` para la emergencia del inicio y `CALM`, más suave, para la historia y el final.

Los audios se crearon con el plan gratis: no permite uso comercial y pide mencionar a elevenlabs.io en el título al publicarlos. La portada del juego ya lo menciona.
