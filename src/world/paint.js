import * as THREE from 'three';

const VERTEX = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';

// An image that a shader paints only once, so each frame is fast to draw. "compile" starts to prepare the shader, and
// "paint" needs it, so it waits if it is not ready.
export function createPicture([width, height], fragmentShader, uniforms) {
  const target = new THREE.WebGLRenderTarget(width, height, {
    depthBuffer: false,
    generateMipmaps: true,
    minFilter: THREE.LinearMipmapLinearFilter,
    wrapS: THREE.RepeatWrapping,
    anisotropy: 8,
  });
  const scene = new THREE.Scene();
  const camera = new THREE.Camera();
  const material = new THREE.ShaderMaterial({ uniforms, vertexShader: VERTEX, fragmentShader, depthTest: false, depthWrite: false });
  const paper = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material);
  paper.frustumCulled = false;
  scene.add(paper);

  function use(renderer, action) {
    const before = renderer.getRenderTarget();
    renderer.setRenderTarget(target);
    renderer[action](scene, camera);
    renderer.setRenderTarget(before);
  }
  return {
    texture: target.texture,
    compile: (renderer) => use(renderer, 'compile'),
    paint(renderer) {
      use(renderer, 'render');
      material.dispose();
    },
  };
}
