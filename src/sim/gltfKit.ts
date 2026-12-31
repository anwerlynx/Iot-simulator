import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import type { ComponentKind } from '../types/sim';

const loader = new GLTFLoader();

export interface LoadedGlb {
  scene: THREE.Group;
  animations: THREE.AnimationClip[];
}

const cache = new Map<string, Promise<LoadedGlb | null>>();

export function loadGlbFull(url: string): Promise<LoadedGlb | null> {
  if (!cache.has(url)) {
    cache.set(
      url,
      new Promise((resolve) => {
        loader.load(
          url,
          (gltf) => {
            const root = gltf.scene;
            root.traverse((obj) => {
              if ((obj as THREE.Mesh).isMesh) {
                obj.castShadow = true;
                obj.receiveShadow = true;
              }
            });
            resolve({ scene: root, animations: gltf.animations || [] });
          },
          undefined,
          () => resolve(null)
        );
      })
    );
  }
  return cache.get(url)!;
}

export async function loadGlb(url: string): Promise<THREE.Group | null> {
  const res = await loadGlbFull(url);
  return res ? res.scene : null;
}

export function normalizeModel(
  raw: THREE.Group,
  targetMaxDim: number,
  yOffset = 0,
  opts: { matchAxis?: 'max' | 'y'; rotationY?: number } = {}
): THREE.Group {
  const clone = raw.clone(true);
  if (opts.rotationY) clone.rotation.y = opts.rotationY;
  clone.updateMatrixWorld(true);

  const box = new THREE.Box3().setFromObject(clone);
  const size = new THREE.Vector3();
  const center = new THREE.Vector3();
  box.getSize(size);
  box.getCenter(center);

  const refDim =
    opts.matchAxis === 'y'
      ? Math.max(size.y, 0.001)
      : Math.max(size.x, size.y, size.z, 0.001);
  const scale = targetMaxDim / refDim;
  clone.scale.multiplyScalar(scale);
  clone.position.set(
    clone.position.x - center.x * scale,
    clone.position.y - box.min.y * scale + yOffset,
    clone.position.z - center.z * scale
  );

  const wrapper = new THREE.Group();
  wrapper.add(clone);
  return wrapper;
}

function addStand(grp: THREE.Group, h = 0.55) {
  const post = new THREE.Mesh(
    new THREE.CylinderGeometry(0.08, 0.12, h, 10),
    new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.5, roughness: 0.4 })
  );
  post.position.y = h / 2;
  post.castShadow = true;
  const plate = new THREE.Mesh(
    new THREE.BoxGeometry(1.5, 0.08, 1.5),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.5 })
  );
  plate.position.y = h;
  plate.castShadow = true;
  grp.add(post, plate);
}

export async function loadHeroGlbForKind(kind: ComponentKind): Promise<THREE.Group | null> {
  if (kind === 'esp32') {
    const [board, bb] = await Promise.all([
      loadGlb('./models/iot/esp32-wroom-v2.glb'),
      loadGlb('./models/breadboard-low.glb'),
    ]);
    const b = board || (await loadGlb('./models/esp32-wroom.glb'));
    if (!b) return null;
    const grp = new THREE.Group();
    addStand(grp, 0.55);
    if (bb) grp.add(normalizeModel(bb, 1.9, 0.59));
    grp.add(normalizeModel(b, 1.45, bb ? 0.73 : 0.64));
    return grp;
  }

  if (kind === 'arduino') {
    const m =
      (await loadGlb('./models/iot/arduino-uno-r3.glb')) ||
      (await loadGlb('./models/iot/arduino-uno.glb'));
    if (!m) return null;
    const grp = new THREE.Group();
    addStand(grp, 0.55);
    grp.add(normalizeModel(m, 1.75, 0.6));
    return grp;
  }

  if (kind === 'raspberry_pi') {
    const m = await loadGlb('./models/iot/raspberry-pi.glb');
    if (!m) return null;
    const grp = new THREE.Group();
    addStand(grp, 0.55);
    grp.add(normalizeModel(m, 1.7, 0.6));
    return grp;
  }

  if (kind === 'temp_sensor') {
    const m = await loadGlb('./models/iot/dht22.glb');
    if (!m) return null;
    const grp = new THREE.Group();
    const post = new THREE.Mesh(
      new THREE.CylinderGeometry(0.05, 0.07, 0.9, 10),
      new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.5 })
    );
    post.position.y = 0.45;
    post.castShadow = true;
    grp.add(post);
    grp.add(normalizeModel(m, 1.25, 0.9));
    return grp;
  }

  if (kind === 'motion_sensor') {
    const m =
      (await loadGlb('./models/iot/pir-zeyad.glb')) ||
      (await loadGlb('./models/iot/pir-am312.glb'));
    return m ? normalizeModel(m, 1.2, 0.12) : null;
  }

  if (kind === 'vehicle_sensor') {
    const m = await loadGlb('./models/iot/ultrasonic.glb');
    return m ? normalizeModel(m, 1.3, 0.12) : null;
  }

  if (kind === 'vibration_sensor') {
    const m =
      (await loadGlb('./models/iot/mq2.glb')) ||
      (await loadGlb('./models/iot/mq135.glb'));
    return m ? normalizeModel(m, 1.25, 0.08) : null;
  }

  if (kind === 'relay') {
    const m = await loadGlb('./models/relay-module.glb');
    return m ? normalizeModel(m, 1.35, 0.04) : null;
  }

  if (kind === 'camera') {
    const m =
      (await loadGlb('./models/iot/security-camera.glb')) ||
      (await loadGlb('./models/ip-cam.glb'));
    if (!m) return null;
    const grp = new THREE.Group();
    const pole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.06, 0.08, 1.4, 10),
      new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.6 })
    );
    pole.position.y = 0.7;
    pole.castShadow = true;
    grp.add(pole);
    grp.add(normalizeModel(m, 1.05, 1.4));
    return grp;
  }

  if (kind === 'light_sensor') {
    const m = await loadGlb('./models/ldr.glb');
    if (!m) return null;
    const grp = new THREE.Group();
    const post = new THREE.Mesh(
      new THREE.CylinderGeometry(0.05, 0.06, 0.75, 10),
      new THREE.MeshStandardMaterial({ color: 0x475569 })
    );
    post.position.y = 0.37;
    grp.add(post);
    grp.add(normalizeModel(m, 0.85, 0.75));
    return grp;
  }

  if (kind === 'thermostat') {
    const m =
      (await loadGlb('./models/iot/thermostat-ecobee.glb')) ||
      (await loadGlb('./models/oled-0.96-i2c.glb'));
    return m ? normalizeModel(m, 1.15, 0.5) : null;
  }

  if (kind === 'pump') {
    const m =
      (await loadGlb('./models/iot/water-pump.glb')) ||
      (await loadGlb('./models/motor.glb'));
    return m ? normalizeModel(m, 1.4, 0.05) : null;
  }

  if (kind === 'gateway' || kind === 'zigbee_router') {
    const m = await loadGlb('./models/iot/router.glb');
    if (!m) return null;
    const grp = new THREE.Group();
    addStand(grp, 0.75);
    grp.add(normalizeModel(m, 1.55, 0.8));
    return grp;
  }

  if (kind === 'solar_panel') {
    const m =
      (await loadGlb('./models/iot/solar-rivetech.glb')) ||
      (await loadGlb('./models/iot/solar-panel.glb'));
    if (!m) return null;
    const grp = new THREE.Group();
    const stand = new THREE.Mesh(
      new THREE.CylinderGeometry(0.07, 0.1, 0.55, 10),
      new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.6 })
    );
    stand.position.y = 0.27;
    stand.castShadow = true;
    grp.add(stand);
    grp.add(normalizeModel(m, 1.65, 0.45));
    return grp;
  }

  if (kind === 'battery') {
    const m =
      (await loadGlb('./models/iot/battery-18650.glb')) ||
      (await loadGlb('./models/iot/battery-pack.glb'));
    return m ? normalizeModel(m, 1.25, 0.05) : null;
  }

  if (kind === 'smart_bulb') {
    const m = await loadGlb('./models/iot/smart-lamp.glb');
    return m ? normalizeModel(m, 1.35, 0.05) : null;
  }

  if (kind === 'cloud') {
    const m =
      (await loadGlb('./models/iot/server-v2.glb')) ||
      (await loadGlb('./models/iot/server-rack.glb'));
    return m ? normalizeModel(m, 2.3, 3.6, { matchAxis: 'y' }) : null;
  }

  if (kind === 'phone') {
    const m = await loadGlb('./models/iot/smartphone.glb');
    return m ? normalizeModel(m, 1.6, 3.6, { matchAxis: 'y' }) : null;
  }

  if (kind === 'street_pole') {
    const m =
      (await loadGlb('./models/street/street-light.glb')) ||
      (await loadGlb('./models/street/simple-lamp.glb'));
    return m ? normalizeModel(m, 3.9, 0, { matchAxis: 'y' }) : null;
  }

  return null;
}

export async function loadEsp32WroomGlb(): Promise<THREE.Group | null> {
  const m =
    (await loadGlb('./models/iot/esp32-wroom-v2.glb')) ||
    (await loadGlb('./models/esp32-wroom.glb'));
  return m ? normalizeModel(m, 2.2, 0) : null;
}
