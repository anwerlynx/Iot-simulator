import * as THREE from 'three';
import { FARM_BEDS } from './rules';
import { loadGlb, normalizeModel } from './gltfKit';
import {
  createAsphaltTexture,
  createFactoryFloorTexture,
  createGrassSoilTexture,
  createRoofTexture,
  createSkyDomeTexture,
  createTilledSoilTexture,
  createWoodFloorTexture,
} from './textures';
import type { EnvId } from '../types/sim';

let envBuildSeq = 0;

export interface EnvHandles {
  plants: { bedId: number; group: THREE.Group; leafMat: THREE.MeshStandardMaterial }[];
  soilMats: { bedId: number; mat: THREE.MeshStandardMaterial }[];
  waterParticles: THREE.Mesh[];
  tankWaterMesh: THREE.Mesh | null;
  trafficCars: { mesh: THREE.Group; dir: 1 | -1; axis: 'x' | 'z' }[];
  trafficLightLamps: { red: THREE.Mesh; green: THREE.Mesh }[];
  conveyorBoxes: THREE.Mesh[];
  robotArm: THREE.Group | null;
  factoryGears: THREE.Mesh[];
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

function addDetailedCar(colorHex: number): THREE.Group {
  const car = new THREE.Group();
  const body = new THREE.Mesh(
    new THREE.BoxGeometry(2.2, 0.52, 1.08),
    new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.28, metalness: 0.45 })
  );
  body.position.y = 0.42;
  body.castShadow = true;

  const cabin = new THREE.Mesh(
    new THREE.BoxGeometry(1.18, 0.44, 0.94),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.15, metalness: 0.6 })
  );
  cabin.position.set(-0.08, 0.86, 0);
  cabin.castShadow = true;

  const wheelGeo = new THREE.CylinderGeometry(0.22, 0.22, 0.16, 14);
  const wheelMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.85 });
  const rimGeo = new THREE.CylinderGeometry(0.12, 0.12, 0.18, 10);
  const rimMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.85 });
  for (const [wx, wz] of [
    [-0.68, 0.54],
    [0.68, 0.54],
    [-0.68, -0.54],
    [0.68, -0.54],
  ]) {
    const w = new THREE.Mesh(wheelGeo, wheelMat);
    w.rotation.x = Math.PI / 2;
    w.position.set(wx, 0.22, wz);
    const r = new THREE.Mesh(rimGeo, rimMat);
    r.rotation.x = Math.PI / 2;
    r.position.set(wx, 0.22, wz);
    car.add(w, r);
  }

  const hlMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
  const h1 = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.14, 0.22), hlMat);
  h1.position.set(1.1, 0.45, 0.32);
  const h2 = h1.clone();
  h2.position.z = -0.32;

  const tlMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });
  const t1 = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.12, 0.22), tlMat);
  t1.position.set(-1.1, 0.45, 0.32);
  const t2 = t1.clone();
  t2.position.z = -0.32;

  car.add(body, cabin, h1, h2, t1, t2);
  return car;
}

export function buildEnvironment(
  envId: EnvId,
  envGroup: THREE.Group,
  scene: THREE.Scene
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
  };

  const isNight = envId === 'street';
  scene.background = new THREE.Color(isNight ? 0x0b1224 : 0xbae6fd);
  scene.fog = new THREE.FogExp2(isNight ? 0x0b1224 : 0xdbeafe, isNight ? 0.01 : 0.0075);

  const skyDome = new THREE.Mesh(
    new THREE.SphereGeometry(95, 24, 16),
    new THREE.MeshBasicMaterial({
      map: createSkyDomeTexture(isNight),
      side: THREE.BackSide,
      depthWrite: false,
    })
  );
  envGroup.add(skyDome);

  if (envId === 'farm') {
    addDioramaBase(envGroup, 38, 30);

    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(38, 30),
      new THREE.MeshStandardMaterial({ map: createGrassSoilTexture(), roughness: 0.92 })
    );
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    envGroup.add(ground);

    // Asphalt/dirt service road connecting control box, greenhouse, and house
    const road = new THREE.Mesh(
      new THREE.PlaneGeometry(2.6, 22),
      new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.85 })
    );
    road.rotation.x = -Math.PI / 2;
    road.position.set(-10.2, 0.015, -1);
    envGroup.add(road);

    // Technical Control Tray (wooden electronics bay like reference image!)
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

    // Arched Translucent Greenhouse in the back center (like reference image!)
    const gh = new THREE.Group();
    gh.position.set(0, 0, -9.5);
    const archGeo = new THREE.CylinderGeometry(2.8, 2.8, 6.4, 16, 1, false, 0, Math.PI);
    const archMat = new THREE.MeshStandardMaterial({
      color: 0xe0f2fe,
      transparent: true,
      opacity: 0.42,
      roughness: 0.15,
      side: THREE.DoubleSide,
    });
    const arch = new THREE.Mesh(archGeo, archMat);
    arch.rotation.z = Math.PI / 2;
    arch.rotation.y = Math.PI / 2;
    arch.position.y = 1.1;
    const ghBase = new THREE.Mesh(
      new THREE.BoxGeometry(5.6, 1.1, 6.4),
      new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.6 })
    );
    ghBase.position.y = 0.55;
    // Front OLED status screen on greenhouse
    const oled = new THREE.Mesh(
      new THREE.BoxGeometry(1.6, 0.75, 0.12),
      new THREE.MeshStandardMaterial({ color: 0x0f172a, emissive: 0x0284c7, emissiveIntensity: 0.6 })
    );
    oled.position.set(0, 1.9, 3.22);
    gh.add(arch, ghBase, oled);
    envGroup.add(gh);

    const dryTex = createTilledSoilTexture(false);
    // 6 raised planting beds with white picket fences & lush crops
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

    for (let i = 0; i < 14; i++) {
      const drop = new THREE.Mesh(
        new THREE.SphereGeometry(0.13, 8, 8),
        new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
      );
      drop.position.set(-13 + i * 1.4, 0.35, 2.5);
      drop.visible = false;
      envGroup.add(drop);
      handles.waterParticles.push(drop);
    }

    // Farmer's House (scaled properly vs tank!)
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
  } else if (envId === 'home') {
    addDioramaBase(envGroup, 36, 28);
    const yard = new THREE.Mesh(
      new THREE.PlaneGeometry(36, 28),
      new THREE.MeshStandardMaterial({ map: createGrassSoilTexture(), roughness: 0.92 })
    );
    yard.rotation.x = -Math.PI / 2;
    yard.receiveShadow = true;
    envGroup.add(yard);

    // Cutaway house with wood floor, kitchen tile zone, walls, windows, AC, sofa, bed, table
    const floor = new THREE.Mesh(
      new THREE.BoxGeometry(20, 0.18, 15),
      new THREE.MeshStandardMaterial({ map: createWoodFloorTexture(), roughness: 0.65 })
    );
    floor.position.set(0, 0.09, 0);
    floor.receiveShadow = true;
    envGroup.add(floor);

    const tileZone = new THREE.Mesh(
      new THREE.BoxGeometry(8.5, 0.2, 6.2),
      new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.35 })
    );
    tileZone.position.set(5.5, 0.1, 4.2);
    envGroup.add(tileZone);

    const wallMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.65 });
    const walls: [number, number, number, number, number][] = [
      [0, -7.5, 20, 2.8, 0.28],
      [-10, 0, 0.28, 2.8, 15],
      [10, 0, 0.28, 2.8, 15],
      [-4.5, 7.5, 11, 2.8, 0.28],
      [5.5, 7.5, 9, 2.8, 0.28],
      [0, -1.5, 0.24, 2.5, 12],
    ];
    for (const [x, z, w, h, d] of walls) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wallMat);
      m.position.set(x, h / 2 + 0.18, z);
      m.castShadow = true;
      m.receiveShadow = true;
      envGroup.add(m);
    }

    // Wall AC unit
    const ac = new THREE.Mesh(
      new THREE.BoxGeometry(2.2, 0.65, 0.5),
      new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.3 })
    );
    ac.position.set(-4.5, 2.3, -7.15);
    envGroup.add(ac);

    // Living room sofa + cushions + rug + coffee table
    const rug = new THREE.Mesh(
      new THREE.BoxGeometry(4.5, 0.04, 3.2),
      new THREE.MeshStandardMaterial({ color: 0xfde68a, roughness: 0.9 })
    );
    rug.position.set(-5.2, 0.2, 1.5);
    const sofa = new THREE.Mesh(
      new THREE.BoxGeometry(3.4, 0.85, 1.35),
      new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.7 })
    );
    sofa.position.set(-5.2, 0.6, 2.8);
    const table = new THREE.Mesh(
      new THREE.BoxGeometry(1.9, 0.45, 1.0),
      new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.6 })
    );
    table.position.set(-5.2, 0.4, 0.7);
    const bed = new THREE.Mesh(
      new THREE.BoxGeometry(2.8, 0.62, 3.6),
      new THREE.MeshStandardMaterial({ color: 0xbae6fd, roughness: 0.7 })
    );
    bed.position.set(5.5, 0.48, -3.5);
    const pillow = new THREE.Mesh(
      new THREE.BoxGeometry(1.8, 0.2, 0.7),
      new THREE.MeshStandardMaterial({ color: 0xffffff })
    );
    pillow.position.set(5.5, 0.86, -4.8);
    const counter = new THREE.Mesh(
      new THREE.BoxGeometry(4.2, 1.05, 1.2),
      new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.4 })
    );
    counter.position.set(5.5, 0.68, 5.2);
    envGroup.add(rug, sofa, table, bed, pillow, counter);

    addTree(envGroup, -14, -9, 1.1);
    addTree(envGroup, 14, 9, 1.0);
  } else if (envId === 'factory') {
    addDioramaBase(envGroup, 38, 30);
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(38, 30),
      new THREE.MeshStandardMaterial({ map: createFactoryFloorTexture(), roughness: 0.75 })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    envGroup.add(floor);

    // Steel building columns
    const colMat = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.7 });
    for (const [cx, cz] of [
      [-16, -12],
      [16, -12],
      [-16, 12],
      [16, 12],
    ]) {
      const col = new THREE.Mesh(new THREE.BoxGeometry(0.6, 5.5, 0.6), colMat);
      col.position.set(cx, 2.75, cz);
      envGroup.add(col);
    }

    // Conveyor belt + boxes
    const belt = new THREE.Mesh(
      new THREE.BoxGeometry(16, 0.75, 1.9),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.5, metalness: 0.5 })
    );
    belt.position.set(0, 0.37, 4.5);
    belt.castShadow = true;
    envGroup.add(belt);

    for (let i = 0; i < 4; i++) {
      const box = new THREE.Mesh(
        new THREE.BoxGeometry(0.95, 0.75, 0.95),
        new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.6 })
      );
      box.position.set(-6 + i * 4, 1.12, 4.5);
      box.castShadow = true;
      envGroup.add(box);
      handles.conveyorBoxes.push(box);
    }

    for (const x of [-6, 0, 6]) {
      const machine = new THREE.Mesh(
        new THREE.BoxGeometry(2.8, 2.0, 2.4),
        new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.4, metalness: 0.5 })
      );
      machine.position.set(x, 1.0, -1.5);
      machine.castShadow = true;
      const gear = new THREE.Mesh(
        new THREE.CylinderGeometry(0.65, 0.65, 0.25, 10),
        new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.85 })
      );
      gear.position.set(x, 2.2, -1.5);
      envGroup.add(machine, gear);
      handles.factoryGears.push(gear);
    }

    const armBase = new THREE.Group();
    armBase.position.set(0, 0, 2.2);
    const armSeg = new THREE.Mesh(
      new THREE.BoxGeometry(0.35, 2.2, 0.35),
      new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.5 })
    );
    armSeg.position.y = 1.1;
    armBase.add(armSeg);
    envGroup.add(armBase);
    handles.robotArm = armBase;

    for (const x of [-12, -9]) {
      const tank = new THREE.Mesh(
        new THREE.CylinderGeometry(1.1, 1.1, 3.4, 16),
        new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.7, roughness: 0.3 })
      );
      tank.position.set(x, 1.7, -7);
      tank.castShadow = true;
      envGroup.add(tank);
    }
  } else if (envId === 'traffic') {
    addDioramaBase(envGroup, 38, 30);
    const grass = new THREE.Mesh(
      new THREE.PlaneGeometry(38, 30),
      new THREE.MeshStandardMaterial({ map: createGrassSoilTexture(), roughness: 0.9 })
    );
    grass.rotation.x = -Math.PI / 2;
    grass.receiveShadow = true;
    envGroup.add(grass);

    const asphalt = createAsphaltTexture(true);
    const r1 = new THREE.Mesh(
      new THREE.PlaneGeometry(38, 7.2),
      new THREE.MeshStandardMaterial({ map: asphalt, roughness: 0.85 })
    );
    r1.rotation.x = -Math.PI / 2;
    r1.position.y = 0.02;
    const r2 = new THREE.Mesh(
      new THREE.PlaneGeometry(7.2, 30),
      new THREE.MeshStandardMaterial({ map: createAsphaltTexture(false), roughness: 0.85 })
    );
    r2.rotation.x = -Math.PI / 2;
    r2.position.y = 0.025;
    envGroup.add(r1, r2);

    for (const [px, pz] of [
      [-4.6, -4.6],
      [4.6, 4.6],
      [-4.6, 4.6],
      [4.6, -4.6],
    ]) {
      const pole = new THREE.Mesh(
        new THREE.CylinderGeometry(0.1, 0.13, 3.6, 10),
        new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.7 })
      );
      pole.position.set(px, 1.8, pz);
      const box = new THREE.Mesh(
        new THREE.BoxGeometry(0.45, 1.2, 0.45),
        new THREE.MeshStandardMaterial({ color: 0x0f172a })
      );
      box.position.set(px, 3.3, pz);
      const red = new THREE.Mesh(
        new THREE.SphereGeometry(0.16, 10, 10),
        new THREE.MeshBasicMaterial({ color: 0xef4444 })
      );
      red.position.set(px, 3.6, pz + 0.25);
      const green = new THREE.Mesh(
        new THREE.SphereGeometry(0.16, 10, 10),
        new THREE.MeshBasicMaterial({ color: 0x22c55e })
      );
      green.position.set(px, 3.0, pz + 0.25);
      envGroup.add(pole, box, red, green);
      handles.trafficLightLamps.push({ red, green });
    }

    const colors = [0xef4444, 0x2563eb, 0xeab308, 0x10b981];
    for (let i = 0; i < 4; i++) {
      const car = addDetailedCar(colors[i]);
      const dir = i % 2 === 0 ? 1 : -1;
      car.position.set(-14 + i * 8, 0.03, dir === 1 ? 1.6 : -1.6);
      if (dir === -1) car.rotation.y = Math.PI;
      envGroup.add(car);
      handles.trafficCars.push({ mesh: car, dir, axis: 'x' });
    }

    for (const [bx, bz, bh, col] of [
      [-12, -9.5, 5.5, 0x64748b],
      [12, -9.5, 7.0, 0x475569],
      [12, 9.5, 4.8, 0x94a3b8],
    ] as [number, number, number, number][]) {
      const b = new THREE.Mesh(
        new THREE.BoxGeometry(5, bh, 5),
        new THREE.MeshStandardMaterial({ color: col, roughness: 0.7 })
      );
      b.position.set(bx, bh / 2, bz);
      b.castShadow = true;
      envGroup.add(b);
    }
    addTree(envGroup, -10, 9, 1.1);
    addTree(envGroup, -14, 7, 0.9);
  } else if (envId === 'street') {
    addDioramaBase(envGroup, 38, 30);
    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(38, 30),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.95 })
    );
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    envGroup.add(ground);

    const road = new THREE.Mesh(
      new THREE.PlaneGeometry(38, 8.5),
      new THREE.MeshStandardMaterial({ map: createAsphaltTexture(false), roughness: 0.85 })
    );
    road.rotation.x = -Math.PI / 2;
    road.position.set(0, 0.02, 2);
    road.receiveShadow = true;
    envGroup.add(road);

    const sidewalk = new THREE.Mesh(
      new THREE.BoxGeometry(38, 0.22, 4.4),
      new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.85 })
    );
    sidewalk.position.set(0, 0.11, -4.2);
    sidewalk.receiveShadow = true;
    envGroup.add(sidewalk);

    // Wooden park benches along sidewalk
    for (const bx of [-4, 4]) {
      const bench = new THREE.Mesh(
        new THREE.BoxGeometry(1.8, 0.45, 0.6),
        new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.7 })
      );
      bench.position.set(bx, 0.42, -5.2);
      envGroup.add(bench);
    }

    for (const bx of [-12, -4, 4, 12]) {
      const b = new THREE.Mesh(
        new THREE.BoxGeometry(5.5, 6.0, 4.0),
        new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.8 })
      );
      b.position.set(bx, 3.0, -9.5);
      b.castShadow = true;
      envGroup.add(b);

      const win = new THREE.Mesh(
        new THREE.BoxGeometry(1.2, 1.2, 0.1),
        new THREE.MeshBasicMaterial({ color: 0xfef08a })
      );
      win.position.set(bx - 1.2, 3.6, -7.45);
      const win2 = win.clone();
      win2.position.x = bx + 1.2;
      envGroup.add(win, win2);
    }

    addTree(envGroup, -15, -4, 1.0);
    addTree(envGroup, 15, -4, 1.0);
  }

  const token = ++envBuildSeq;
  envGroup.userData.buildToken = token;
  void hydrateEnvironmentGlbs(envId, envGroup, token);

  return handles;
}

async function placeGlbProp(
  envGroup: THREE.Group,
  token: number,
  url: string,
  pos: [number, number, number],
  targetDim: number,
  opts: { matchAxis?: 'max' | 'y'; rotationY?: number } = {}
) {
  const raw = await loadGlb(url);
  if (!raw || envGroup.userData.buildToken !== token) return;
  const prop = normalizeModel(raw, targetDim, 0, opts);
  prop.position.set(pos[0], pos[1], pos[2]);
  envGroup.add(prop);
}

async function hydrateEnvironmentGlbs(envId: EnvId, envGroup: THREE.Group, token: number) {
  if (envId === 'farm') {
    await Promise.all([
      placeGlbProp(envGroup, token, './models/farm/tractor.glb', [12.5, 0, -5.5], 3.4, { rotationY: -Math.PI / 5 }),
      placeGlbProp(envGroup, token, './models/farm/water-tank.glb', [-14.2, 0, 5.8], 4.2, { matchAxis: 'y' }),
      placeGlbProp(envGroup, token, './models/farm/weather-station.glb', [11.5, 0, 6.2], 3.2, { matchAxis: 'y' }),
      placeGlbProp(envGroup, token, './models/farm/sprinkler.glb', [0, 0.2, 0], 1.1),
      placeGlbProp(envGroup, token, './models/farm/sprinkler.glb', [6, 0.2, 0], 1.1),
      placeGlbProp(envGroup, token, './models/farm/greenhouse.glb', [11.2, 0, -10.5], 5.6),
      placeGlbProp(envGroup, token, './models/shared/trees.glb', [-16.2, 0, 10.5], 6.5),
    ]);
  } else if (envId === 'home') {
    await Promise.all([
      placeGlbProp(envGroup, token, './models/home/ac-unit.glb', [-4.5, 2.05, -7.12], 2.2),
      placeGlbProp(envGroup, token, './models/home/smoke-detector.glb', [5.5, 2.45, -7.12], 0.55),
      placeGlbProp(envGroup, token, './models/shared/trees.glb', [-14.2, 0, -9.2], 6.2),
      placeGlbProp(envGroup, token, './models/shared/trees.glb', [14.2, 0, 9.2], 5.8, { rotationY: Math.PI / 2 }),
    ]);
  } else if (envId === 'factory') {
    await Promise.all([
      placeGlbProp(envGroup, token, './models/factory/forklift.glb', [11.5, 0, 8.5], 3.4, { rotationY: -Math.PI / 3 }),
      placeGlbProp(envGroup, token, './models/factory/shelving.glb', [4.5, 0, -11.5], 4.2, { matchAxis: 'y' }),
      placeGlbProp(envGroup, token, './models/factory/shelving.glb', [10.5, 0, -11.5], 4.2, { matchAxis: 'y' }),
      placeGlbProp(envGroup, token, './models/factory/factory-assets.glb', [-12.0, 0, 8.5], 4.8),
    ]);
  } else if (envId === 'traffic') {
    await Promise.all([
      placeGlbProp(envGroup, token, './models/traffic/traffic-lights.glb', [-5.2, 0, -5.2], 4.0, { matchAxis: 'y' }),
      placeGlbProp(envGroup, token, './models/traffic/traffic-lights.glb', [5.2, 0, 5.2], 4.0, { matchAxis: 'y', rotationY: Math.PI }),
      placeGlbProp(envGroup, token, './models/traffic/pedestrian-light.glb', [-5.2, 0, 5.2], 3.2, { matchAxis: 'y' }),
      placeGlbProp(envGroup, token, './models/traffic/pedestrian-light.glb', [5.2, 0, -5.2], 3.2, { matchAxis: 'y', rotationY: Math.PI }),
      placeGlbProp(envGroup, token, './models/traffic/bus.glb', [11.5, 0.03, 5.2], 4.8, { rotationY: Math.PI / 2 }),
      placeGlbProp(envGroup, token, './models/traffic/bus-stop.glb', [11.5, 0, 7.8], 3.4),
      placeGlbProp(envGroup, token, './models/shared/trees.glb', [-12.5, 0, 9.2], 5.5),
    ]);
  } else if (envId === 'street') {
    await Promise.all([
      placeGlbProp(envGroup, token, './models/street/double-lamp.glb', [-8, 0, -2.2], 4.6, { matchAxis: 'y' }),
      placeGlbProp(envGroup, token, './models/street/double-lamp.glb', [0, 0, -2.2], 4.6, { matchAxis: 'y' }),
      placeGlbProp(envGroup, token, './models/street/double-lamp.glb', [8, 0, -2.2], 4.6, { matchAxis: 'y' }),
      placeGlbProp(envGroup, token, './models/shared/bench.glb', [-4, 0.22, -5.0], 2.0),
      placeGlbProp(envGroup, token, './models/shared/bench.glb', [4, 0.22, -5.0], 2.0),
      placeGlbProp(envGroup, token, './models/shared/trees.glb', [-15.2, 0, -4.5], 5.2),
    ]);
  }
}
