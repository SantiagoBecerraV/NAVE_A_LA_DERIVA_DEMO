import * as THREE from 'three';
import { createSunMaterial } from '../world/sunlight.js';
import { createPlatesTexture } from '../world/rocketSkin.js';

// The small ship that goes back home. It is 7 meters long and its nose points to -z.
const HALF_TURN = Math.PI / 2;
const BODY = [[0.01, -3.6], [0.32, -3.35], [0.62, -2.8], [0.86, -2], [0.95, -1], [0.95, 2.1], [0.82, 2.9], [0.7, 3]];
const WING = [[0.7, -0.6], [3.1, 2], [3.3, 2.9], [0.7, 2.6]];

export function createShuttle({ add }) {
  const group = new THREE.Group();
  group.userData.moves = true;
  const white = createSunMaterial({ color: 0xeef0ef, map: createPlatesTexture(), repeat: [3, 2], bump: 0.03, shine: 0.35 });
  const orange = createSunMaterial({ color: 0xe0621c });
  const dark = createSunMaterial({ color: 0x25313a });
  const box = (size, material, position, rotation) => add(new THREE.BoxGeometry(...size), material, position, rotation, group);

  const body = new THREE.LatheGeometry(BODY.map(([x, y]) => new THREE.Vector2(x, y)), 40);
  add(body.rotateX(HALF_TURN).scale(1, 0.86, 1), white, [0, 0, 0], undefined, group);
  add(new THREE.CylinderGeometry(0.962, 0.962, 0.24, 40, 1, true).rotateX(HALF_TURN).scale(1, 0.86, 1), orange, [0, 0, 1.4], undefined, group);
  // The window of the pilot, and two lines of small lit ones
  add(new THREE.SphereGeometry(0.62, 28, 16, 0, Math.PI * 2, 0, HALF_TURN).scale(0.95, 0.75, 1.5), dark, [0, 0.38, -1.75], [0.24, 0, 0], group);
  const light = new THREE.MeshBasicMaterial({ color: 0xffdf9e });
  for (const side of [-1, 1]) {
    for (let i = 0; i < 4; i++) add(new THREE.SphereGeometry(0.1, 12, 10), light, [side * 0.9, 0.2, -0.6 + i * 0.5], undefined, group);
    const outline = new THREE.Shape(WING.map(([x, z]) => new THREE.Vector2(side * x, z)));
    add(new THREE.ExtrudeGeometry(outline, { depth: 0.12, bevelEnabled: false }).rotateX(HALF_TURN), white, [0, -0.2, 0], undefined, group);
    box([0.1, 1.1, 1.1], orange, [side * 3.15, 0.1, 2.4], [-0.35, 0, 0]);
    add(new THREE.CylinderGeometry(0.34, 0.42, 1.5, 24).rotateX(HALF_TURN), dark, [side * 0.62, 0.42, 2.6], undefined, group);
  }
  box([0.1, 1.3, 1], orange, [0, 1.2, 2.3], [-0.4, 0, 0]);

  // The fire of the two engines
  const fire = new THREE.Group();
  fire.userData.moves = true;
  fire.position.z = 3.3;
  group.add(fire);
  const flame = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `
      varying vec2 vUv;
      void main() {
        float strength = (1.0 - vUv.y) * (1.0 - vUv.y);
        gl_FragColor = vec4(mix(vec3(0.1, 0.35, 1.0), vec3(0.9, 0.97, 1.0), strength) * strength, 1.0);
      }`,
  });
  for (const side of [-1, 1]) add(new THREE.CylinderGeometry(0.04, 0.3, 3.4, 16, 1, true).rotateX(HALF_TURN), flame, [side * 0.62, 0.42, 1.7], undefined, fire);

  // The hot air around the nose when it goes into the sky of the Earth
  const heat = new THREE.Mesh(
    new THREE.SphereGeometry(2.6, 32, 24).scale(1.25, 0.8, 1.9),
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: { strength: { value: 0 } },
      vertexShader: 'varying vec3 vPlace; void main() { vPlace = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `
        uniform float strength;
        varying vec3 vPlace;
        void main() {
          float front = smoothstep(3.0, -4.5, vPlace.z);
          gl_FragColor = vec4(vec3(1.0, 0.42, 0.12) * front * front * strength * 0.7, 1.0);
        }`,
    }),
  );
  const heatPart = new THREE.Group();
  heatPart.userData.moves = true;
  heatPart.add(heat);
  group.add(heatPart);

  return {
    group,
    setPush: (value) => fire.scale.set(1, 1, Math.max(0.001, value)),
    setHeat(value) {
      heatPart.visible = value > 0;
      heat.material.uniforms.strength.value = value;
    },
  };
}
