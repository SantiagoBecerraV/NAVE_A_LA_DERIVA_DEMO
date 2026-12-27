import * as THREE from 'three';
import { createEarth } from '../finale/earth.js';
import { createBuilder } from '../world/builder.js';
import { joinMeshes } from '../world/join.js';
import { createPicture } from '../world/paint.js';
import { createRocket, createRocketMaterials } from '../world/rocket.js';
import { NOISE, noise } from '../world/sunlight.js';

// The space of the first screens and of the story: the sun is at the origin and the planets around it.
// The sizes and the distances are not real, or the planets would be too small to see.
const SKY = [4096, 2048]; // pixels
const STARS = 5200;
const SUN_SIZE = 5.4;
const EARTH_MODEL = 60; // the radius of the model of the Earth, with its moon

// "orbit" is the distance to the sun, and "angle" is the place in it: at 90 degrees it is in front of the sun.
// The three colors go from dark to light. "bands" is for the planets made of gas.
const PLANETS = [
  { name: 'mercury', orbit: 12, angle: 215, size: 0.75, colors: ['#4a4038', '#8b7a6a', '#c9b8a2'], air: '#000000' },
  { name: 'venus', orbit: 19, angle: 342, size: 1.35, colors: ['#a8672c', '#d9a457', '#f5dca6'], air: '#f2b45f', bands: 3 },
  { name: 'earth', orbit: 28, angle: 355, size: 1.6 },
  { name: 'mars', orbit: 37, angle: 45, size: 1.15, colors: ['#5c2414', '#b04f28', '#e09a62'], air: '#d9784a' },
  { name: 'jupiter', orbit: 55, angle: 311, size: 5.6, colors: ['#8d5334', '#d2a37a', '#f6e6cf'], air: '#d9a878', bands: 11 },
  { name: 'saturn', orbit: 76, angle: 60, size: 5.4, colors: ['#a07a4c', '#d8b683', '#f7e7c4'], air: '#e8c48c', bands: 8, ring: [1.35, 2.35] },
  { name: 'uranus', orbit: 97, angle: 276, size: 3, colors: ['#4fa6b4', '#86d3d8', '#c4f1ee'], air: '#8fe6ea', bands: 3 },
  { name: 'neptune', orbit: 116, angle: 246, size: 3, colors: ['#1d3fa8', '#3f73e0', '#8db8ff'], air: '#5b8cff', bands: 4 },
];

export function getPlace(name) {
  const { orbit, angle } = PLANETS.find((planet) => planet.name === name);
  return [Math.cos((angle * Math.PI) / 180) * orbit, 0, Math.sin((angle * Math.PI) / 180) * orbit];
}

const VERTEX = `
  varying vec2 vUv;
  varying vec3 vPlace; // on the object itself, so its drawing turns with it
  varying vec3 vNormal;
  varying vec3 vWorld;
  varying vec3 vMiddle; // of the planet
  void main() {
    vUv = uv;
    vPlace = position;
    vNormal = normalize(mat3(modelMatrix) * normal);
    vMiddle = modelMatrix[3].xyz;
    vec4 world = modelMatrix * vec4(position, 1.0);
    vWorld = world.xyz;
    gl_Position = projectionMatrix * viewMatrix * world;
  }`;

// Where the light of a planet comes from: the sun, and a little from the side of the camera. With only the sun, the
// planets in front of it would be black.
const SIDE_LIGHT = 0.8;
const LIGHT = `
  vec3 getSun(vec3 planet) {
    return normalize(normalize(-planet) + normalize(cameraPosition - planet) * ${SIDE_LIGHT});
  }`;

// Clouds of gas of several colors, and a bright band like the one of our galaxy
const SKY_SHADER = `
  varying vec2 vUv;
  ${NOISE}
  void main() {
    float turn = vUv.x * 6.2831853;
    float up = (vUv.y - 0.5) * 3.1415927;
    vec3 way = vec3(cos(up) * cos(turn), sin(up), cos(up) * sin(turn));
    float bend = getClouds(way * 2.3 + 3.0);
    float big = getClouds(way * 2.0 + bend * 1.9);
    float small = getClouds(way * 5.5 + big * 2.4 + 9.0);
    float side = dot(way, normalize(vec3(0.34, 0.9, 0.28))) + (bend - 0.5) * 0.5;
    float band = exp(-side * side * 9.0);
    float cloud = smoothstep(0.36, 0.86, big * 0.62 + small * 0.46) * (0.22 + 0.95 * band);
    vec3 color = mix(vec3(0.05, 0.13, 0.42), vec3(0.36, 0.12, 0.52), smoothstep(0.36, 0.6, bend));
    color = mix(color, vec3(0.72, 0.24, 0.44), smoothstep(0.5, 0.72, small) * band * 0.75);
    color = mix(color, vec3(0.06, 0.38, 0.5), smoothstep(0.52, 0.7, getClouds(way * 1.7 + 20.0)) * 0.7);
    float dust = smoothstep(0.46, 0.66, getClouds(way * 6.0 + small * 1.5 + 31.0)) * band;
    vec3 result = vec3(0.006, 0.009, 0.026) + color * cloud * (1.0 - dust * 0.75) * 0.62;
    // A little noise hides the steps between two very dark colors.
    float grain = fract(sin(dot(vUv, vec2(12.9898, 78.233))) * 43758.5453) - 0.5;
    gl_FragColor = vec4(result + grain / 1500.0, 1.0);
  }`;

const PLANET_SHADER = `
  uniform vec3 colors[3];
  uniform vec3 air;
  uniform float bands;
  uniform vec2 ring;
  uniform float size;
  varying vec3 vPlace;
  varying vec3 vNormal;
  varying vec3 vWorld;
  varying vec3 vMiddle;
  uniform vec3 pole;
  ${LIGHT}
  ${NOISE}
  void main() {
    vec3 place = normalize(vPlace);
    float value = getClouds(place * 3.1 + getNoise(place * 2.0) * 1.6 + 5.0);
    if (bands > 0.0) {
      float wave = getClouds(place * vec3(3.0, 8.0, 3.0) + 2.0) - 0.5;
      value = getNoise(vec3(1.5, place.y * bands + wave * 1.5, 4.5)) * 0.72 + getClouds(place * vec3(2.5, bands * 2.2, 2.5) + wave) * 0.28;
    }
    vec3 color = mix(colors[0], colors[1], smoothstep(0.2, 0.5, value));
    color = mix(color, colors[2], smoothstep(0.48, 0.78, value));

    vec3 normal = normalize(vNormal);
    vec3 sun = getSun(vMiddle);
    float day = dot(normal, sun);
    float light = smoothstep(-0.1, 1.0, day) * 1.15;
    // The shadow of the ring on the planet
    if (ring.y > 0.0) {
      vec3 start = vWorld - vMiddle;
      float far = -dot(start, pole) / dot(sun, pole);
      float distance = length(start + sun * far) / size;
      if (far > 0.0) light *= 1.0 - 0.72 * smoothstep(ring.x, ring.x + 0.08, distance) * (1.0 - smoothstep(ring.y - 0.1, ring.y, distance));
    }
    float edge = pow(1.0 - max(dot(normal, normalize(cameraPosition - vWorld)), 0.0), 3.0);
    vec3 result = color * (light + 0.012) + air * edge * smoothstep(-0.25, 0.6, day) * 0.75;
    gl_FragColor = vec4(result, 1.0);
    #include <colorspace_fragment>
  }`;

const RING_SHADER = `
  uniform vec2 ring;
  uniform float size;
  varying vec3 vPlace;
  varying vec3 vWorld;
  varying vec3 vMiddle;
  ${LIGHT}
  ${NOISE}
  void main() {
    float distance = length(vPlace.xy) / size;
    float along = (distance - ring.x) / (ring.y - ring.x);
    float lines = 0.5 * getNoise(vec3(along * 13.0, 2.0, 7.0)) + 0.3 * getNoise(vec3(along * 46.0, 5.0, 1.0)) + 0.2 * getNoise(vec3(along * 130.0, 8.0, 3.0));
    float gap = 1.0 - 0.92 * (smoothstep(0.62, 0.635, along) - smoothstep(0.69, 0.705, along)); // the dark one of the real Saturn
    float ends = smoothstep(0.0, 0.05, along) * (1.0 - smoothstep(0.96, 1.0, along));
    // The shadow of the planet on the ring
    vec3 sun = getSun(vMiddle);
    vec3 start = vWorld - vMiddle;
    float behind = dot(start, sun);
    float away = length(start - sun * behind) / size;
    float light = behind < 0.0 ? smoothstep(0.96, 1.05, away) : 1.0;
    vec3 color = mix(vec3(0.42, 0.3, 0.19), vec3(1.0, 0.86, 0.64), lines);
    gl_FragColor = vec4(color * (0.03 + light * 1.05), (0.25 + lines) * gap * ends);
    #include <colorspace_fragment>
  }`;

const SUN_SHADER = `
  uniform float time;
  varying vec3 vPlace;
  varying vec3 vNormal;
  varying vec3 vWorld;
  ${NOISE}
  void main() {
    vec3 place = normalize(vPlace);
    float heat = getClouds(place * 5.0 + vec3(0.0, time * 0.04, 0.0) + getClouds(place * 9.0 - time * 0.03));
    float middle = max(dot(normalize(vNormal), normalize(cameraPosition - vWorld)), 0.0);
    vec3 color = mix(vec3(1.0, 0.2, 0.01), vec3(1.0, 0.72, 0.28), smoothstep(0.3, 0.75, heat) * 0.75 + middle * middle * 0.4);
    gl_FragColor = vec4(color, 1.0);
    #include <colorspace_fragment>
  }`;

// A flat square that always looks at the camera, brighter in its middle
function createGlow(color, strength, size) {
  const glow = new THREE.Mesh(
    new THREE.PlaneGeometry(size, size),
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: { color: { value: new THREE.Color(color) }, strength: { value: strength } },
      vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `
        uniform vec3 color;
        uniform float strength;
        varying vec2 vUv;
        void main() {
          float far = length(vUv - 0.5) * 2.0;
          float edge = 1.0 - smoothstep(0.3, 1.0, far);
          float light = (exp(-far * 5.5) * 0.55 + 0.007 / (far * far + 0.007)) * edge;
          gl_FragColor = vec4(mix(color, vec3(1.0, 0.9, 0.75), light * 0.6) * light * strength, 1.0);
          #include <colorspace_fragment>
        }`,
    }),
  );
  return glow;
}

function createStars() {
  const positions = [];
  const colors = [];
  const sizes = [];
  const color = new THREE.Color();
  for (let i = 0; i < STARS; i++) {
    const place = new THREE.Vector3().randomDirection().multiplyScalar(850);
    positions.push(...place);
    const big = Math.random() ** 9; // almost all of them are small
    color.setHSL(Math.random() > 0.75 ? 0.07 : 0.6, 0.65, 0.72 + big * 0.2).multiplyScalar(0.35 + Math.random() * 0.5 + big);
    colors.push(color.r, color.g, color.b);
    sizes.push(1.5 + big * 4.5);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.setAttribute('size', new THREE.Float32BufferAttribute(sizes, 1));
  return new THREE.Points(
    geometry,
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexColors: true,
      vertexShader: `
        attribute float size;
        varying vec3 vColor;
        void main() {
          vColor = color;
          gl_PointSize = size;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }`,
      fragmentShader: `
        varying vec3 vColor;
        void main() {
          float light = 1.0 - smoothstep(0.15, 0.5, length(gl_PointCoord - 0.5));
          gl_FragColor = vec4(vColor * light, 1.0);
          #include <colorspace_fragment>
        }`,
    }),
  );
}

function createOrbit(radius) {
  const points = Array.from({ length: 257 }, (_, i) => new THREE.Vector3(Math.cos((i / 128) * Math.PI) * radius, 0, Math.sin((i / 128) * Math.PI) * radius));
  const material = new THREE.LineBasicMaterial({ color: 0x9fc4ff, transparent: true, opacity: 0.2, depthWrite: false, toneMapped: false });
  return new THREE.Line(new THREE.BufferGeometry().setFromPoints(points), material);
}

// Returns the group that turns, without the place of the planet.
function createPlanet({ size, colors, air, bands = 0, ring }) {
  const group = new THREE.Group();
  const lean = new THREE.Euler(0.42, 0, 0.24);
  const pole = new THREE.Vector3(0, 1, 0).applyEuler(lean);
  const uniforms = {
    noise,
    colors: { value: colors.map((color) => new THREE.Color(color)) },
    air: { value: new THREE.Color(air) },
    bands: { value: bands },
    ring: { value: new THREE.Vector2(...(ring ?? [0, 0])) },
    size: { value: size },
    pole: { value: pole },
  };
  const ball = new THREE.Mesh(new THREE.SphereGeometry(size, 96, 64), new THREE.ShaderMaterial({ uniforms, vertexShader: VERTEX, fragmentShader: PLANET_SHADER }));
  group.add(ball);
  group.rotation.copy(lean);
  if (ring) {
    const disc = new THREE.Mesh(
      new THREE.RingGeometry(size * ring[0], size * ring[1], 160),
      new THREE.ShaderMaterial({ uniforms, transparent: true, depthWrite: false, side: THREE.DoubleSide, vertexShader: VERTEX, fragmentShader: RING_SHADER }),
    );
    disc.rotation.x = Math.PI / 2;
    group.add(disc);
  }
  return { group, ball };
}

export function createSolarSystem(earthPictures) {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(45, 1, 0.02, 2000);
  const picture = createPicture(SKY, SKY_SHADER, { noise });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(900, 48, 32), new THREE.MeshBasicMaterial({ map: picture.texture, side: THREE.BackSide, toneMapped: false }));
  picture.texture.colorSpace = THREE.SRGBColorSpace;
  const stars = createStars();
  scene.add(sky, stars);

  const sun = new THREE.Mesh(new THREE.SphereGeometry(SUN_SIZE, 64, 48), new THREE.ShaderMaterial({ uniforms: { noise, time: { value: 0 } }, vertexShader: VERTEX, fragmentShader: SUN_SHADER }));
  const glow = createGlow('#ff9a3d', 1, 92);
  scene.add(sun, glow);

  const balls = [];
  const earthPlan = PLANETS.find(({ name }) => name === 'earth');
  const earthPlace = new THREE.Vector3(...getPlace('earth'));
  const earthLight = new THREE.Vector3();
  const earth = createEarth(EARTH_MODEL, earthPictures, earthLight);
  earth.group.scale.setScalar(earthPlan.size / EARTH_MODEL);
  for (const plan of PLANETS) {
    scene.add(createOrbit(plan.orbit));
    const planet = plan.name === 'earth' ? earth : createPlanet(plan);
    planet.group.position.set(...getPlace(plan.name));
    scene.add(planet.group);
    if (planet.ball) balls.push(planet.ball);
  }

  const ship = new THREE.Group();
  const materials = createRocketMaterials();
  const rocket = createRocket(createBuilder(ship, [], {}), materials);
  ship.add(rocket.group);
  joinMeshes(ship);
  scene.add(ship);
  const shipLight = new THREE.Vector3();
  for (const { uniforms } of Object.values(materials)) if (uniforms?.sun) uniforms.sun.value = shipLight;
  const flash = createGlow('#ff7a2e', 0, 1);
  scene.add(flash);

  // The same light as in the shader. The ship needs more, because its details are small.
  function setLight(light, place, side) {
    const toCamera = camera.position.clone().sub(place).normalize();
    light.copy(place).negate().normalize().addScaledVector(toCamera, side).normalize();
    return toCamera;
  }

  return {
    scene,
    camera,
    pictures: [picture, ...earthPictures],
    // Where the camera is, and the point where it looks
    look([x, y, z, lookX, lookY, lookZ]) {
      camera.position.set(x, y, z);
      camera.lookAt(lookX, lookY, lookZ);
      sky.position.copy(camera.position);
      stars.position.copy(camera.position);
      glow.quaternion.copy(camera.quaternion);
      flash.quaternion.copy(camera.quaternion);
      setLight(earthLight, earthPlace, SIDE_LIGHT);
    },
    // "angles" are the turns of the ship around x, y and z. Its nose looks to -z. "blast" is the fire of the accident.
    // Call it after "look".
    setShip({ place, angles, size, push, blast = 0 }) {
      ship.position.set(...place);
      ship.rotation.set(...angles, 'YXZ');
      ship.scale.setScalar(size);
      rocket.setPush(push);
      const toCamera = setLight(shipLight, ship.position, 1.7);
      flash.position.set(0, 0, 4.4).applyEuler(ship.rotation).multiplyScalar(size).add(ship.position).addScaledVector(toCamera, size);
      flash.scale.setScalar(Math.max(0.001, size * 22 * blast));
      flash.material.uniforms.strength.value = blast * 1.6;
    },
    // Time in seconds
    animate(time) {
      sun.material.uniforms.time.value = time;
      for (const ball of balls) ball.rotation.y = time * 0.03;
      earth.group.rotation.y = time * 0.02 - 1;
    },
  };
}
