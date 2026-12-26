// The scare of the second hallway: a rock hits the window next to the player, and the ship shakes.
import * as THREE from 'three';
import { COLORS } from './builder.js';
import { createSparks, createSpray } from './effects.js';
import { createCrackTexture } from './textures.js';
import { getPlace } from './tunnel.js';

const { clamp, smoothstep } = THREE.MathUtils;
const FLIGHT = 0.45; // seconds between the first sound of the rock and the hit
const EARLY = 2.9; // meters before the window. So the hit comes when the player sees all of it.
const SHAKE = 1.7;
const PLATE = { depth: 10.4, x: -0.4, length: 0.85 }; // the part of the ceiling that falls
const SPARKS = [0.35, 2.4, 5.5]; // seconds after the hit

// Pure math, so it is easy to test. Seconds are 0 at the hit. Everything goes from 0 to 1.
export function getShockAt(seconds) {
  if (seconds < 0) return { shake: 0, dark: 0 };
  // First the player sees the broken glass. Then the light goes out, tries to come back once, and then stays.
  const isDark = (seconds > 0.22 && seconds < 0.75) || (seconds > 0.9 && seconds < 1.25);
  return {
    shake: (1 - Math.min(1, seconds / SHAKE)) ** 2,
    dark: isDark ? 1 : seconds > 1 ? 1 - smoothstep(seconds, 1.25, 1.9) : 0,
  };
}

export function createImpact({ builder, group, tunnel, hallway, middle, lean, lamps, space, play }) {
  const { add, box, materials } = builder;
  const { window, bend } = hallway;
  const windowDepth = (window.from + window.to) / 2;

  // The glass breaks, but it holds.
  const cracks = new THREE.MeshBasicMaterial({ map: createCrackTexture(), transparent: true, opacity: 0, depthWrite: false });
  const glass = tunnel.addPlace(group, windowDepth);
  const [glassX, glassY] = middle;
  const pane = new THREE.Group();
  pane.position.set(glassX - 0.03, glassY, 0);
  pane.rotation.z = lean;
  glass.add(pane);
  add(new THREE.PlaneGeometry(window.to - window.from, 1.1), cracks, [0, 0, 0], [0, -Math.PI / 2, 0], pane);

  // A dark hole in the ceiling, and the plate that covers it until the hit. It hangs from its left side.
  const ceiling = tunnel.addPlace(group, PLATE.depth);
  const [, top] = hallway.outline.at(-1);
  box([PLATE.length, 0.02, 1.1], materials.dark, [PLATE.x, top - 0.012, 0], undefined, ceiling);
  const hinge = new THREE.Group();
  hinge.userData.moves = true;
  hinge.position.set(PLATE.x - PLATE.length / 2, top - 0.05, 0);
  ceiling.add(hinge);
  box([PLATE.length, 0.05, 1.14], materials.hull, [PLATE.length / 2, 0, 0], undefined, hinge);
  box([PLATE.length - 0.2, 0.03, 0.12], materials.hazard, [PLATE.length / 2, -0.03, 0], undefined, hinge);

  // Loose cables and pieces on the floor. They appear in the dark.
  const mess = new THREE.Group();
  mess.userData.moves = true;
  mess.visible = false;
  ceiling.add(mess);
  for (const points of [[[-0.25, top, 0.2], [-0.2, 2.3, 0.24], [-0.05, 2.05, 0.2], [0.07, 2.12, 0.15]], [[-0.1, top, -0.25], [-0.1, 2.35, -0.2], [0, 2.14, -0.28]]]) {
    const curve = new THREE.CatmullRomCurve3(points.map((point) => new THREE.Vector3(...point)));
    add(new THREE.TubeGeometry(curve, 16, 0.02, 8), materials.dark, [0, 0, 0], undefined, mess);
    add(new THREE.SphereGeometry(0.028, 10, 8), materials.orange, points.at(-1), undefined, mess);
  }
  for (const [x, z, size, turn] of [[0.75, 0.5, 0.3, 0.4], [-0.8, 0.9, 0.22, 1.2], [0.85, -0.7, 0.18, 0.1]]) {
    box([size, 0.04, size * 0.7], materials.hull, [x, 0.04, z], [0.08, turn, 0.1], mess);
  }

  const place = getPlace(PLATE.depth, -0.1, { startZ: hallway.startZ, bend });
  const sparks = createSparks(group, [place.x, 2.1, place.z]);
  const steam = createSpray(group, [[place.x, top - 0.05, place.z, 0.35, -1.3]], { size: 1 });

  // The rock comes from the front, hits the window and goes away.
  const hit = getPlace(windowDepth, glassX + 1.75, { startZ: hallway.startZ, bend });
  const hitPoint = new THREE.Vector3(hit.x, glassY + 0.1, hit.z);
  const from = hitPoint.clone().add(new THREE.Vector3(34, 5, -22));
  const away = hitPoint.clone().add(new THREE.Vector3(26, -9, 30));

  const light = { color: new THREE.Color(hallway.color), strength: 1 };
  let time = null; // seconds since the hit

  return {
    light,
    getShock: () => getShockAt(time ?? -1),
    // "isArmed" is true when the player comes from the entry.
    update(seconds, { depth, isArmed }) {
      steam.update(seconds);
      if (time === null) {
        if (!isArmed || depth < window.from - EARLY) return;
        time = -FLIGHT;
        play('rockComes');
      }
      const before = time;
      time += seconds;
      if (time < 0) {
        space.setRock(1 + time / FLIGHT, from, hitPoint);
        return;
      }
      if (before < 0) {
        play('impact');
        cracks.opacity = 0.9;
        mess.visible = true;
        steam.setOn(true);
        light.color.set(COLORS.red);
        for (const lamp of lamps) lamp.material.color.set(COLORS.red);
      }
      space.setRock(time / 5, hitPoint, away);
      // The plate falls, and swings a little before it stops.
      const fall = clamp((time - 0.2) / 0.3, 0, 1) ** 2;
      const swing = fall === 1 ? Math.sin((time - 0.5) * 9) * 0.35 * Math.exp(-(time - 0.5) * 1.6) : 0;
      hinge.rotation.z = -fall * 1.5 + swing;
      sparks(time - (SPARKS.findLast((start) => start <= time) ?? time));
      // Slow, so it does not bother sensitive eyes
      light.strength = 0.75 + 0.25 * Math.sin(time * 3);
    },
  };
}
