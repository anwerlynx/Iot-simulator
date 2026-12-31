import * as THREE from 'three';
import { FARM_BEDS } from './rules';
import {
  createGrassSoilTexture,
  createRoofTexture,
  createSkyDomeTexture,
  createTilledSoilTexture,
} from './textures';
import type { EnvId } from '../types/sim';

export interface EnvHandles {
  plants: { bedId: number; group: THREE.Group; leafMat: THREE.MeshStandardMaterial }[];
  soilMats: { bedId: number; mat: THREE.MeshStandardMaterial }[];
  waterParticles: THREE.Mesh[];
  tankWaterMesh: THREE.Mesh | null;
  sprinklers: THREE.Group[];
  fanBlades: THREE.Object3D[];
  greenhouseLights: { light: THREE.PointLight; bulb: THREE.Mesh; cone: THREE.Mesh }[];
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

function addDioramaBase(group: THREE.Group, w: number, d: number) {
  const plinth = new THREE.Mesh(
    new THREE.BoxGeometry(w + 1.2, 0.5, d + 1.2),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.7 })
  );
  plinth.position.y = -0.28;
  plinth.receiveShadow = true;
  group.add(plinth);
}

function addTree(group: THREE.Group, x: number, z: number, scale = 1) {
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18 * scale, 0.25 * scale, 1.4 * scale, 8),
    new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.9 })
  );
  trunk.position.set(x, 0.7 * scale, z);
  trunk.castShadow = true;

  const crownMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.75 });
  const c1 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.95 * scale, 0), crownMat);
  c1.position.set(x, 1.8 * scale, z);
  c1.castShadow = true;
  const c2 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.7 * scale, 0), crownMat);
  c2.position.set(x + 0.35 * scale, 2.3 * scale, z - 0.2 * scale);
  c2.castShadow = true;
  group.add(trunk, c1, c2);
}

function addWhitePicketFence(group: THREE.Group, x: number, z: number, w: number, d: number) {
  const mat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.5 });
  const hw = w / 2;
  const hd = d / 2;
  for (let px = -hw; px <= hw; px += 0.55) {
    const p1 = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.65, 0.06), mat);
    p1.position.set(x + px, 0.32, z - hd);
    const p2 = p1.clone();
    p2.position.z = z + hd;
    group.add(p1, p2);
  }
  for (let pz = -hd; pz <= hd; pz += 0.55) {
    const p1 = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.65, 0.12), mat);
    p1.position.set(x - hw, 0.32, z + pz);
    const p2 = p1.clone();
    p2.position.x = x + hw;
    group.add(p1, p2);
  }
}

function addFanUnit(parent: THREE.Group, x: number, y: number, z: number, rotY = 0): THREE.Object3D {
  const unit = new THREE.Group();
  unit.position.set(x, y, z);
  unit.rotation.y = rotY;

  const frame = new THREE.Mesh(
    new THREE.BoxGeometry(1.3, 1.3, 0.22),
    new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.5, roughness: 0.4 })
  );
  frame.castShadow = true;
  unit.add(frame);

  const shroud = new THREE.Mesh(
    new THREE.TorusGeometry(0.52, 0.07, 8, 20),
    new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.6 })
  );
  shroud.position.z = 0.08;
  unit.add(shroud);

  const hub = new THREE.Group();
  hub.position.z = 0.1;
  const center = new THREE.Mesh(
    new THREE.CylinderGeometry(0.12, 0.12, 0.1, 12),
    new THREE.MeshStandardMaterial({ color: 0x38bdf8, metalness: 0.6 })
  );
  center.rotation.x = Math.PI / 2;
  hub.add(center);

  const bladeMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.3, roughness: 0.4 });
  for (let i = 0; i < 4; i++) {
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.13, 0.03), bladeMat);
    const angle = (i * Math.PI) / 2;
    blade.position.set(Math.cos(angle) * 0.24, Math.sin(angle) * 0.24, 0);
    blade.rotation.z = angle;
    blade.rotation.x = 0.28;
    hub.add(blade);
  }
  unit.add(hub);
  parent.add(unit);
  return hub;
}

function addGrowLight(
  parent: THREE.Group,
  x: number,
  y: number,
  z: number
): { light: THREE.PointLight; bulb: THREE.Mesh; cone: THREE.Mesh } {
  const fixture = new THREE.Mesh(
    new THREE.BoxGeometry(1.4, 0.12, 0.38),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.6 })
  );
  fixture.position.set(x, y, z);
  parent.add(fixture);

  const bulbMat = new THREE.MeshStandardMaterial({
    color: 0xfef08a,
    emissive: 0xfacc15,
    emissiveIntensity: 0,
    roughness: 0.2,
  });
  const bulb = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.07, 0.26), bulbMat);
  bulb.position.set(x, y - 0.07, z);
  parent.add(bulb);

  const light = new THREE.PointLight(0xfef08a, 0, 12);
  light.position.set(x, y - 0.25, z);
  parent.add(light);

  const cone = new THREE.Mesh(
    new THREE.ConeGeometry(1.8, 2.7, 16, 1, true),
    new THREE.MeshBasicMaterial({
      color: 0xfef08a,
      transparent: true,
      opacity: 0.18,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  cone.position.set(x, y - 1.4, z);
  cone.visible = false;
  parent.add(cone);

  return { light, bulb, cone };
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
    sprinklers: [],
    fanBlades: [],
    greenhouseLights: [],
    trafficCars: [],
    trafficLightLamps: [],
    conveyorBoxes: [],
    robotArm: null,
    factoryGears: [],
    mixers: [],
  };

  scene.background = new THREE.Color(0xbae6fd);
  scene.fog = new THREE.FogExp2(0xdbeafe, 0.0065);

  const skyDome = new THREE.Mesh(
    new THREE.SphereGeometry(95, 24, 16),
    new THREE.MeshBasicMaterial({
      map: createSkyDomeTexture(false),
      side: THREE.BackSide,
      depthWrite: false,
    })
  );
  envGroup.add(skyDome);

  addDioramaBase(envGroup, 38, 30);

  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(38, 30),
    new THREE.MeshStandardMaterial({ map: createGrassSoilTexture(), roughness: 0.92 })
  );
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  envGroup.add(ground);

  // Service path connecting control bay, greenhouse, and barn
  const road = new THREE.Mesh(
    new THREE.PlaneGeometry(2.6, 22),
    new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.85 })
  );
  road.rotation.x = -Math.PI / 2;
  road.position.set(-10.2, 0.015, -1);
  envGroup.add(road);

  // Technical Control Tray (for ESP32 / Arduino)
  const trayFloor = new THREE.Mesh(
    new THREE.BoxGeometry(6.8, 0.14, 5.2),
    new THREE.MeshStandardMaterial({ color: 0xd6b48a, roughness: 0.7 })
  );
  trayFloor.position.set(-11.5, 0.07, -2.5);
  trayFloor.receiveShadow = true;
  envGroup.add(trayFloor);
  const rimMat = new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.7 });
  for (const [rx, rz, rw, rd] of [
    [-11.5, -5.05, 6.8, 0.16],
    [-11.5, 0.05, 6.8, 0.16],
    [-14.85, -2.5, 0.16, 5.2],
    [-8.15, -2.5, 0.16, 5.2],
  ]) {
    const rim = new THREE.Mesh(new THREE.BoxGeometry(rw, 0.45, rd), rimMat);
    rim.position.set(rx, 0.22, rz);
    envGroup.add(rim);
  }

  // Interactive Smart Greenhouse (translucent roof, 2 spinning fans, 2 grow lights)
  const gh = new THREE.Group();
  gh.position.set(0, 0, -9.5);
  const archGeo = new THREE.CylinderGeometry(3.1, 3.1, 7.2, 18, 1, false, 0, Math.PI);
  const archMat = new THREE.MeshStandardMaterial({
    color: 0xe0f2fe,
    transparent: true,
    opacity: 0.35,
    roughness: 0.15,
    side: THREE.DoubleSide,
  });
  const arch = new THREE.Mesh(archGeo, archMat);
  arch.rotation.z = Math.PI / 2;
  arch.rotation.y = Math.PI / 2;
  arch.position.y = 1.1;
  const ghBase = new THREE.Mesh(
    new THREE.BoxGeometry(6.2, 1.0, 7.2),
    new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.6 })
  );
  ghBase.position.y = 0.5;
  gh.add(arch, ghBase);

  // Two ventilation fans on the greenhouse walls
  handles.fanBlades.push(addFanUnit(gh, -3.1, 1.8, 0, -Math.PI / 2));
  handles.fanBlades.push(addFanUnit(gh, 3.1, 1.8, 0, Math.PI / 2));

  // Two grow-lights inside the greenhouse
  handles.greenhouseLights.push(addGrowLight(gh, -1.4, 3.1, 0));
  handles.greenhouseLights.push(addGrowLight(gh, 1.4, 3.1, 0));
  envGroup.add(gh);

  const dryTex = createTilledSoilTexture(false);
  // 6 raised planting beds with white picket fences, rotating sprinklers & reactive crops
  for (const bed of FARM_BEDS) {
    const frame = new THREE.Mesh(
      new THREE.BoxGeometry(bed.w + 0.35, 0.28, bed.d + 0.35),
      new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.85 })
    );
    frame.position.set(bed.x, 0.14, bed.z);
    frame.castShadow = true;
    frame.receiveShadow = true;
    envGroup.add(frame);

    const soilMat = new THREE.MeshStandardMaterial({ map: dryTex, roughness: 0.95 });
    const soil = new THREE.Mesh(new THREE.BoxGeometry(bed.w, 0.3, bed.d), soilMat);
    soil.position.set(bed.x, 0.15, bed.z);
    soil.receiveShadow = true;
    envGroup.add(soil);
    handles.soilMats.push({ bedId: bed.id, mat: soilMat });

    addWhitePicketFence(envGroup, bed.x, bed.z, bed.w + 0.6, bed.d + 0.6);

    const drip = new THREE.Mesh(
      new THREE.CylinderGeometry(0.04, 0.04, bed.w - 0.3, 8),
      new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.4 })
    );
    drip.rotation.z = Math.PI / 2;
    drip.position.set(bed.x, 0.33, bed.z);
    envGroup.add(drip);

    // Center rotating sprinkler head on each bed
    const spr = new THREE.Group();
    spr.position.set(bed.x, 0.32, bed.z);
    const sprStem = new THREE.Mesh(
      new THREE.CylinderGeometry(0.04, 0.05, 0.45, 8),
      new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.6 })
    );
    sprStem.position.y = 0.22;
    const sprBar = new THREE.Mesh(
      new THREE.BoxGeometry(0.7, 0.06, 0.08),
      new THREE.MeshStandardMaterial({ color: 0x38bdf8, metalness: 0.5 })
    );
    sprBar.position.y = 0.45;
    spr.add(sprStem, sprBar);
    envGroup.add(spr);
    handles.sprinklers.push(spr);

    const leafOffsets = [
      [-1.35, -0.92],
      [1.35, -0.92],
      [-1.35, 0.92],
      [1.35, 0.92],
      [-0.65, -0.92],
      [0.65, -0.92],
      [-0.65, 0.92],
      [0.65, 0.92],
    ];
    for (const [ox, oz] of leafOffsets) {
      const plantGroup = new THREE.Group();
      plantGroup.position.set(bed.x + ox, 0.3, bed.z + oz);
      const leafMat = new THREE.MeshStandardMaterial({ color: 0xca8a04, roughness: 0.6 });
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, 0.65, 6), leafMat);
      stem.position.y = 0.32;
      plantGroup.add(stem);
      for (let k = 0; k < 4; k++) {
        const leaf = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.06, 0.14), leafMat);
        leaf.position.set(Math.cos(k * 1.57) * 0.18, 0.36 + k * 0.09, Math.sin(k * 1.57) * 0.18);
        leaf.rotation.y = k * 1.57;
        leaf.rotation.z = 0.35;
        leaf.castShadow = true;
        plantGroup.add(leaf);
      }
      envGroup.add(plantGroup);
      handles.plants.push({ bedId: bed.id, group: plantGroup, leafMat });
    }
  }

  // Scaled Blue Water Tank with white lid & visible water level
  const tankBody = new THREE.Mesh(
    new THREE.CylinderGeometry(1.05, 1.05, 2.0, 20),
    new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.35 })
  );
  tankBody.position.set(-14.2, 1.0, 2.5);
  tankBody.castShadow = true;
  const tankLid = new THREE.Mesh(
    new THREE.CylinderGeometry(1.1, 1.1, 0.18, 20),
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.4 })
  );
  tankLid.position.set(-14.2, 2.05, 2.5);
  envGroup.add(tankBody, tankLid);

  const waterMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(1.08, 1.08, 1.6, 18),
    new THREE.MeshStandardMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.7, roughness: 0.15 })
  );
  waterMesh.position.set(-14.2, 0.9, 2.5);
  envGroup.add(waterMesh);
  handles.tankWaterMesh = waterMesh;

  // Blue PVC Irrigation Pipe Network + animated water droplets
  const pipe = new THREE.Mesh(
    new THREE.CylinderGeometry(0.11, 0.11, 21, 10),
    new THREE.MeshStandardMaterial({ color: 0x0284c7, metalness: 0.4 })
  );
  pipe.rotation.z = Math.PI / 2;
  pipe.position.set(-3.8, 0.18, 2.5);
  envGroup.add(pipe);

  for (let i = 0; i < 18; i++) {
    const drop = new THREE.Mesh(
      new THREE.SphereGeometry(0.13, 8, 8),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
    );
    drop.position.set(-13 + i * 1.2, 0.35, 2.5);
    drop.visible = false;
    envGroup.add(drop);
    handles.waterParticles.push(drop);
  }

  // Farmer's House / Barn
  const house = new THREE.Group();
  house.position.set(-12.5, 0, -10.5);
  const walls = new THREE.Mesh(
    new THREE.BoxGeometry(5.0, 3.0, 4.2),
    new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.8 })
  );
  walls.position.y = 1.5;
  walls.castShadow = true;
  const roof = new THREE.Mesh(
    new THREE.ConeGeometry(4.0, 1.8, 4),
    new THREE.MeshStandardMaterial({ map: createRoofTexture(), roughness: 0.7 })
  );
  roof.position.y = 3.9;
  roof.rotation.y = Math.PI / 4;
  const door = new THREE.Mesh(
    new THREE.BoxGeometry(0.9, 1.75, 0.12),
    new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.7 })
  );
  door.position.set(0, 0.88, 2.12);
  const winMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.2 });
  const w1 = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.8, 0.12), winMat);
  w1.position.set(-1.4, 1.65, 2.12);
  const w2 = w1.clone();
  w2.position.x = 1.4;
  house.add(walls, roof, door, w1, w2);
  envGroup.add(house);

  addTree(envGroup, 15, -11, 1.2);
  addTree(envGroup, 16, 9, 1.0);
  addTree(envGroup, -16, 10, 1.1);

  if (onEnvReady) onEnvReady();
  return handles;
}
