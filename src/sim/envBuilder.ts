import * as THREE from 'three';
import { loadGlbFull, normalizeModel } from './gltfKit';
import { createSkyDomeTexture } from './textures';
import type { EnvId } from '../types/sim';

let envBuildSeq = 0;

export interface EnvHandles {
  plants: { bedId: number; group: THREE.Group; leafMat: THREE.MeshStandardMaterial }[];
  soilMats: { bedId: number; mat: THREE.MeshStandardMaterial }[];
  waterParticles: THREE.Mesh[];
  tankWaterMesh: THREE.Mesh | null;
  trafficCars: {
    mesh: THREE.Group;
    dir: 1 | -1;
    axis: 'x' | 'z';
    wheels?: THREE.Object3D[];
    brakeLights?: THREE.Mesh[];
  }[];
  trafficLightLamps: { red: THREE.Mesh; green: THREE.Mesh }[];
  conveyorBoxes: THREE.Mesh[];
  robotArm: THREE.Group | null;
  factoryGears: THREE.Mesh[];
  mixers: THREE.AnimationMixer[];
}

export function buildEnvironment(
  _envId: EnvId,
  envGroup: THREE.Group,
  scene: THREE.Scene,
  onEnvReady?: () => void
): EnvHandles {
  while (envGroup.children.length > 0) envGroup.remove(envGroup.children[0]);

  const handles: EnvHandles = {
    plants: [],
    soilMats: [],
    waterParticles: [],
    tankWaterMesh: null,
    trafficCars: [],
    trafficLightLamps: [],
    conveyorBoxes: [],
    robotArm: null,
    factoryGears: [],
    mixers: [],
  };

  scene.background = new THREE.Color(0xbae6fd);
  scene.fog = new THREE.FogExp2(0xdbeafe, 0.0055);

  const skyDome = new THREE.Mesh(
    new THREE.SphereGeometry(110, 24, 16),
    new THREE.MeshBasicMaterial({
      map: createSkyDomeTexture(false),
      side: THREE.BackSide,
      depthWrite: false,
    })
  );
  envGroup.add(skyDome);

  // Subtle shadow-receiving ground plane under the 3D farm
  const shadowPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(52, 52),
    new THREE.ShadowMaterial({ opacity: 0.22 })
  );
  shadowPlane.rotation.x = -Math.PI / 2;
  shadowPlane.position.y = -0.02;
  shadowPlane.receiveShadow = true;
  envGroup.add(shadowPlane);

  const token = ++envBuildSeq;
  envGroup.userData.buildToken = token;
  void loadFarmModel(envGroup, token, onEnvReady);

  return handles;
}

async function loadFarmModel(envGroup: THREE.Group, token: number, onEnvReady?: () => void) {
  const loaded = await loadGlbFull('./models/farm/low-poly-farm.glb');
  if (!loaded || envGroup.userData.buildToken !== token) return;
  const farm = normalizeModel(loaded.scene, 40, 0);
  farm.userData.isTerrain = true;
  farm.updateMatrixWorld(true);
  const ray = new THREE.Raycaster(new THREE.Vector3(-4, 50, 2), new THREE.Vector3(0, -1, 0));
  const hits = ray.intersectObject(farm, true);
  if (hits.length > 0) {
    farm.position.y -= hits[0].point.y;
  }
  envGroup.add(farm);
  if (onEnvReady) onEnvReady();
}
