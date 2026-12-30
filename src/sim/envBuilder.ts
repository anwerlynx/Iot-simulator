import * as THREE from 'three';
import { FARM_BEDS } from './rules';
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

function addDetailedCar(colorHex: number): THREE.Group {
  const car = new THREE.Group();
  const body = new THREE.Mesh(
    new THREE.BoxGeometry(2.1, 0.55, 1.05),
    new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.3, metalness: 0.4 })
  );
  body.position.y = 0.42;
  body.castShadow = true;

  const cabin = new THREE.Mesh(
    new THREE.BoxGeometry(1.15, 0.45, 0.92),
    new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.15, metalness: 0.6 })
  );
  cabin.position.set(-0.1, 0.88, 0);
  cabin.castShadow = true;

  // Wheels
  const wheelGeo = new THREE.CylinderGeometry(0.22, 0.22, 0.16, 12);
  const wheelMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.8 });
  for (const [wx, wz] of [
    [-0.65, 0.52],
    [0.65, 0.52],
    [-0.65, -0.52],
    [0.65, -0.52],
  ]) {
    const w = new THREE.Mesh(wheelGeo, wheelMat);
    w.rotation.x = Math.PI / 2;
    w.position.set(wx, 0.22, wz);
    car.add(w);
  }

  // Headlights
  const hlMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
  const h1 = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.14, 0.22), hlMat);
  h1.position.set(1.06, 0.45, 0.32);
  const h2 = h1.clone();
  h2.position.z = -0.32;

  car.add(body, cabin, h1, h2);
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
  scene.fog = new THREE.FogExp2(isNight ? 0x0b1224 : 0xdbeafe, isNight ? 0.011 : 0.0085);

  // Sky Dome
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
    // Grass ground
    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(54, 46),
      new THREE.MeshStandardMaterial({ map: createGrassSoilTexture(), roughness: 0.92 })
    );
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    envGroup.add(ground);

    // Dirt path
    const path = new THREE.Mesh(
      new THREE.PlaneGeometry(3.2, 26),
      new THREE.MeshStandardMaterial({ color: 0xa16207, roughness: 0.95 })
    );
    path.rotation.x = -Math.PI / 2;
    path.position.set(-10.5, 0.01, -1);
    envGroup.add(path);

    const dryTex = createTilledSoilTexture(false);
    // 6 raised planting beds with multi-leaf crops & drip lines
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

      // Drip irrigation line along bed
      const drip = new THREE.Mesh(
        new THREE.CylinderGeometry(0.04, 0.04, bed.w - 0.3, 8),
        new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.5 })
      );
      drip.rotation.z = Math.PI / 2;
      drip.position.set(bed.x, 0.33, bed.z);
      envGroup.add(drip);

      // Multi-leaf crop stalks around edges (center kept clear for visible soil sensor!)
      const leafOffsets = [
        [-1.4, -0.95],
        [1.4, -0.95],
        [-1.4, 0.95],
        [1.4, 0.95],
        [-0.7, -0.95],
        [0.7, -0.95],
        [-0.7, 0.95],
        [0.7, 0.95],
      ];
      for (const [ox, oz] of leafOffsets) {
        const plantGroup = new THREE.Group();
        plantGroup.position.set(bed.x + ox, 0.3, bed.z + oz);
        const leafMat = new THREE.MeshStandardMaterial({ color: 0xca8a04, roughness: 0.65 });
        const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.04, 0.55, 6), leafMat);
        stem.position.y = 0.27;
        plantGroup.add(stem);
        for (let k = 0; k < 3; k++) {
          const leaf = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.06, 0.14), leafMat);
          leaf.position.set(Math.cos(k * 2.1) * 0.16, 0.38 + k * 0.08, Math.sin(k * 2.1) * 0.16);
          leaf.rotation.y = k * 2.1;
          leaf.rotation.z = 0.35;
          leaf.castShadow = true;
          plantGroup.add(leaf);
        }
        envGroup.add(plantGroup);
        handles.plants.push({ bedId: bed.id, group: plantGroup, leafMat });
      }
    }

    // Water Tank on steel stand with visible water level window
    const tankFrame = new THREE.Mesh(
      new THREE.CylinderGeometry(1.18, 1.18, 2.5, 18, 1, true),
      new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.6, side: THREE.DoubleSide })
    );
    tankFrame.position.set(-14.5, 1.5, 2.5);
    envGroup.add(tankFrame);

    const waterMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(1.08, 1.08, 2.0, 18),
      new THREE.MeshStandardMaterial({ color: 0x0ea5e9, transparent: true, opacity: 0.85, roughness: 0.15 })
    );
    waterMesh.position.set(-14.5, 1.3, 2.5);
    envGroup.add(waterMesh);
    handles.tankWaterMesh = waterMesh;

    // Main irrigation pipe + animated water droplets
    const pipe = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.11, 21, 10),
      new THREE.MeshStandardMaterial({ color: 0x0284c7, metalness: 0.45 })
    );
    pipe.rotation.z = Math.PI / 2;
    pipe.position.set(-4, 0.18, 2.5);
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

    // Detailed Farmer's House (textured walls, door, windows, shingled roof)
    const house = new THREE.Group();
    house.position.set(-12.5, 0, -11);
    const walls = new THREE.Mesh(
      new THREE.BoxGeometry(4.8, 2.8, 4.0),
      new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.8 })
    );
    walls.position.y = 1.4;
    walls.castShadow = true;
    walls.receiveShadow = true;
    const roof = new THREE.Mesh(
      new THREE.ConeGeometry(3.8, 1.7, 4),
      new THREE.MeshStandardMaterial({ map: createRoofTexture(), roughness: 0.7 })
    );
    roof.position.y = 3.65;
    roof.rotation.y = Math.PI / 4;
    roof.castShadow = true;
    const door = new THREE.Mesh(
      new THREE.BoxGeometry(0.85, 1.65, 0.12),
      new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.7 })
    );
    door.position.set(0, 0.82, 2.02);
    const winMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.2, metalness: 0.3 });
    const w1 = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.75, 0.12), winMat);
    w1.position.set(-1.35, 1.55, 2.02);
    const w2 = w1.clone();
    w2.position.x = 1.35;
    house.add(walls, roof, door, w1, w2);
    envGroup.add(house);

    // Wooden fence & trees
    const fenceMat = new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.9 });
    for (let x = -18; x <= 18; x += 3) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.9, 0.16), fenceMat);
      post.position.set(x, 0.45, 13.5);
      envGroup.add(post);
    }
    const rail = new THREE.Mesh(new THREE.BoxGeometry(36, 0.1, 0.1), fenceMat);
    rail.position.set(0, 0.65, 13.5);
    envGroup.add(rail);

    addTree(envGroup, 15, -11, 1.2);
    addTree(envGroup, 16, 9, 1.0);
    addTree(envGroup, -17, 10, 1.1);
  } else if (envId === 'home') {
    // Grass surround + cutaway house with wood plank floor, interior walls, furniture
    const yard = new THREE.Mesh(
      new THREE.PlaneGeometry(52, 44),
      new THREE.MeshStandardMaterial({ map: createGrassSoilTexture(), roughness: 0.92 })
    );
    yard.rotation.x = -Math.PI / 2;
    yard.receiveShadow = true;
    envGroup.add(yard);

    const floor = new THREE.Mesh(
      new THREE.BoxGeometry(20, 0.16, 15),
      new THREE.MeshStandardMaterial({ map: createWoodFloorTexture(), roughness: 0.65 })
    );
    floor.position.set(0, 0.08, 0);
    floor.receiveShadow = true;
    envGroup.add(floor);

    const wallMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.7 });
    const walls: [number, number, number, number, number][] = [
      [0, -7.5, 20, 2.5, 0.25],
      [-10, 0, 0.25, 2.5, 15],
      [10, 0, 0.25, 2.5, 15],
      [-4.5, 7.5, 11, 2.5, 0.25],
      [5.5, 7.5, 9, 2.5, 0.25],
      [0, -1.5, 0.22, 2.3, 12],
    ];
    for (const [x, z, w, h, d] of walls) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wallMat);
      m.position.set(x, h / 2 + 0.16, z);
      m.castShadow = true;
      m.receiveShadow = true;
      envGroup.add(m);
    }

    // Sofa, coffee table, bed, kitchen counter
    const sofa = new THREE.Mesh(
      new THREE.BoxGeometry(3.2, 0.85, 1.3),
      new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.7 })
    );
    sofa.position.set(-5.2, 0.55, 2.5);
    sofa.castShadow = true;
    const table = new THREE.Mesh(
      new THREE.BoxGeometry(1.8, 0.45, 1.0),
      new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.6 })
    );
    table.position.set(-5.2, 0.35, 0.5);
    const bed = new THREE.Mesh(
      new THREE.BoxGeometry(2.6, 0.6, 3.4),
      new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.7 })
    );
    bed.position.set(5.5, 0.45, -3.5);
    const counter = new THREE.Mesh(
      new THREE.BoxGeometry(3.6, 1.0, 1.1),
      new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.4 })
    );
    counter.position.set(5.5, 0.65, 5.2);
    envGroup.add(sofa, table, bed, counter);
    addTree(envGroup, -14, -10, 1.1);
    addTree(envGroup, 14, 9, 1.0);
  } else if (envId === 'factory') {
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(52, 44),
      new THREE.MeshStandardMaterial({ map: createFactoryFloorTexture(), roughness: 0.75 })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    envGroup.add(floor);

    // Conveyor belt + boxes
    const belt = new THREE.Mesh(
      new THREE.BoxGeometry(16, 0.7, 1.8),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.5, metalness: 0.5 })
    );
    belt.position.set(0, 0.35, 4.5);
    belt.castShadow = true;
    envGroup.add(belt);

    for (let i = 0; i < 4; i++) {
      const box = new THREE.Mesh(
        new THREE.BoxGeometry(0.95, 0.75, 0.95),
        new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.6 })
      );
      box.position.set(-6 + i * 4, 1.08, 4.5);
      box.castShadow = true;
      envGroup.add(box);
      handles.conveyorBoxes.push(box);
    }

    // CNC machines + spinning gears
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

    // Articulated Robot Arm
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

    // Industrial tanks + pressure gauges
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
    const grass = new THREE.Mesh(
      new THREE.PlaneGeometry(54, 46),
      new THREE.MeshStandardMaterial({ map: createGrassSoilTexture(), roughness: 0.9 })
    );
    grass.rotation.x = -Math.PI / 2;
    grass.receiveShadow = true;
    envGroup.add(grass);

    const asphalt = createAsphaltTexture(true);
    const r1 = new THREE.Mesh(
      new THREE.PlaneGeometry(42, 7.2),
      new THREE.MeshStandardMaterial({ map: asphalt, roughness: 0.85 })
    );
    r1.rotation.x = -Math.PI / 2;
    r1.position.y = 0.02;
    const r2 = new THREE.Mesh(
      new THREE.PlaneGeometry(7.2, 34),
      new THREE.MeshStandardMaterial({ map: asphalt, roughness: 0.85 })
    );
    r2.rotation.x = -Math.PI / 2;
    r2.rotation.z = Math.PI / 2;
    r2.position.y = 0.025;
    envGroup.add(r1, r2);

    // 4 Traffic Light Poles
    for (const [px, pz] of [
      [-4.6, -4.6],
      [4.6, 4.6],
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

    // Detailed Cars
    const colors = [0xef4444, 0x2563eb, 0xeab308, 0x10b981];
    for (let i = 0; i < 4; i++) {
      const car = addDetailedCar(colors[i]);
      const dir = i % 2 === 0 ? 1 : -1;
      car.position.set(-14 + i * 8, 0.03, dir === 1 ? 1.6 : -1.6);
      if (dir === -1) car.rotation.y = Math.PI;
      envGroup.add(car);
      handles.trafficCars.push({ mesh: car, dir, axis: 'x' });
    }

    // City buildings & trees
    for (const [bx, bz, bh, col] of [
      [-11, -10, 5.5, 0x64748b],
      [11, -10, 7.0, 0x475569],
      [11, 10, 4.8, 0x94a3b8],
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
    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(54, 46),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.95 })
    );
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    envGroup.add(ground);

    const road = new THREE.Mesh(
      new THREE.PlaneGeometry(42, 8.5),
      new THREE.MeshStandardMaterial({ map: createAsphaltTexture(false), roughness: 0.85 })
    );
    road.rotation.x = -Math.PI / 2;
    road.position.set(0, 0.02, 2);
    road.receiveShadow = true;
    envGroup.add(road);

    const sidewalk = new THREE.Mesh(
      new THREE.BoxGeometry(42, 0.22, 4.2),
      new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.85 })
    );
    sidewalk.position.set(0, 0.11, -4.2);
    sidewalk.receiveShadow = true;
    envGroup.add(sidewalk);

    // Building facades with warm lit night windows + benches + trees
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

  return handles;
}
