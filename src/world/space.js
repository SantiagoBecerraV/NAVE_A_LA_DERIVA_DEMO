import * as THREE from 'three';
import { SUN } from './sunlight.js';
import { createNebulaTexture, createPlanetTexture, createRingTexture } from './textures.js';

const STARS = 7000;
const ROCKS = 160;
const ROCKS_LENGTH = 380; // meters from the first rock to the last one
const ROCKS_FADE = 90; // meters at both ends where the rocks grow from nothing, so they never appear suddenly
const ROCK_SPEED = 5;
const PLANET_POSITION = new THREE.Vector3(-150, 14, -92);
// The rock that hits the ship goes in a straight line to the front right window.
const CRASH_START = new THREE.Vector3(96, 7, -38);
const CRASH_END = new THREE.Vector3(7.3, 1.75, 1.2);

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
      uniforms: { map: { value: createPlanetTexture() }, sun: { value: SUN } },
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
  planet.position.copy(PLANET_POSITION);
  return planet;
}

export function createRockGeometry(detail) {
  const geometry = new THREE.IcosahedronGeometry(1, detail);
  const { position } = geometry.attributes;
  const point = new THREE.Vector3();
  for (let i = 0; i < position.count; i++) {
    point.fromBufferAttribute(position, i);
    // Equal points move the same, so the rock has no holes.
    const size = 0.8 + 0.13 * Math.sin(point.x * 5 + point.y * 3) + 0.12 * Math.sin(point.z * 6 - point.y * 4);
    position.setXYZ(i, point.x * size, point.y * size * 0.8, point.z * size);
  }
  return geometry;
}

// Also with its own shader. Each face has one color, like cut stone.
const createRockMaterial = () =>
  new THREE.ShaderMaterial({
    uniforms: { sun: { value: SUN } },
    vertexShader: `
      varying vec3 vWorld;
      void main() {
        vec4 world = vec4(position, 1.0);
        #ifdef USE_INSTANCING
          world = instanceMatrix * world;
        #endif
        world = modelMatrix * world;
        vWorld = world.xyz;
        gl_Position = projectionMatrix * viewMatrix * world;
      }`,
    fragmentShader: `
      uniform vec3 sun;
      varying vec3 vWorld;
      void main() {
        vec3 face = normalize(cross(dFdx(vWorld), dFdy(vWorld)));
        float light = max(dot(face, sun), 0.0);
        gl_FragColor = vec4(vec3(0.5, 0.4, 0.33) * (0.14 + light), 1.0);
        #include <colorspace_fragment>
      }`,
  });

// Rocks that pass by both sides of the ship.
function createRocks() {
  const mesh = new THREE.InstancedMesh(createRockGeometry(1), createRockMaterial(), ROCKS);
  mesh.frustumCulled = false;
  const rocks = Array.from({ length: ROCKS }, (_, i) => {
    const distance = 10 + Math.random() ** 1.6 * 75;
    return {
      x: (i % 2 ? 1 : -1) * distance,
      y: 1.6 + (Math.random() - 0.5) * distance * 0.7,
      z: Math.random() * ROCKS_LENGTH,
      size: 0.15 + Math.random() ** 2 * distance * 0.07,
      spin: (Math.random() - 0.5) * 1.4,
    };
  });
  const model = new THREE.Object3D();
  const half = ROCKS_LENGTH / 2;

  let lastWay = Infinity; // when the ship flies away, the rocks that end their way after this do not come back

  // "middle" is where the player is: the rocks come from far in front of that place.
  // "flight" is the meters that the ship moved with its engines, or null.
  function update(time, middle = 0, flight = null) {
    const way = time * ROCK_SPEED + (flight ?? 0) - middle;
    if (flight === null) lastWay = Infinity;
    else if (lastWay === Infinity) lastWay = way;
    rocks.forEach(({ x, y, z, size, spin }, i) => {
      // After the last meter, the rock starts again from the front.
      const place = THREE.MathUtils.euclideanModulo(z + way, ROCKS_LENGTH) - half;
      const isGone = Math.floor((z + way) / ROCKS_LENGTH) > Math.floor((z + lastWay) / ROCKS_LENGTH);
      const fade = isGone ? 0 : THREE.MathUtils.smoothstep(half - Math.abs(place), 0, ROCKS_FADE);
      model.position.set(x, y, middle + place);
      model.rotation.set(time * spin, i, time * spin * 0.6);
      model.scale.setScalar(size * fade);
      model.updateMatrix();
      mesh.setMatrixAt(i, model.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
  }
  update(0);
  return { mesh, update };
}

// Everything outside the windows. It moves slowly, because the ship is drifting.
export function createSpace(scene) {
  const view = new THREE.Group(); // turns to put the planet in another place
  const space = new THREE.Group();
  view.add(space);
  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(400, 32, 24),
    new THREE.MeshBasicMaterial({ map: createNebulaTexture(), side: THREE.BackSide, toneMapped: false, dithering: true }),
  );
  const moon = new THREE.Mesh(
    new THREE.SphereGeometry(9, 32, 24),
    createRockMaterial(),
  );
  moon.position.set(170, 26, -70);
  const planet = createPlanet();
  space.add(sky, createStars(), planet, moon);
  const rocks = createRocks();
  const crashRock = new THREE.Mesh(createRockGeometry(3), createRockMaterial());
  crashRock.scale.setScalar(1.9);
  crashRock.visible = false;
  scene.add(view, rocks.mesh, crashRock);
  let planetSize = 1;
  let rocksMiddle = 0;
  let flight = null;
  const planetTurn = new THREE.Quaternion(); // what puts the planet in its place

  return {
    // The direction where the player sees the planet, or nothing for the side windows of the first room.
    // With a size of more than 1 it is closer.
    setPlanet(direction = PLANET_POSITION, size = 1) {
      planet.visible = true;
      planetSize = size;
      const from = PLANET_POSITION.clone().normalize();
      planetTurn.setFromUnitVectors(from, direction.clone().normalize());
      view.quaternion.copy(planetTurn);
      view.position.set(0, 0, 0);
    },
    // Puts the sky around the camera, so everything there looks very far.
    follow(place) {
      view.position.copy(place);
    },
    hidePlanet() {
      planet.visible = false;
    },
    // The ship turns to the right, so everything far away goes to the left. The angle is in radians.
    // It goes around the place of the player (z), or the ring of the planet would cross the room.
    setTurn(angle, z) {
      const up = new THREE.Vector3(0, 1, 0);
      const center = new THREE.Vector3(0, 0, z);
      view.quaternion.setFromAxisAngle(up, angle).multiply(planetTurn);
      view.position.copy(center).sub(center.clone().applyAxisAngle(up, angle));
    },
    // The rocks pass around this place (z). Without a place, there are no rocks.
    setRocks(middle) {
      rocks.mesh.visible = middle !== undefined;
      rocksMiddle = middle;
      flight = null;
    },
    // The meters that the ship moved with its engines. The rocks stay behind and no more of them come.
    setFlight(meters) {
      flight = meters;
    },
    // From 0 (far) to 1 (at the window). At both ends it is not visible.
    setRock(progress, from = CRASH_START, to = CRASH_END) {
      crashRock.visible = progress > 0 && progress < 1;
      crashRock.position.lerpVectors(from, to, progress);
      crashRock.rotation.set(progress * 5, progress * 3, 0);
    },
    // The ship falls towards the planet: from 0 (start) to 1 (no time left).
    setDanger(level) {
      planet.position.copy(PLANET_POSITION).multiplyScalar((1 - level * 0.4) / planetSize);
    },
    update(time) {
      rocks.update(time, rocksMiddle, flight);
      space.rotation.x = Math.sin(time * 0.03) * 0.09;
      space.rotation.z = Math.sin(time * 0.021) * 0.05;
    },
  };
}
