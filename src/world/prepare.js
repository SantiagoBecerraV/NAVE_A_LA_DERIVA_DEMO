// The first time that somebody opens the game, the graphics card needs seconds to receive the ship. These functions do
// it in small parts, so the page does not stop.

export const nextFrame = () => new Promise(requestAnimationFrame);

// Starts to prepare the materials of the visible objects. The other rooms have other lights, so with them here their
// materials would be prepared twice.
export function compileVisible(renderer, scene, camera) {
  const visible = Object.create(scene);
  visible.traverse = scene.traverseVisible;
  renderer.compile(visible, camera);
}

export async function waitForMaterials(renderer) {
  while (!renderer.info.programs.every((program) => program.isReady())) {
    await new Promise((resolve) => setTimeout(resolve, 20));
  }
}

// Every image that the materials of the scene use, only once
export function getTextures(scene) {
  const textures = new Set();
  scene.traverse(({ material }) => {
    for (const one of [material ?? []].flat()) {
      const uniforms = Object.values(one.uniforms ?? {}).map(({ value }) => value);
      for (const value of [...Object.values(one), ...uniforms]) {
        // The graphics card already has the images that it painted.
        if (value?.isTexture && value.image && !value.isRenderTargetTexture) textures.add(value);
      }
    }
  });
  return [...textures];
}
