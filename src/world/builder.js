import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import {
  createDeckTexture,
  createFloorTexture,
  createGlowTexture,
  createHazardTexture,
  createHullTexture,
  createLabelTexture,
  createQuiltTexture,
  createWoodTexture,
} from './textures.js';

export const COLORS = {
  red: 0xff3b30,
  green: 0x52d67a,
  amber: 0xffa13d,
  blue: 0x7cc6e8,
};

function createMaterials() {
  const hull = createHullTexture();
  hull.repeat.set(0.42, 0.42);
  const floor = createFloorTexture();
  const hazard = createHazardTexture();
  hazard.repeat.set(4, 4);
  const quilt = createQuiltTexture();
  quilt.repeat.set(0.7, 0.7);
  const deck = createDeckTexture();
  deck.repeat.set(0.55, 0.32);
  const wood = createWoodTexture();
  wood.repeat.set(0.5, 0.5);
  const metal = (color, options) => new THREE.MeshStandardMaterial({ color, roughness: 0.55, metalness: 0.45, ...options });

  return {
    hull: metal(0x7f9ba0, { map: hull, bumpMap: hull, bumpScale: 1.5 }),
    ceiling: metal(0x4f666b, { map: hull, bumpMap: hull, bumpScale: 1.5 }),
    floor: metal(0x5e7073, { map: floor, bumpMap: floor, bumpScale: 2 }),
    path: metal(0x39494d, { map: floor, bumpMap: floor, bumpScale: 2 }),
    petrol: metal(0x1f4650),
    enamel: metal(0xd9d5c5, { metalness: 0.1, roughness: 0.45 }),
    steel: metal(0x9aa5a6, { metalness: 0.85, roughness: 0.35 }),
    dark: metal(0x1c2527),
    orange: metal(0xd9601f, { metalness: 0.15 }),
    cloth: metal(0x35606b, { metalness: 0, roughness: 0.95 }),
    hazard: metal(0xffffff, { map: hazard, metalness: 0.1 }),
    // The elegant ones, for the bridge and the station
    quilt: metal(0xd8c7a4, { map: quilt, bumpMap: quilt, bumpScale: 3, metalness: 0, roughness: 0.8 }),
    deck: metal(0x3d5674, { map: deck, bumpMap: deck, bumpScale: 1, metalness: 0.2 }),
    wood: metal(0xffffff, { map: wood, metalness: 0, roughness: 0.6 }),
    navy: metal(0x16293f, { metalness: 0.25, roughness: 0.4 }),
    brass: metal(0xc08a45, { metalness: 0.8, roughness: 0.3 }),
    glass: new THREE.MeshStandardMaterial({
      color: 0x9fd4e6,
      transparent: true,
      opacity: 0.08,
      roughness: 0.05,
      metalness: 0.2,
      depthWrite: false,
    }),
  };
}

// Small helpers to build the ship: each one creates a part, adds it and returns it.
export function createBuilder(scene, colliders, materials = createMaterials()) {
  const glowTexture = createGlowTexture();

  function add(geometry, material, [x, y, z], rotation = [0, 0, 0], parent = scene) {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    mesh.rotation.set(...rotation);
    mesh.castShadow = !material.transparent;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }

  return {
    materials,
    add,

    // A box with soft edges. Real objects never have perfectly sharp ones.
    box([width, height, depth], material, position, rotation, parent) {
      const radius = Math.min(0.04, Math.min(width, height, depth) / 4);
      return add(new RoundedBoxGeometry(width, height, depth, 2, radius), material, position, rotation, parent);
    },

    pipe(radius, length, material, position, rotation, parent) {
      // Big ones need more sides to look round.
      return add(new THREE.CylinderGeometry(radius, radius, length, radius > 0.4 ? 64 : 20), material, position, rotation, parent);
    },

    // A flat rectangle. Its texture is measured in meters, so it is never stretched.
    panel([width, height], material, position, rotation, parent) {
      const geometry = new THREE.PlaneGeometry(width, height);
      const uv = geometry.attributes.uv;
      for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * width, uv.getY(i) * height);
      return add(geometry, material, position, rotation, parent);
    },

    // A flat outline with thickness, for walls with holes and for frames.
    plate(shape, depth, material, position, rotation) {
      return add(new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 10 }), material, position, rotation);
    },

    // Something that gives light by itself. Change its color with setColor.
    lamp(geometry, color, position, rotation, parent) {
      const mesh = add(geometry, new THREE.MeshBasicMaterial({ color }), position, rotation, parent);
      mesh.castShadow = false;
      return mesh;
    },

    glow(color, size, [x, y, z]) {
      const sprite = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: glowTexture,
          color,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
          transparent: true,
        }),
      );
      sprite.scale.setScalar(size);
      sprite.position.set(x, y, z);
      scene.add(sprite);
      return sprite;
    },

    label(text, [width, height], position, rotation, { background = '#e9e4d2', color = '#17272b' } = {}, parent = scene) {
      const map = createLabelTexture(text, { background, color, ratio: width / height });
      const mesh = add(
        new THREE.PlaneGeometry(width, height),
        new THREE.MeshStandardMaterial({ map, roughness: 0.6 }),
        position,
        rotation,
        parent,
      );
      mesh.castShadow = false;
      return mesh;
    },

    // Marks a rectangle of the floor that the player cannot walk through.
    block(x, z, width, depth) {
      const box = { minX: x - width / 2, maxX: x + width / 2, minZ: z - depth / 2, maxZ: z + depth / 2 };
      colliders.push(box);
      return box;
    },
  };
}
