import * as THREE from 'three';
import { createNebulaTexture, createPlanetTexture, createRingTexture } from './textures.js';

const STARS = 7000;

function createStars() {
  const positions = [];
  const colors = [];
  const color = new THREE.Color();
  for (let i = 0; i < STARS; i++) {
    const point = new THREE.Vector3().randomDirection().multiplyScalar(320);
    positions.push(point.x, point.y, point.z);
    color.setHSL(Math.random() > 0.8 ? 0.08 : 0.58, 0.5, 0.45 + Math.random() * 0.5);
    colors.push(color.r, color.g, color.b);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  return new THREE.Points(
    geometry,
    new THREE.PointsMaterial({ size: 2, sizeAttenuation: false, vertexColors: true, toneMapped: false }),
  );
}

// The planet has its own small shader: the lamps of the ship must not light it.
function createPlanet() {
  const planet = new THREE.Mesh(
    new THREE.SphereGeometry(34, 64, 48),
    new THREE.ShaderMaterial({
      uniforms: { map: { value: createPlanetTexture() }, sun: { value: new THREE.Vector3(0.75, 0.45, 0.5).normalize() } },
      vertexShader: `
        varying vec2 vUv;
        varying vec3 vNormal;
        void main() {
          vUv = uv;
          vNormal = normal;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }`,
      fragmentShader: `
        uniform sampler2D map;
        uniform vec3 sun;
        varying vec2 vUv;
        varying vec3 vNormal;
        void main() {
          float light = smoothstep(-0.12, 0.9, dot(normalize(vNormal), sun));
          gl_FragColor = vec4(texture2D(map, vUv).rgb * (0.015 + light), 1.0);
          #include <colorspace_fragment>
        }`,
    }),
  );
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(42, 72, 96),
    new THREE.MeshBasicMaterial({
      map: createRingTexture(),
      side: THREE.DoubleSide,
      transparent: true,
      depthWrite: false,
      toneMapped: false,
    }),
  );
  ring.rotation.x = Math.PI / 2;
  planet.add(ring);
  planet.rotation.set(0.35, 0, 0.3);
  planet.position.set(-150, 14, -92);
  return planet;
}

// Everything outside the windows. It moves slowly, because the ship is drifting.
export function createSpace(scene) {
  const space = new THREE.Group();
  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(400, 32, 24),
    new THREE.MeshBasicMaterial({ map: createNebulaTexture(), side: THREE.BackSide, toneMapped: false }),
  );
  const moon = new THREE.Mesh(
    new THREE.SphereGeometry(9, 32, 24),
    new THREE.MeshBasicMaterial({ color: 0x9aa9b3, toneMapped: false }),
  );
  moon.position.set(170, 26, -70);
  space.add(sky, createStars(), createPlanet(), moon);
  scene.add(space);

  return {
    update(time) {
      space.rotation.x = Math.sin(time * 0.03) * 0.09;
      space.rotation.z = Math.sin(time * 0.021) * 0.05;
    },
  };
}
