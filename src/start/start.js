import { createSolarSystem } from './solarSystem.js';
import { ADRIFT, COVER, DURATION, EVENTS, getMoment, SETUP } from './storyTimeline.js';

const GLIDE = 2.6; // seconds that the camera takes to go from one screen to the next one
const WAKE = 2; // seconds
const VIEWS = { cover: COVER, setup: SETUP };

// What the player sees before the ship: the cover, the screen to choose the difficulty, and the story. The three
// are in the same space. "isStill" is for the people who asked their computer for less movement.
export function createStart({ sound, earthPictures, isStill }) {
  const space = createSolarSystem(earthPictures);
  const screens = { cover: document.querySelector('#cover'), setup: document.querySelector('#setup') };
  const story = document.querySelector('#story');
  const subtitle = story.querySelector('.subtitle');
  let hasStory = true;
  let hasBegun = false;
  let isDone = false;
  let time = 0; // of the story
  let clock = 0; // of the space
  let speed = 0; // of that clock, from 0 to 1, so the space starts to move softly
  let from = COVER;
  let to = COVER;
  let glide = 1; // from 0 to 1, between the two views

  function getView() {
    const soft = glide * glide * (3 - 2 * glide);
    return from.map((value, i) => value + (to[i] - value) * soft);
  }

  function showStory() {
    const { camera, shake, dark, line, ...ship } = getMoment(time, isStill());
    // Waves of different speeds look like a random shake.
    const push = [Math.sin(time * 47), Math.sin(time * 61), Math.sin(time * 53)].map((wave) => wave * 0.025 * shake);
    space.look(camera.map((value, i) => value + push[i % 3]));
    space.setShip(ship);
    story.style.setProperty('--dark', dark);
    // Only when it changes, or a screen reader would say it in every frame.
    if (subtitle.textContent !== line) subtitle.textContent = line;
  }

  function finish() {
    isDone = true;
    story.hidden = true;
  }

  return {
    isDone: () => isDone,
    hasBegun: () => hasBegun,
    setStory: (value) => (hasStory = value),
    // Prepares the materials, and paints the pictures when they are ready.
    compile(renderer) {
      renderer.compile(space.scene, space.camera);
      for (const picture of space.pictures) picture.compile(renderer);
    },
    paint(renderer) {
      for (const picture of space.pictures) picture.paint(renderer);
    },
    resize(aspect) {
      space.camera.aspect = aspect;
      space.camera.updateProjectionMatrix();
    },
    // "name" is "cover" or "setup".
    show(name) {
      for (const [key, screen] of Object.entries(screens)) screen.hidden = key !== name;
      from = getView();
      to = VIEWS[name];
      // After a restart, the page starts in this screen.
      glide = isStill() || clock === 0 ? 1 : 0;
    },
    // The game calls it also after a pause.
    play() {
      if (hasBegun) return;
      hasBegun = true;
      screens.setup.hidden = true;
      if (!hasStory) {
        finish();
        return;
      }
      story.hidden = false;
      showStory();
    },
    skip() {
      sound.stopVoice();
      finish();
    },
    // Only the story, that stops during a pause
    update(seconds) {
      const before = time;
      time += seconds;
      if (time >= DURATION) {
        finish();
        return;
      }
      for (const { time: moment, name, id } of EVENTS) {
        if (moment <= before || moment > time) continue;
        if (name === 'voice') sound.say(id, true);
        else sound.playIntro(name);
      }
      showStory();
    },
    // Draws one image. "seconds" is the time since the last one.
    draw(renderer, seconds) {
      speed = Math.min(1, speed + seconds / WAKE);
      clock += seconds * speed;
      if (!hasBegun) {
        glide = Math.min(1, glide + seconds / GLIDE);
        const drift = isStill() ? 0 : clock;
        const [x, y, ...others] = getView();
        space.look([x + Math.sin(drift * 0.11) * 0.7, y + Math.sin(drift * 0.17) * 0.4, ...others]);
        space.setShip({ ...ADRIFT, angles: [0.5 + drift * 0.05, 0.9 + drift * 0.03, 0.5 + Math.sin(drift * 0.1) * 0.3], push: 0 });
      }
      if (!isStill()) space.animate(clock);
      renderer.render(space.scene, space.camera);
    },
  };
}
