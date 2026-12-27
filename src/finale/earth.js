import * as THREE from 'three';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { NOISE } from '../world/sunlight.js';

// The Earth. The coasts, the deserts and the mountains are simple drawings (longitude and latitude, in degrees), and
// two shaders paint the details over them only once, in two big images. So each frame is fast to draw.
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
// Lakes and closed seas: longitude, latitude and half of its size in both directions
const LAKES = [
  [51, 42, 2.2, 4.6], [-88, 47.7, 3.2, 0.9], [-87, 43.8, 0.9, 2.2], [-82, 44.8, 1.6, 1.3], [-80, 42.6, 2.6, 0.6], [33, -1, 1.4, 1.3],
  [-121, 66, 2, 1], [-114, 61.5, 2.6, 0.7], [-98, 52.5, 0.9, 1.7], [108, 53.5, 0.6, 2], [30, -6, 0.4, 2.6], [59.5, 45, 1, 1],
];
// The same for the dry places. The last number is how dry it is.
const DRY = [
  [5, 23, 24, 9, 1], [25, 23, 14, 9, 1], [47, 22, 11, 9, 1], [60, 31, 10, 6, 0.85], [71, 27, 5, 4, 0.85], [62, 42, 12, 5, 0.75],
  [83, 39, 9, 3, 1], [104, 43, 13, 4, 0.85], [128, -25, 15, 8, 1], [141, -27, 7, 7, 0.8], [20, -24, 7, 6, 0.7], [14, -21, 3, 8, 0.9],
  [46, 6, 6, 6, 0.75], [-112, 34, 7, 5, 0.85], [-104, 28, 5, 6, 0.75], [-114, 28, 2, 5, 0.9], [-116, 41, 5, 4, 0.6], [-70, -23, 2.5, 8, 1],
  [-68, -45, 4, 8, 0.7], [-102, 40, 6, 9, 0.42], [72, 48, 18, 4, 0.45], [10, 14, 26, 3, 0.45], [-41, -9, 5, 5, 0.45], [-4, 39, 4, 3, 0.45],
  [35, 39, 7, 2, 0.45], [38, -2, 5, 6, 0.42], [77, 19, 4, 7, 0.4], [25, -31, 7, 3, 0.45],
];
// The mountains: the width, how high they are and the points of each line
const MOUNTAINS = [
  [2.6, 0.8, [-150, 62], [-135, 60], [-125, 54], [-116, 49], [-110, 43], [-106, 38], [-106, 33], [-104, 26], [-100, 20], [-92, 15]],
  [1.4, 0.7, [-123, 49], [-121, 44], [-119, 37]], [1.6, 0.4, [-84, 35], [-78, 40], [-71, 45]],
  [2.2, 1, [-73, 10], [-76, 3], [-79, -4], [-75, -12], [-69, -18], [-68, -26], [-70, -34], [-72, -45], [-72, -52]],
  [1.4, 0.8, [6, 45], [10, 46.5], [14, 47]], [1.2, 0.5, [18, 49], [24, 48], [25, 45.5]], [2, 0.6, [7, 60], [13, 64], [20, 68]],
  [1.2, 0.8, [39, 43.5], [47, 41.5]], [2, 0.7, [44, 37], [50, 32], [56, 28]], [2.4, 1, [66, 35], [73, 36], [78, 32], [84, 28.5], [90, 28], [97, 28]],
  [6, 0.6, [80, 34], [90, 34], [98, 33]], [1.8, 0.8, [70, 41], [80, 42], [88, 43]], [2.6, 0.5, [86, 49], [96, 50], [105, 52], [115, 56], [130, 60], [140, 65]],
  [1.4, 0.4, [60, 50], [60, 60], [66, 68]], [2.6, 0.6, [38, 6], [39, 12]], [2, 0.4, [30, -5], [36, 0]], [1.6, 0.6, [-7, 31], [2, 34], [8, 36]],
  [1.6, 0.5, [28, -30], [31, -25]], [1.6, 0.4, [146, -19], [151, -28], [148, -36]], [1, 0.7, [168, -45], [172, -42]], [1, 0.6, [137, 35], [140, 39]], [1.2, 0.7, [136, -4], [146, -6]],
];
const SUN = new THREE.Vector3(0.84, 0.36, 0.52).normalize(); // more to the side than in the other scenes, so a part is at night
const MOON = { radius: 5.2, place: [84, 44, -30] };
const SIZE = [4096, 2048]; // pixels of the two images

// Three drawings in one: the land is red, the dry places are green and the mountains are blue.
function createMapTexture() {
  const canvas = document.createElement('canvas');
  [canvas.width, canvas.height] = [2048, 1024];
  const context = canvas.getContext('2d');
  const toX = (longitude) => ((longitude + 180) / 360) * canvas.width;
  const toY = (latitude) => ((90 - latitude) / 180) * canvas.height;
  const degree = canvas.width / 360;
  const drawSpot = ([longitude, latitude, sizeX, sizeY]) => {
    context.beginPath();
    context.ellipse(toX(longitude), toY(latitude), sizeX * degree, sizeY * degree, 0, 0, Math.PI * 2);
    context.fill();
  };
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.filter = 'blur(4px)';
  context.fillStyle = '#ff0000';
  for (const land of LANDS) {
    context.beginPath();
    for (const [longitude, latitude] of land) context.lineTo(toX(longitude), toY(latitude));
    context.fill();
  }
  context.filter = 'blur(2px)';
  context.fillStyle = '#000000';
  LAKES.forEach(drawSpot);
  context.globalCompositeOperation = 'lighter';
  context.filter = 'blur(14px)';
  for (const spot of DRY) {
    context.fillStyle = `rgb(0 ${Math.round(spot[4] * 255)} 0)`;
    drawSpot(spot);
  }
  context.filter = 'blur(6px)';
  context.lineCap = context.lineJoin = 'round';
  for (const [width, height, ...points] of MOUNTAINS) {
    context.strokeStyle = `rgb(0 0 ${Math.round(height * 255)})`;
    context.lineWidth = width * 2 * degree;
    context.beginPath();
    for (const [longitude, latitude] of points) context.lineTo(toX(longitude), toY(latitude));
    context.stroke();
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  return texture;
}

// What both images need to know of a point: where it is, and if there is land, how dry and how high it is.
const POINT = `
  uniform sampler2D map;
  varying vec2 vUv;
  ${NOISE}
  float getSpots(vec3 p, int sizes) {
    float value = 0.0;
    float size = 0.5;
    for (int i = 0; i < sizes; i++) {
      value += size * (getNoise(p) - 0.5);
      p = p.yzx * 2.03 + 7.1;
      size *= 0.55;
    }
    return value * 2.0; // from -1 to 1, and almost always close to 0
  }
  // Sharp lines, like the top of the mountains
  float getRidges(vec3 p) {
    float value = 0.0;
    float size = 0.55;
    for (int i = 0; i < 5; i++) {
      float line = 1.0 - abs(getNoise(p) * 2.0 - 1.0);
      value += size * line * line;
      p = p.yzx * 2.1 + 3.7;
      size *= 0.5;
    }
    return value;
  }
  vec3 place;
  float latitude; // from -1 to 1
  float coast; // more than 0.5 is land
  float dry;
  float height;
  void findPoint() {
    float turn = vUv.x * 6.2831853;
    float down = (1.0 - vUv.y) * 3.1415927;
    place = vec3(-cos(turn) * sin(down), cos(down), sin(turn) * sin(down));
    latitude = 1.0 - down / 1.5707963;
    // Small random movements break the straight lines of the drawings.
    vec2 push = vec2(getSpots(place * 7.0, 5), getSpots(place * 7.0 + 31.0, 5)) * 0.018;
    push += vec2(getSpots(place * 38.0, 4), getSpots(place * 38.0 + 17.0, 4)) * 0.006;
    vec3 drawing = texture2D(map, vUv + push * vec2(0.5 / max(0.3, sin(down)), 1.0)).rgb;
    coast = drawing.r + getSpots(place * 70.0, 5) * 0.3;
    dry = clamp(drawing.g + getSpots(place * 9.0, 6) * 0.4, 0.0, 1.0);
    height = drawing.b * (0.25 + 0.95 * getRidges(place * 17.0)) + 0.16 * getRidges(place * 26.0 + 5.0) + 0.05 * getSpots(place * 150.0, 3);
  }`;

// The colors of the ground and of the sea, and how much water there is (0 or 1)
const COLOR_SHADER = `
  ${POINT}
  void main() {
    findPoint();
    float isLand = smoothstep(0.47, 0.53, coast);
    float north = abs(latitude);
    float spots = getSpots(place * 24.0, 6);
    float cold = north * 1.5 + height * 0.5 + spots * 0.1;

    vec3 sea = mix(vec3(0.0015, 0.0075, 0.03), vec3(0.003, 0.02, 0.055), 0.5 + getSpots(place * 4.0, 6));
    vec3 shore = mix(vec3(0.01, 0.12, 0.15), vec3(0.01, 0.045, 0.06), smoothstep(0.25, 0.5, north));
    sea = mix(sea, shore, pow(smoothstep(0.02, 0.5, coast + spots * 0.12), 2.0));

    vec3 jungle = mix(vec3(0.01, 0.034, 0.008), vec3(0.028, 0.06, 0.014), 0.5 + spots);
    vec3 forest = mix(vec3(0.02, 0.042, 0.015), vec3(0.055, 0.08, 0.026), 0.5 + spots);
    vec3 grass = mix(vec3(0.085, 0.1, 0.034), vec3(0.17, 0.15, 0.065), 0.5 + spots);
    vec3 sand = mix(vec3(0.33, 0.2, 0.1), vec3(0.55, 0.4, 0.24), clamp(0.5 + getSpots(place * 13.0 + 4.0, 6) * 1.4, 0.0, 1.0));
    vec3 tundra = mix(vec3(0.08, 0.075, 0.045), vec3(0.15, 0.13, 0.09), 0.5 + spots);
    vec3 rock = mix(vec3(0.1, 0.075, 0.055), vec3(0.2, 0.16, 0.13), 0.5 + spots);
    vec3 snow = vec3(0.72, 0.78, 0.84);
    vec3 ground = mix(jungle, forest, smoothstep(0.12, 0.32, north + spots * 0.1));
    ground = mix(ground, grass, smoothstep(0.16, 0.42, dry));
    ground = mix(ground, sand, smoothstep(0.42, 0.72, dry));
    ground = mix(ground, tundra, smoothstep(0.92, 1.06, cold));
    ground = mix(ground, rock, smoothstep(0.42, 0.7, height) * 0.8);
    ground = mix(ground, snow, smoothstep(0.84, 1.04, height + north * 0.35 - dry * 0.2));
    ground = mix(ground, snow, smoothstep(1.1, 1.2, cold));
    // Greenland is always white, and Siberia is not.
    float west = smoothstep(0.03, 0.0, abs(vUv.x - 0.387) - 0.045) * smoothstep(0.66, 0.7, latitude);
    ground = mix(ground, snow, west);

    float ice = max(smoothstep(0.86, 0.9, latitude + spots * 0.12), smoothstep(0.76, 0.8, -latitude + spots * 0.12));
    float water = (1.0 - isLand) * (1.0 - ice);
    vec3 color = mix(mix(sea, snow * 0.9, ice), ground, isLand);
    gl_FragColor = vec4(sqrt(color), water); // the square root keeps the dark colors soft
  }`;

// The height of the ground, the clouds and the lights of the cities
const DETAIL_SHADER = `
  ${POINT}
  // Turns the place around a point: more near the point, so the clouds make a spiral.
  vec3 addStorm(vec3 p, vec2 point, float size, float turns) {
    vec2 angle = radians(point);
    // The same directions as in "findPoint"
    vec3 middle = vec3(cos(angle.x) * cos(angle.y), sin(angle.y), -sin(angle.x) * cos(angle.y));
    float far = distance(p, middle) / size;
    float turn = turns * exp(-far * far * 1.6);
    return p * cos(turn) + cross(middle, p) * sin(turn) + middle * dot(middle, p) * (1.0 - cos(turn));
  }
  void main() {
    findPoint();
    float isLand = smoothstep(0.47, 0.53, coast);
    vec3 p = place;
    p = addStorm(p, vec2(-140.0, 44.0), 0.3, 4.6);
    p = addStorm(p, vec2(-42.0, 47.0), 0.27, 4.2);
    p = addStorm(p, vec2(-66.0, 25.0), 0.13, 5.5);
    p = addStorm(p, vec2(-105.0, -45.0), 0.32, -4.4);
    p = addStorm(p, vec2(-22.0, -42.0), 0.3, -4.6);
    p = addStorm(p, vec2(165.0, 38.0), 0.3, 4.4);
    p = addStorm(p, vec2(75.0, -40.0), 0.32, -4.4);
    // The wind makes them longer from west to east.
    vec3 wind = p * vec3(2.6, 5.2, 2.6);
    vec3 push = vec3(getSpots(wind * 1.6, 4), getSpots(wind * 1.6 + 9.0, 4), getSpots(wind * 1.6 + 21.0, 4));
    float wide = getSpots(wind + push * 1.5 + 2.0, 6);
    float small = getSpots(p * 34.0 + push * 6.0, 6);
    float north = abs(latitude);
    // Many clouds in the middle and in the cold half, and few over the deserts
    float amount = 0.16 * exp(-pow((latitude - 0.06) / 0.075, 2.0)) + 0.17 * smoothstep(0.36, 0.62, north) - 0.13 * exp(-pow((north - 0.27) / 0.11, 2.0)) - 0.1 * dry * isLand;
    float cover = wide + small * 0.34 + amount;
    float cloud = smoothstep(0.04, 0.5, cover);
    cloud = max(cloud, smoothstep(0.2, 0.6, small + amount * 1.6 + wide * 0.5) * 0.7);
    cloud = max(cloud, smoothstep(-0.12, 0.35, getSpots(vec3(p.x * 5.0, p.y * 26.0, p.z * 5.0) + push * 5.0, 5) + wide * 0.8) * 0.2); // very thin ones, high in the sky

    float people = smoothstep(0.0, 0.4, getSpots(place * 15.0 + 40.0, 6) + 0.12 * (1.0 - smoothstep(0.5, 0.95, coast)));
    float city = pow(getNoise(place * 420.0), 6.0) * 1.3 + pow(getNoise(place * 170.0 + 8.0), 12.0) * 2.6;
    city *= people * isLand * (1.0 - smoothstep(0.62, 0.72, north)) * (1.0 - smoothstep(0.4, 0.8, dry)) * (1.0 - smoothstep(0.3, 0.6, height));
    gl_FragColor = vec4(height * isLand, cloud, city, 1.0);
  }`;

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

const GROUND_SHADER = `
  uniform sampler2D colors;
  uniform sampler2D details;
  uniform mat4 modelMatrix;
  uniform vec3 sun;
  uniform float time;
  varying vec2 vUv;
  varying vec3 vPlace;
  varying vec3 vNormal;
  varying vec3 vWorld;
  void main() {
    vec3 normal = normalize(vNormal);
    vec3 eye = normalize(cameraPosition - vWorld);
    float day = dot(normal, sun);
    vec4 surface = texture2D(colors, vUv);
    vec3 color = surface.rgb * surface.rgb;
    float water = surface.a;

    // How the height changes to the east and to the north says how much the ground leans.
    vec3 side = normalize(vec3(vPlace.z, 0.0, -vPlace.x));
    vec3 east = normalize(mat3(modelMatrix) * side);
    vec3 north = cross(normal, east);
    vec2 pixel = vec2(1.0 / 4096.0, 1.0 / 2048.0);
    float height = texture2D(details, vUv).r;
    vec2 lean = vec2(texture2D(details, vUv + vec2(pixel.x, 0.0)).r - height, texture2D(details, vUv + vec2(0.0, pixel.y)).r - height);
    vec3 ground = normalize(normal - (east * lean.x + north * lean.y) * 3.2);

    // The clouds move slowly. Their shadow falls to the side where there is no sun, and it makes them look thick.
    vec2 cloudPlace = vUv + vec2(time * 0.00035, 0.0);
    vec2 toSun = vec2(dot(sun, east), dot(sun, north));
    float cloud = texture2D(details, cloudPlace).g;
    float shadow = texture2D(details, cloudPlace + toSun * vec2(0.0011, 0.0022)).g;
    float thick = cloud - texture2D(details, cloudPlace + toSun * vec2(0.0007, 0.0014)).g;

    // Orange light where the sun goes down
    vec3 sunColor = mix(vec3(1.0, 0.36, 0.12), vec3(1.0, 0.97, 0.92), smoothstep(-0.02, 0.32, day));
    float light = max(dot(ground, sun), 0.0) * smoothstep(-0.06, 0.12, day);
    vec3 result = color * sunColor * (light * 3.1 + 0.004) * (1.0 - 0.6 * shadow);
    // The sun on the sea: a small strong shine, and a wide soft one
    float mirror = max(dot(reflect(-sun, normal), eye), 0.0);
    result += (pow(mirror, 60.0) * 0.16 + pow(mirror, 9.0) * 0.06) * water * (1.0 - cloud) * sunColor;
    float city = texture2D(details, vUv).b * smoothstep(0.06, -0.16, day) * (1.0 - 0.75 * cloud);
    result += city * vec3(1.0, 0.58, 0.22) * 2.6;
    float cloudLight = smoothstep(-0.1, 1.0, day) * (1.0 + thick * 2.2);
    result = mix(result, sunColor * (max(cloudLight, 0.0) * 1.12 + 0.004), cloud * 0.95);

    // The air: a blue veil that is thicker at the edge
    float edge = 1.0 - max(dot(normal, eye), 0.0);
    float lit = smoothstep(-0.18, 0.4, day);
    vec3 air = mix(vec3(0.9, 0.34, 0.12), vec3(0.13, 0.36, 1.0), smoothstep(-0.1, 0.3, day));
    result = mix(result, air * 0.95, (0.05 + 0.75 * pow(edge, 3.2)) * lit);
    gl_FragColor = vec4(result, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;

// The light around the Earth. It depends on how far from the ground the eye looks.
const AIR_SHADER = `
  uniform mat4 modelMatrix;
  uniform vec3 sun;
  uniform float radius;
  varying vec3 vWorld;
  void main() {
    vec3 middle = modelMatrix[3].xyz;
    vec3 way = normalize(vWorld - cameraPosition);
    vec3 closest = cameraPosition + way * dot(middle - cameraPosition, way);
    float far = length(closest - middle) / (radius * length(modelMatrix[0].xyz)) - 1.0;
    float day = dot(normalize(closest - middle), sun);
    float thin = exp(-max(far, 0.0) * 150.0);
    float wide = exp(-max(far, 0.0) * 38.0) * (1.0 - smoothstep(0.05, 0.085, far));
    vec3 color = mix(vec3(1.0, 0.32, 0.08), vec3(0.16, 0.44, 1.0), smoothstep(-0.12, 0.28, day));
    vec3 light = (color * wide * 0.55 + mix(color, vec3(0.75, 0.9, 1.0), 0.55) * thin * 0.9) * smoothstep(-0.3, 0.35, day);
    gl_FragColor = vec4(light, 1.0);
    #include <colorspace_fragment>
  }`;

const MOON_SHADER = `
  uniform vec3 sun;
  varying vec3 vPlace;
  varying vec3 vNormal;
  ${NOISE}
  void main() {
    float seas = smoothstep(0.42, 0.6, getClouds(vPlace * 1.7 + 3.0));
    float holes = getClouds(vPlace * 11.0) * 0.6 + getNoise(vPlace * 34.0) * 0.25;
    vec3 color = vec3(0.4, 0.39, 0.37) * mix(1.0, 0.5, seas) * (0.6 + holes * 0.8);
    gl_FragColor = vec4(color * (max(dot(normalize(vNormal), sun), 0.0) * 1.7 + 0.006), 1.0);
    #include <colorspace_fragment>
  }`;

// Returns the group and "update", that turns it a little.
export function createEarth(radius) {
  const group = new THREE.Group();
  const [colors, details] = [COLOR_SHADER, DETAIL_SHADER].map(() => new THREE.WebGLRenderTarget(...SIZE, {
    depthBuffer: false,
    generateMipmaps: true,
    minFilter: THREE.LinearMipmapLinearFilter,
    wrapS: THREE.RepeatWrapping,
    anisotropy: 8,
  }));
  const uniforms = { colors: { value: colors.texture }, details: { value: details.texture }, sun: { value: SUN }, time: { value: 0 }, radius: { value: radius } };
  const ground = new THREE.Mesh(
    new THREE.SphereGeometry(radius, 128, 96),
    new THREE.ShaderMaterial({ uniforms, vertexShader: VERTEX, fragmentShader: GROUND_SHADER }),
  );
  // The first time that it is visible, while the page loads, the two images are painted.
  ground.onBeforeRender = (renderer) => {
    ground.onBeforeRender = () => {};
    const before = renderer.getRenderTarget();
    const map = createMapTexture();
    for (const [target, fragmentShader] of [[colors, COLOR_SHADER], [details, DETAIL_SHADER]]) {
      const vertexShader = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
      const material = new THREE.ShaderMaterial({ uniforms: { map: { value: map } }, vertexShader, fragmentShader, depthTest: false, depthWrite: false });
      const quad = new FullScreenQuad(material);
      renderer.setRenderTarget(target);
      quad.render(renderer);
      quad.dispose();
      material.dispose();
    }
    renderer.setRenderTarget(before);
    map.dispose();
  };
  const air = new THREE.Mesh(
    new THREE.SphereGeometry(radius * 1.12, 96, 64),
    new THREE.ShaderMaterial({ uniforms, transparent: true, depthWrite: false, side: THREE.BackSide, blending: THREE.AdditiveBlending, vertexShader: VERTEX, fragmentShader: AIR_SHADER }),
  );
  const moon = new THREE.Mesh(
    new THREE.SphereGeometry(MOON.radius, 48, 32),
    new THREE.ShaderMaterial({ uniforms, vertexShader: VERTEX, fragmentShader: MOON_SHADER }),
  );
  moon.position.set(...MOON.place);
  group.add(ground, air, moon);
  // America is in front at the start.
  ground.rotation.set(0.3, 5.8, 0.1);
  return {
    group,
    update(seconds) {
      uniforms.time.value += seconds;
      ground.rotation.y += seconds * 0.012;
    },
  };
}
