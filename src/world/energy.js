// Light that moves: the plasma of the reactor, and pulses that run along tubes and lines.
import * as THREE from 'three';

const VERTEX_SHADER = `
  varying vec2 vUv;
  varying float vHeight;
  varying float vFacing;
  void main() {
    vUv = uv;
    vHeight = position.y;
    vec4 place = modelViewMatrix * vec4(position, 1.0);
    // 1 where the surface looks at the camera, 0 at its edges
    vFacing = abs(dot(normalize(normalMatrix * normal), normalize(place.xyz)));
    gl_Position = projectionMatrix * place;
  }`;

// Threads of light that twist around the column, and waves that go up.
const PLASMA_SHADER = `
  uniform vec3 color;
  uniform float time;
  varying vec2 vUv;
  varying float vHeight;
  varying float vFacing;
  void main() {
    // Only whole numbers multiply the angle, so there is no seam behind.
    float angle = vUv.x * 6.28318;
    float bend = sin(angle * 2.0 + vHeight * 0.9 - time * 1.1);
    float threads = pow(1.0 - abs(sin(angle * 2.0 + vHeight * 1.7 + bend * 1.6 - time * 2.4)), 5.0);
    threads += 0.7 * pow(1.0 - abs(sin(angle * 3.0 - vHeight * 1.3 - bend * 2.0 + time * 1.7)), 8.0);
    float wave = pow(0.5 + 0.5 * sin(vHeight * 1.5 - time * 3.0), 6.0);
    // Dark at the edges and very bright in the middle, like a tube full of light
    float middle = pow(vFacing, 3.0);
    vec3 light = color * (0.14 + 0.75 * middle + 0.4 * wave);
    light += mix(color, vec3(1.0), 0.65) * threads * (0.4 + 1.1 * middle);
    gl_FragColor = vec4(light, 1.0);
    #include <colorspace_fragment>
  }`;

// Each pulse has a bright head and a tail, so it is clear which way it goes.
const FLOW_SHADER = `
  uniform vec3 color;
  uniform float time;
  uniform float pulses;
  varying vec2 vUv;
  void main() {
    float place = fract(vUv.y * pulses - time * 0.8);
    float pulse = smoothstep(0.1, 0.85, place) * (1.0 - smoothstep(0.88, 1.0, place));
    gl_FragColor = vec4(color * (0.3 + 1.5 * pulse * pulse), 1.0);
    #include <colorspace_fragment>
  }`;

export function createEnergy() {
  const time = { value: 0 }; // all the materials share it

  function createMaterial(fragmentShader, color, pulses) {
    const uniforms = { time, color: { value: new THREE.Color(color) }, pulses: { value: pulses } };
    return new THREE.ShaderMaterial({ uniforms, vertexShader: VERTEX_SHADER, fragmentShader });
  }

  return {
    createPlasma: (color) => createMaterial(PLASMA_SHADER, color, 0),
    // The pulses go from the start of the object to its end: up in a tube.
    createFlow: (color, pulses) => createMaterial(FLOW_SHADER, color, pulses),
    setTime(seconds) {
      time.value = seconds;
    },
  };
}
