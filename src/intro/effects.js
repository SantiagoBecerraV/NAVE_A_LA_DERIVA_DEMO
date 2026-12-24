// Steam and sparks. Their shape depends only on the seconds since they started.
import * as THREE from 'three';
import { createGlowTexture } from '../world/textures.js';

const random = (from, to) => from + Math.random() * (to - from);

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

export function createSparks(scene, [x, y, z]) {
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
      geometry.attributes.position.setXYZ(i, x + speedX * seconds, Math.max(0.03, height), z + speedZ * seconds);
    });
    geometry.attributes.position.needsUpdate = true;
    sparks.material.opacity = 1 - seconds / SECONDS;
  };
}
