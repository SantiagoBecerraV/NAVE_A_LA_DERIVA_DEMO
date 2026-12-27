import * as THREE from 'three';
import { createBuilder } from '../world/builder.js';
import { joinMeshes } from '../world/join.js';
import { createRocket, createRocketMaterials } from '../world/rocket.js';
import { createStation, createStationMaterials } from '../world/station.js';
import { createEarth } from './earth.js';
import { createShuttle } from './shuttle.js';

// Everything that the last scenes show outside: the ship, the station, the shuttle and the Earth.
const SHIP_SIZE = 4.4;
const LINES = 320; // of the fast travel
const LINES_LENGTH = 260; // meters
const EARTH = { radius: 60, near: -150, far: -300, farSize: 0.25 }; // inside the sphere of the sky

// Long lines of light around the shuttle. They move back, so it looks very fast.
function createLines() {
  const material = new THREE.MeshBasicMaterial({ color: 0xa8d8ff, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false });
  const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(0.05, 0.05, 1), material, LINES);
  mesh.frustumCulled = false;
  const lines = Array.from({ length: LINES }, () => {
    const angle = Math.random() * Math.PI * 2;
    const distance = 7 + Math.random() ** 1.5 * 46;
    return { x: Math.cos(angle) * distance, y: Math.sin(angle) * distance, z: Math.random() * LINES_LENGTH, length: 6 + Math.random() * 20 };
  });
  const model = new THREE.Object3D();
  return {
    mesh,
    update(time, speed) {
      material.opacity = speed * 0.75;
      lines.forEach(({ x, y, z, length }, i) => {
        model.position.set(x, y, ((z + time * 190) % LINES_LENGTH) - LINES_LENGTH + 40);
        model.scale.set(1, 1, length * speed);
        model.updateMatrix();
        mesh.setMatrixAt(i, model.matrix);
      });
      mesh.instanceMatrix.needsUpdate = true;
    },
  };
}

export function createOutside(scene, materials, earthPictures) {
  const group = new THREE.Group();
  scene.add(group);
  const builder = createBuilder(group, [], materials);
  const station = createStation(builder, createStationMaterials());
  const ship = createRocket(builder, createRocketMaterials());
  ship.group.scale.setScalar(SHIP_SIZE);
  const shuttle = createShuttle(builder);
  group.add(station.group, ship.group, shuttle.group);
  joinMeshes(group);
  const lines = createLines();
  const earth = createEarth(EARTH.radius, earthPictures);
  group.add(lines.mesh, earth.group);
  let lastTime = 0;

  return {
    group,
    // Every part is visible for one image, to load it before the game starts.
    showAll() {
      for (const part of group.children) part.visible = true;
      shuttle.setHeat(1);
    },
    // "docking" is true in the scene of the ship, and false in the one of the shuttle.
    show(moment, time, docking) {
      const { place } = moment;
      station.group.visible = place === 'outside';
      ship.group.visible = place === 'outside';
      ship.group.position.z = docking ? moment.ship : moment.docked;
      ship.setPush(docking ? moment.push : 0);
      station.update(time + 20);

      shuttle.group.visible = !docking && moment.size > 0.03;
      if (!docking) {
        const [x, y, z, turn] = moment.shuttle;
        shuttle.group.position.set(x, y, z);
        shuttle.group.rotation.set(0, -turn, Math.sin(time * 0.9) * 0.05);
        shuttle.group.scale.setScalar(moment.size);
        shuttle.setPush(moment.push);
        shuttle.setHeat(moment.heat);
      }
      lines.mesh.visible = place === 'travel';
      if (place === 'travel') lines.update(time, moment.speed);
      earth.group.visible = place === 'earth';
      if (place === 'earth') {
        earth.group.position.z = EARTH.far + (EARTH.near - EARTH.far) * moment.earth;
        earth.group.scale.setScalar(EARTH.farSize + (1 - EARTH.farSize) * moment.earth);
      }
    },
    // The Earth keeps turning behind the last sign. Time in seconds.
    animate(time) {
      if (earth.group.visible) earth.update(Math.min(0.1, time - lastTime));
      lastTime = time;
    },
  };
}
