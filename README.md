# Nave a la deriva

[![Portada del juego: la nave flota cerca de Saturno](public/preview.jpg)](https://navealaderiva.vercel.app)

Juego 3D en primera persona para aprender a programar con JavaScript. La nave se quedó sin control: repárala escribiendo código antes de quedarte sin oxígeno.

**[Jugar ahora](https://navealaderiva.vercel.app)**. Es gratis y no hay que registrarse. Necesitas un computador con teclado y mouse.

## Niveles

Son 5 niveles con 3 ejercicios cada uno. Cada solución correcta repara algo de la nave.

1. **Sala de despertar:** condicionales (`if`, `else`, `&&`).
2. **Reactor:** arreglos y ciclos (`for`, `while`).
3. **Taller del robot:** funciones (parámetros y `return`).
4. **Bodega de carga:** objetos y sus propiedades.
5. **Puente de mando:** todo lo anterior mezclado.

El oxígeno dura 8, 5 o 3 minutos según la dificultad, y cada reparación fallida cuesta 0, 5 o 10 % de oxígeno. Entre dos salas hay una esclusa que lo recarga. Si pierdes, repites solo ese nivel.

## Controles

- **WASD:** caminar
- **Mouse:** mirar
- **Shift:** correr mientras lo mantienes, hasta que se acaba la energía. En el pasillo entre los niveles 2 y 3 no se puede correr
- **E:** usar una terminal o un botón cercano, o sentarse en la silla del piloto
- **Esc:** pausar y ajustar la sensibilidad del mouse y el volumen
- **Espacio:** saltar las escenas

## Cómo está hecho

- **[Three.js](https://threejs.org)** dibuja el juego. Las salas, los planetas y el robot se crean con código, sin modelos 3D descargados.
- **[Monaco](https://microsoft.github.io/monaco-editor/)**, el editor de VS Code, está en las terminales.
- **Web Worker:** el código del jugador corre en un hilo separado. Si tarda más de un segundo, por ejemplo por un ciclo infinito, se detiene y el juego no se congela.
- **[Vite](https://vite.dev)** y **[Vitest](https://vitest.dev)** arman el proyecto y corren las pruebas.

Es mi primer videojuego. Lo hice junto a Claude Code, una inteligencia artificial que escribió el código. Yo puse las ideas, dirigí las pruebas de cada nivel, pedí los cambios y conecté las piezas.

| Carpeta | Qué tiene |
|---|---|
| `src/puzzles` | Los 15 ejercicios |
| `src/terminal` | El editor y la ejecución del código del jugador |
| `src/world` | Las salas, los objetos y el movimiento |
| `src/game` | Los niveles, el oxígeno y el tiempo |
| `src/start`, `src/intro`, `src/finale` | La portada, la escena inicial y el final |
| `src/sound` | Las voces y los sonidos |
| `tests` | Las pruebas |

## Cómo ejecutarlo

Necesitas [Node.js](https://nodejs.org) 24 y un navegador moderno. En una terminal, dentro de la carpeta del proyecto:

```powershell
npm install
npm run dev
```

Abre la dirección que aparece en la terminal, normalmente `http://localhost:5173`. Para empezar en otro nivel, añade el número al final, como en `http://localhost:5173/?nivel=2`, y elige **Continuar en el nivel 2** en la portada.

Para correr las pruebas y crear en `dist` los archivos que se publican:

```powershell
npm test
npm run build
```

## Publicación

[Vercel](https://vercel.com) publica el juego cada vez que cambia la rama `main`. También se puede publicar a mano en GitHub Pages desde la pestaña **Actions**, con `.github/workflows/deploy.yml`. Ninguno necesita claves en el repositorio.

## Audios de ElevenLabs

Las cuatro frases de la historia, las cinco de la escena inicial y las siete del final se crearon con [ElevenLabs](https://elevenlabs.io) (elevenlabs.io), con el modelo `eleven_v4` y la voz "LUISA - PRESENTADORA NOTICIAS", y están guardadas en `src/sound/voice`. El juego no se conecta a ElevenLabs ni usa claves.

Los pasos (`src/sound/steps.wav`) también son de ElevenLabs, con el modelo `eleven_text_to_sound_v3`. Son ocho pisadas recortadas de una misma toma.

Con ese mismo modelo se grabaron los ocho sonidos de metal de la bodega de carga (`src/sound/cargo`): motor, cadena, cabrestante, golpes y crujidos. También los cinco del final (motores, propulsores, acople, botón y máquinas) y los dos de la roca que rompe la ventana (golpe y vidrio), que están en `src/sound/flight`. `src/sound/recordings.js` los mezcla.

El sonido de robot, de altavoz y de pasillo se hace con código en `src/sound/speaker.js`. Tiene dos versiones: `ALARM` para la emergencia del inicio y `CALM`, más suave, para la historia y el final.

Los audios se crearon con el plan gratis: no permite uso comercial y pide mencionar a elevenlabs.io en el título al publicarlos. La portada del juego ya lo menciona.

## Uso del código

Puedes leer el código para aprender de él. El proyecto no tiene una licencia de código abierto: si quieres copiarlo, modificarlo o publicarlo, pídeme permiso primero.
