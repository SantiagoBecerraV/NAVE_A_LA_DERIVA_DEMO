// Steam and sparks
import * as THREE from 'three';
import { createGlowTexture, createSmokeTexture } from './textures.js';

const random = (from, to) => from + Math.random() * (to - from);

// The steam of the capsule. Its shape depends only on the seconds since it started, and so do the sparks.
export function createSteam(scene) {
  const SECONDS = 3.2;
  const map = createGlowTexture();
  const puffs = Array.from({ length: 34 }, (_, i) => {
    const side = i % 2 ? 1 : -1;
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map, color: 0xb9d3da, transparent: true, depthWrite: false }));
    sprite.visible = false;
    scene.add(sprite);
    return {
      sprite,
      from: new THREE.Vector3(side * random(0.15, 0.75), random(0.2, 2.1), random(4.5, 4.85)),
      speed: new THREE.Vector3(side * random(0.1, 0.7), random(-0.35, 0.1), random(-0.9, -0.2)),
      delay: random(0, 0.9),
      size: random(0.7, 1.4),
    };
  });

  return function update(seconds) {
    for (const { sprite, from, speed, delay, size } of puffs) {
      const age = (seconds - delay) / (SECONDS - 0.9);
      sprite.visible = age > 0 && age < 1;
      if (!sprite.visible) continue;
      sprite.position.copy(from).addScaledVector(speed, age * 2);
      sprite.scale.setScalar(size * (0.4 + age * 1.8));
      sprite.material.opacity = 0.75 * Math.min(1, age * 8) * (1 - age);
    }
  };
}

// The sparks stop at the height of the floor.
export function createSparks(scene, [x, y, z], floor = 0.03) {
  const SECONDS = 1.6;
  const speeds = Array.from({ length: 90 }, () => [random(-2.6, 0.6), random(-0.5, 2), random(-1.8, 1.8)]);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(speeds.length * 3, 3));
  const sparks = new THREE.Points(
    geometry,
    new THREE.PointsMaterial({
      map: createGlowTexture(),
      color: 0xff9a2e,
      size: 0.12,
      toneMapped: false,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  sparks.frustumCulled = false; // The points move, but their box does not.
  sparks.visible = false;
  scene.add(sparks);

  return function update(seconds) {
    sparks.visible = seconds > 0 && seconds < SECONDS;
    if (!sparks.visible) return;
    speeds.forEach(([speedX, speedY, speedZ], i) => {
      const height = y + speedY * seconds - 4.9 * seconds * seconds;
      geometry.attributes.position.setXYZ(i, x + speedX * seconds, Math.max(floor, height), z + speedZ * seconds);
    });
    geometry.attributes.position.needsUpdate = true;
    sparks.material.opacity = 1 - seconds / SECONDS;
  };
}

// Steam that keeps coming out of some nozzles while it is on. "fall" is how many meters it goes down.
// A nozzle is a point: x, y, z. It can also have how far its steam goes to the side and up.
export function createSpray(scene, nozzles, { fall, size }) {
  const SECONDS = 1.7;
  const PUFFS = 11; // of each nozzle
  const map = createSmokeTexture();
  let isOn = false;
  const puffs = nozzles.flatMap((nozzle) =>
    Array.from({ length: PUFFS }, (_, i) => {
      const rotation = random(0, Math.PI * 2);
      const material = new THREE.SpriteMaterial({ map, color: 0xe6f3f7, transparent: true, depthWrite: false, rotation });
      const sprite = new THREE.Sprite(material);
      sprite.visible = false;
      scene.add(sprite);
      // The first ones wait their turn, so the steam never stops.
      return { sprite, nozzle, age: -i / PUFFS, sideX: random(-0.4, 0.4), sideZ: random(-0.4, 0.4) };
    }),
  );

  return {
    setOn(value) {
      isOn = value;
    },
    update(seconds) {
      for (const puff of puffs) {
        const { sprite, nozzle, sideX, sideZ } = puff;
        const [x, y, z, pushX = 0, pushY = -fall] = nozzle;
        if (!isOn && !sprite.visible) continue;
        puff.age += seconds / SECONDS;
        if (puff.age < 0) continue;
        // At the end it starts again from the nozzle, but only while the steam is on.
        sprite.visible = isOn || puff.age < 1;
        puff.age %= 1;
        // Fast at the nozzle, slow near the floor
        const way = 1 - (1 - puff.age) ** 2;
        sprite.position.set(x + (pushX + sideX) * way, y + pushY * way, z + sideZ * way);
        sprite.scale.setScalar(size * (0.15 + way));
        sprite.material.opacity = 0.9 * Math.min(1, puff.age * 12) * (1 - puff.age);
      }
    },
  };
}
