import * as THREE from 'three';
import { NOISE, SUN } from '../world/sunlight.js';

// The Earth. The coasts are simple outlines (longitude and latitude, in degrees), and the shader makes them natural.
const LANDS = [
  // Africa and Madagascar
  [[-17, 15], [-16, 21], [-10, 29], [-6, 35], [10, 37], [11, 33], [20, 31], [32, 31], [35, 28], [37, 21], [43, 12], [51, 12], [48, 5], [41, -2], [40, -15], [35, -20], [35, -24], [32, -29], [27, -34], [19, -35], [15, -27], [12, -17], [13, -9], [9, -1], [9, 4], [4, 6], [-4, 5], [-8, 4], [-13, 8]],
  [[44, -25], [47, -25], [50, -16], [49, -12], [44, -17]],
  // Europe and Asia
  [[-9, 37], [-9, 43], [-2, 44], [-1, 46], [-5, 48], [2, 51], [8, 54], [8, 57], [11, 56], [12, 54], [20, 55], [24, 59], [30, 60], [22, 60], [21, 63], [25, 66], [18, 61], [17, 57], [13, 55], [11, 59], [5, 59], [6, 63], [15, 69], [28, 71], [41, 67], [44, 68], [60, 69], [68, 73], [80, 73], [105, 78], [113, 74], [130, 72], [160, 70], [180, 68], [178, 63], [163, 60], [162, 55], [156, 51], [155, 59], [142, 59], [135, 54], [141, 52], [140, 46], [130, 42], [129, 36], [126, 35], [125, 39], [121, 40], [118, 38], [122, 37], [119, 34], [122, 30], [120, 25], [114, 22], [108, 21], [106, 18], [109, 13], [105, 9], [100, 13], [103, 2], [101, 4], [98, 9], [97, 17], [94, 17], [91, 22], [87, 21], [80, 15], [80, 11], [77, 8], [73, 17], [72, 21], [67, 24], [57, 26], [51, 28], [48, 30], [52, 25], [56, 26], [59, 22], [52, 16], [44, 13], [39, 21], [35, 28], [34, 31], [36, 36], [27, 37], [26, 40], [30, 41], [41, 41], [38, 45], [31, 46], [28, 42], [23, 40], [24, 37], [22, 37], [19, 42], [13, 45], [18, 40], [16, 38], [10, 44], [4, 43], [0, 39], [-5, 36]],
  // Islands: Great Britain, Ireland, Iceland, Japan, Indonesia, New Guinea and the Philippines
  [[-5, 50], [1, 51], [0, 53], [-2, 56], [-3, 59], [-6, 57], [-4, 54], [-5, 52]],
  [[-10, 52], [-6, 52], [-6, 55], [-9, 55]],
  [[-24, 65], [-18, 63], [-14, 65], [-17, 66.5], [-22, 66]],
  [[130, 32], [135, 34], [140, 35], [142, 40], [145, 44], [141, 45], [139, 38], [133, 36]],
  [[95, 5], [104, -3], [106, -6], [101, -2]],
  [[109, 1], [113, -3], [116, -3], [119, 5], [116, 7]],
  [[105, -6], [114, -7], [114, -9], [106, -7.5]],
  [[119, -5], [121, -3], [125, 1], [120, 1]],
  [[131, -1], [141, -3], [150, -10], [143, -9], [138, -8], [133, -4]],
  [[120, 18], [124, 13], [126, 7], [122, 8], [120, 14]],
  // Australia, Tasmania and New Zealand
  [[114, -22], [122, -18], [130, -12], [136, -12], [140, -17], [142, -11], [146, -19], [153, -25], [153, -31], [150, -37], [144, -38], [138, -35], [131, -31], [124, -33], [115, -34]],
  [[145, -41], [148, -41], [147, -43.5]],
  [[173, -35], [178, -38], [174, -41], [167, -46], [171, -42]],
  // North America, Greenland and islands
  [[-168, 66], [-162, 70], [-150, 71], [-128, 70], [-115, 68], [-95, 68], [-94, 72], [-82, 69], [-87, 64], [-94, 60], [-92, 57], [-82, 55], [-79, 51], [-77, 56], [-78, 62], [-70, 61], [-65, 59], [-56, 53], [-60, 50], [-66, 50], [-65, 46], [-70, 43], [-74, 40], [-76, 35], [-81, 31], [-80, 25], [-83, 30], [-90, 29], [-97, 27], [-97, 22], [-94, 18], [-90, 21], [-87, 21], [-88, 16], [-83, 15], [-83, 10], [-79, 9], [-81, 7], [-86, 11], [-94, 16], [-105, 20], [-109, 26], [-114, 31], [-110, 24], [-116, 31], [-121, 35], [-124, 41], [-124, 48], [-130, 54], [-140, 60], [-152, 59], [-160, 55], [-158, 58], [-165, 61]],
  [[-45, 60], [-40, 65], [-22, 70], [-20, 80], [-35, 83], [-60, 82], [-68, 76], [-55, 70], [-52, 65]],
  [[-80, 73], [-68, 68], [-64, 63], [-72, 64], [-78, 70]],
  [[-84, 22], [-78, 22], [-74, 20], [-78, 20]],
  [[-74, 19.5], [-69, 19], [-69, 18], [-74, 18]],
  // South America and Antarctica
  [[-79, 9], [-72, 12], [-62, 10], [-52, 5], [-50, 0], [-35, -6], [-39, -14], [-41, -22], [-48, -26], [-54, -34], [-58, -37], [-62, -40], [-66, -45], [-68, -52], [-72, -54], [-75, -48], [-73, -38], [-71, -30], [-70, -18], [-76, -14], [-81, -5], [-80, 1], [-77, 6]],
  [[-180, -78], [-150, -76], [-110, -73], [-75, -72], [-60, -64], [-58, -72], [-35, -78], [-10, -71], [30, -69], [80, -67], [130, -66], [165, -71], [180, -78], [180, -90], [-180, -90]],
];

// White land on black sea, with soft edges
function createLandTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 2048;
  canvas.height = 1024;
  const context = canvas.getContext('2d');
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.filter = 'blur(5px)';
  context.fillStyle = '#ffffff';
  for (const land of LANDS) {
    context.beginPath();
    for (const [longitude, latitude] of land) context.lineTo(((longitude + 180) / 360) * canvas.width, ((90 - latitude) / 180) * canvas.height);
    context.fill();
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  return texture;
}

const VERTEX = `
  varying vec2 vUv;
  varying vec3 vPlace;
  varying vec3 vNormal;
  varying vec3 vWorld;
  void main() {
    vUv = uv;
    vPlace = normalize(position);
    vNormal = normalize(mat3(modelMatrix) * normal);
    vec4 world = modelMatrix * vec4(position, 1.0);
    vWorld = world.xyz;
    gl_Position = projectionMatrix * viewMatrix * world;
  }`;

// Returns the group and "update", that turns it a little.
export function createEarth(radius) {
  const group = new THREE.Group();
  const uniforms = { land: { value: createLandTexture() }, sun: { value: SUN }, time: { value: 0 } };
  const ground = new THREE.Mesh(
    new THREE.SphereGeometry(radius, 128, 96),
    new THREE.ShaderMaterial({
      uniforms,
      vertexShader: VERTEX,
      fragmentShader: `
        uniform sampler2D land;
        uniform vec3 sun;
        uniform float time;
        varying vec2 vUv;
        varying vec3 vPlace;
        varying vec3 vNormal;
        varying vec3 vWorld;
        ${NOISE}
        void main() {
          vec3 normal = normalize(vNormal);
          vec3 eye = normalize(cameraPosition - vWorld);
          float day = dot(normal, sun);

          // Small random movements break the straight lines of the coasts.
          vec2 push = vec2(getClouds(vPlace * 9.0), getClouds(vPlace * 9.0 + 20.0)) - 0.48;
          float coast = texture2D(land, vUv + push * vec2(0.016, 0.026)).r + (getClouds(vPlace * 30.0) - 0.48) * 0.35;
          float isLand = smoothstep(0.42, 0.52, coast);
          float height = getClouds(vPlace * 14.0 + 3.0);
          float north = abs(vPlace.y);

          vec3 sea = mix(vec3(0.004, 0.025, 0.1), vec3(0.01, 0.12, 0.2), smoothstep(0.02, 0.45, coast));
          vec3 forest = mix(vec3(0.025, 0.09, 0.02), vec3(0.09, 0.17, 0.04), height);
          vec3 desert = mix(vec3(0.42, 0.27, 0.12), vec3(0.6, 0.44, 0.24), height);
          float dry = smoothstep(0.2, 0.36, north) * (1.0 - smoothstep(0.5, 0.64, north));
          vec3 ground = mix(forest, desert, smoothstep(0.3, 0.62, dry * 0.75 + (getClouds(vPlace * 5.0 + 9.0) - 0.45) * 0.9));
          ground = mix(ground, vec3(0.2, 0.16, 0.12), smoothstep(0.58, 0.72, height));
          ground = mix(ground, vec3(0.85, 0.9, 0.95), smoothstep(0.86, 0.94, north + (height - 0.5) * 0.12));
          vec3 color = mix(sea, ground, isLand);
          float ice = smoothstep(0.93, 0.96, north + (height - 0.5) * 0.1);
          color = mix(color, vec3(0.8, 0.88, 0.95), ice);

          // Clouds, with their shadow on the ground
          vec3 wind = vPlace * vec3(3.2, 5.0, 3.2) + vec3(time * 0.012, 0.0, time * 0.008);
          float cover = getClouds(wind + getClouds(wind * 1.7) * 1.5);
          float cloud = smoothstep(0.5, 0.72, cover);
          color *= 1.0 - 0.35 * smoothstep(0.46, 0.6, cover);
          float light = max(day, 0.0);
          float shine = pow(max(dot(reflect(-sun, normal), eye), 0.0), 26.0) * (1.0 - isLand) * (1.0 - cloud);
          vec3 result = color * (0.015 + light * 2.0) + shine * vec3(0.55, 0.5, 0.4);
          // At night the cities are visible.
          float city = smoothstep(0.6, 0.75, getNoise(vPlace * 90.0)) * smoothstep(0.42, 0.6, getClouds(vPlace * 11.0)) * isLand * (1.0 - ice);
          result += city * vec3(1.0, 0.65, 0.25) * smoothstep(0.08, -0.12, day) * 0.8;
          result = mix(result, vec3(0.95, 0.97, 1.0) * (0.012 + light * 1.05), cloud * 0.92);
          // The air is blue at the edge.
          float edge = pow(1.0 - max(dot(normal, eye), 0.0), 2.6);
          result += edge * vec3(0.16, 0.42, 1.0) * smoothstep(-0.25, 0.5, day) * 1.1;
          gl_FragColor = vec4(result, 1.0);
          #include <colorspace_fragment>
        }`,
    }),
  );
  const air = new THREE.Mesh(
    new THREE.SphereGeometry(radius * 1.09, 96, 64),
    new THREE.ShaderMaterial({
      uniforms,
      transparent: true,
      depthWrite: false,
      side: THREE.BackSide,
      blending: THREE.AdditiveBlending,
      vertexShader: VERTEX,
      fragmentShader: `
        uniform vec3 sun;
        varying vec3 vNormal;
        varying vec3 vWorld;
        void main() {
          vec3 normal = normalize(vNormal);
          float edge = clamp(dot(normal, -normalize(cameraPosition - vWorld)) * 2.4, 0.0, 1.0);
          gl_FragColor = vec4(vec3(0.12, 0.36, 1.0) * pow(edge, 3.0) * smoothstep(-0.35, 0.55, dot(normal, sun)), 1.0);
          #include <colorspace_fragment>
        }`,
    }),
  );
  group.add(ground, air);
  // America is in front at the start.
  ground.rotation.set(0.3, 5.7, 0.1);
  return {
    group,
    update(seconds) {
      uniforms.time.value += seconds;
      ground.rotation.y += seconds * 0.012;
    },
  };
}
