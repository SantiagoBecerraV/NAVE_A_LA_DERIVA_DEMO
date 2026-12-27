import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import {
  createDeckTexture,
  createFloorTexture,
  createGlowTexture,
  createHazardTexture,
  createHullTexture,
  createLabelTexture,
} from './textures.js';
import { createClothTexture, createPanelsTexture, createWoodTexture } from './surfaces.js';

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
  const panels = createPanelsTexture();
  panels.repeat.set(0.5, 0.5);
  const threads = createClothTexture();
  threads.repeat.set(6, 6);
  const deck = createDeckTexture();
  deck.repeat.set(0.55, 0.32);
  const wood = createWoodTexture();
  wood.repeat.set(0.25, 0.5);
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
    panels: metal(0xe4e2da, { map: panels, bumpMap: panels, bumpScale: 1.6, metalness: 0.2, roughness: 0.5 }),
    shell: metal(0x8f9ba1, { roughness: 0.5, metalness: 0.4 }), // sheets of painted metal
    fabric: metal(0x3d4a57, { map: threads, bumpMap: threads, bumpScale: 0.8, metalness: 0, roughness: 0.95 }),
    carpet: metal(0x24364c, { map: threads, bumpMap: threads, bumpScale: 0.8, metalness: 0, roughness: 1 }),
    rail: metal(0xc58a1d, { metalness: 0.2, roughness: 0.45 }), // bars to hold on
    rubber: metal(0x1a1e20, { metalness: 0, roughness: 0.85 }),
    deck: metal(0x3d5674, { map: deck, bumpMap: deck, bumpScale: 1, metalness: 0.2 }),
    wood: metal(0xffffff, { map: wood, bumpMap: wood, bumpScale: 0.5, metalness: 0, roughness: 0.5 }),
    navy: metal(0x16293f, { metalness: 0.25, roughness: 0.4 }),
    brass: metal(0xb3905c, { metalness: 0.85, roughness: 0.3 }),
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
    // The edges of a very thin one are not visible, so it stays simple and fast to draw.
    box([width, height, depth], material, position, rotation, parent) {
      if (Math.min(width, height, depth) < 0.035) return add(new THREE.BoxGeometry(width, height, depth), material, position, rotation, parent);
      const radius = Math.min(0.04, Math.min(width, height, depth) / 4);
      return add(new RoundedBoxGeometry(width, height, depth, 2, radius), material, position, rotation, parent);
    },

    // The same box, but its texture is measured in meters, so it is never stretched.
    cover([width, height, depth], material, position, rotation, parent, soft = 0.006) {
      const geometry = new RoundedBoxGeometry(width, height, depth, soft > 0.02 ? 4 : 1, soft);
      const { position: place, normal, uv } = geometry.attributes;
      for (let i = 0; i < uv.count; i++) {
        const [x, y, z] = [place.getX(i), place.getY(i), place.getZ(i)];
        const [wayX, wayY, wayZ] = [normal.getX(i), normal.getY(i), normal.getZ(i)].map(Math.abs);
        if (wayZ >= wayX && wayZ >= wayY) uv.setXY(i, x, y);
        else if (wayX >= wayY) uv.setXY(i, z, y);
        else uv.setXY(i, x, z);
      }
      return add(geometry, material, position, rotation, parent);
    },

    pipe(radius, length, material, position, rotation, parent) {
      // Big ones need more sides to look round, and small ones need less.
      const sides = radius > 0.4 ? 64 : radius < 0.015 ? 10 : 20;
      return add(new THREE.CylinderGeometry(radius, radius, length, sides), material, position, rotation, parent);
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
