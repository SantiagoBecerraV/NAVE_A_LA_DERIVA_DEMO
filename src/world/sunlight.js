import * as THREE from 'three';

// Materials for the things outside the ship. The sun lights them, and the lamps of the ship do not.
export const SUN = new THREE.Vector3(0.75, 0.45, 0.5).normalize();

const VERTEX = `
  varying vec2 vUv;
  varying vec3 vNormal;
  varying vec3 vWorld;
  varying vec3 vPlace; // on the object itself, so its drawing turns with it
  void main() {
    vUv = uv;
    vPlace = position;
    vNormal = normalize(mat3(modelMatrix) * normal);
    vec4 world = modelMatrix * vec4(position, 1.0);
    vWorld = world.xyz;
    gl_Position = projectionMatrix * viewMatrix * world;
  }`;

// "map" is the drawing of the surface and "glow" is what shines at night, like windows. "repeat" is for both.
// For the things that the player sees very close: "bump" (meters) makes the dark lines of the map deep, and
// "shine" is how much they shine, from paint (0.3) to glass (2).
export function createSunMaterial({ color = 0xffffff, map, glow, repeat = [1, 1], bump = 0, shine = 0 }) {
  return new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    defines: { ...(map && { HAS_MAP: '' }), ...(glow && { HAS_GLOW: '' }), ...(bump && { HAS_BUMP: '' }), ...(shine && { IS_CLOSE: '' }) },
    uniforms: {
      sun: { value: SUN },
      color: { value: new THREE.Color(color) },
      map: { value: map },
      glow: { value: glow },
      repeat: { value: new THREE.Vector2(...repeat) },
      bump: { value: bump },
      shine: { value: shine },
    },
    vertexShader: VERTEX,
    fragmentShader: `
      uniform vec3 sun;
      uniform vec3 color;
      uniform sampler2D map;
      uniform sampler2D glow;
      uniform vec2 repeat;
      uniform float bump;
      uniform float shine;
      varying vec2 vUv;
      varying vec3 vNormal;
      varying vec3 vWorld;
      float getHeight(vec2 place) { return dot(texture2D(map, place * repeat).rgb, vec3(0.33)); }
      void main() {
        vec3 eye = normalize(cameraPosition - vWorld);
        vec3 normal = normalize(gl_FrontFacing ? vNormal : -vNormal);
        vec3 base = color;
        #ifdef HAS_MAP
          base *= texture2D(map, vUv * repeat).rgb;
        #endif
        #ifdef HAS_BUMP
          // How the height changes to the next point of the screen says how much the surface leans there.
          vec3 wayX = dFdx(vWorld);
          vec3 wayY = dFdy(vWorld);
          float height = getHeight(vUv);
          vec3 sideX = cross(wayY, normal);
          vec3 sideY = cross(normal, wayX);
          float size = dot(wayX, sideX);
          vec3 lean = (getHeight(vUv + dFdx(vUv)) - height) * sideX + (getHeight(vUv + dFdy(vUv)) - height) * sideY;
          normal = normalize(abs(size) * normal - sign(size) * lean * bump);
        #endif
        float light = max(dot(normal, sun), 0.0);
        float edge = pow(1.0 - max(dot(normal, eye), 0.0), 3.0); // a little blue light of the sky
        float mirror = max(dot(reflect(-sun, normal), eye), 0.0);
        #ifdef IS_CLOSE
          // A wide soft shine, a small strong one, and the light that comes back from the planet
          float glare = light * (pow(mirror, 7.0) * 0.16 + pow(mirror, 70.0) * 0.9) * shine;
          vec3 planet = vec3(0.34, 0.27, 0.22) * max(dot(normal, normalize(vec3(-0.75, -0.3, -1.0))), 0.0);
          vec3 result = base * (0.035 + light * 1.25 + planet) + glare * (0.35 + base) + edge * vec3(0.05, 0.09, 0.14) * (0.5 + shine);
        #else
          vec3 result = base * (0.1 + light * 1.1) + pow(mirror, 30.0) * 0.3 + edge * vec3(0.05, 0.09, 0.14);
        #endif
        #ifdef HAS_GLOW
          result += texture2D(glow, vUv * repeat).rgb;
        #endif
        gl_FragColor = vec4(result, 1.0);
        #include <colorspace_fragment>
      }`,
  });
}

// Random soft spots, from 0 to 1. "getClouds" adds spots of many sizes. The random numbers are in a small cube of
// 64 x 64 x 64: a shader that calculates them takes the graphics card many seconds to prepare, the first time that
// somebody opens the game. Every material with NOISE needs "noise" in its uniforms.
const CUBE = 64;

function createNoiseTexture() {
  // Always the same numbers, so the clouds and the storms are always in the same place.
  let number = 7;
  const values = Uint8Array.from({ length: CUBE ** 3 }, () => {
    number = (number * 16807) % 2147483647;
    return number / 8388608;
  });
  const texture = new THREE.Data3DTexture(values, CUBE, CUBE, CUBE);
  texture.format = THREE.RedFormat;
  texture.minFilter = texture.magFilter = THREE.LinearFilter;
  texture.wrapS = texture.wrapT = texture.wrapR = THREE.RepeatWrapping;
  texture.unpackAlignment = 1;
  texture.needsUpdate = true;
  return texture;
}
export const noise = { value: createNoiseTexture() };

export const NOISE = `
  uniform highp sampler3D noise;
  float getNoise(vec3 p) {
    vec3 f = fract(p);
    return texture(noise, (floor(p) + f * f * (3.0 - 2.0 * f) + 0.5) / ${CUBE}.0).r;
  }
  float getClouds(vec3 p) {
    float value = 0.0;
    float size = 0.5;
    for (int i = 0; i < 5; i++) {
      value += size * getNoise(p);
      p = p * 2.03 + 7.1;
      size *= 0.5;
    }
    return value;
  }`;

// A small planet of three colors: valleys, land and mountains. "spots" says how many there are in each direction:
// with a big number in the middle, they look like the bands of a gas planet.
export function createWorldMaterial([valley, land, mountain], spots) {
  return new THREE.ShaderMaterial({
    uniforms: {
      noise,
      valley: { value: new THREE.Color(valley) },
      land: { value: new THREE.Color(land) },
      mountain: { value: new THREE.Color(mountain) },
      spots: { value: new THREE.Vector3(...spots) },
    },
    vertexShader: VERTEX,
    fragmentShader: `
      uniform vec3 valley;
      uniform vec3 land;
      uniform vec3 mountain;
      uniform vec3 spots;
      varying vec3 vNormal;
      varying vec3 vWorld;
      varying vec3 vPlace;
      ${NOISE}
      void main() {
        vec3 place = normalize(vPlace);
        float height = getClouds(place * spots + getNoise(place * 3.0) * 0.8 + 4.0);
        vec3 color = mix(valley, land, smoothstep(0.38, 0.5, height));
        color = mix(color, mountain, smoothstep(0.54, 0.68, height));
        vec3 normal = normalize(vNormal);
        float light = 0.35 + 0.75 * max(dot(normal, normalize(vec3(0.4, 0.8, 0.6))), 0.0);
        float edge = pow(1.0 - max(dot(normal, normalize(cameraPosition - vWorld)), 0.0), 2.5);
        gl_FragColor = vec4(color * light + edge * mountain * 0.6, 1.0);
        #include <colorspace_fragment>
      }`,
  });
}

// Something made of light: bright edges and thin lines that go up. "time" moves the lines.
export function createHologramMaterial(color) {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: { color: { value: new THREE.Color(color) }, time: { value: 0 } },
    vertexShader: VERTEX,
    fragmentShader: `
      uniform vec3 color;
      uniform float time;
      varying vec3 vNormal;
      varying vec3 vWorld;
      void main() {
        float edge = 1.0 - abs(dot(normalize(vNormal), normalize(cameraPosition - vWorld)));
        float lines = 0.72 + 0.28 * sin(vWorld.y * 420.0 - time * 5.0);
        gl_FragColor = vec4(color * lines * (0.04 + 0.6 * edge * edge), 1.0);
        #include <colorspace_fragment>
      }`,
  });
}
